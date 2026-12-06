import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  BackofficeRoleCode,
  BackofficeUserAccount,
  BillingInvoiceRecord,
  DocumentCheckStatus,
  DriverCashoutRequest,
  EmergencyIncident,
  FinancialTransaction,
  GrowthSeriesPoint,
  LogisticsOrder,
  ManagedClient,
  ManagedDriver,
  PricingRuleConfig,
  RouteSpace,
  SecurityAuditLog,
  StrategicDirective,
  SystemConfigState,
  VehicleCode,
  WarehouseDepot,
  ZoneVolumeMetric,
} from '../types/management';
import {
  FIRESTORE_SHARED_SCHEMA,
  INITIAL_AUDIT_LOGS,
  INITIAL_BACKOFFICE_USERS,
  INITIAL_CASHOUT_REQUESTS,
  INITIAL_CLIENTS,
  INITIAL_DRIVERS,
  INITIAL_FINANCE_TRANSACTIONS,
  INITIAL_GROWTH_SERIES,
  INITIAL_INCIDENTS,
  INITIAL_INVOICES,
  INITIAL_ORDERS,
  INITIAL_PRICING_CONFIG,
  INITIAL_STRATEGIC_DIRECTIVES,
  INITIAL_SYSTEM_CONFIG,
  INITIAL_WAREHOUSES,
} from '../data/managementSeed';
import {
  loadPersistedSlice,
  publishOrderSyncToEcosystem,
  saveAndBroadcastSlice,
  subscribeRealtimeManagementSync,
} from '../utils/ecosystemSync';
import {
  FIREBASE_APP_CONFIG,
  FirebaseUser,
  OperationType,
  auth,
  checkIsFirestoreAdmin,
  onAuthStateChanged,
  subscribeCollectionLimited,
  upsertFirestoreDoc,
  writeBoundedCollectionSeed,
} from '../firebase';

interface ManagementEcosystemStore {
  // Données partagées & cloisonnées
  backofficeUsers: BackofficeUserAccount[];
  systemConfig: SystemConfigState;
  auditLogs: SecurityAuditLog[];
  drivers: ManagedDriver[];
  clients: ManagedClient[];
  orders: LogisticsOrder[];
  warehouses: WarehouseDepot[];
  incidents: EmergencyIncident[];
  growthSeries: GrowthSeriesPoint[];
  strategicDirectives: StrategicDirective[];
  pricingConfig: PricingRuleConfig;
  transactions: FinancialTransaction[];
  cashoutRequests: DriverCashoutRequest[];
  invoices: BillingInvoiceRecord[];
  firebaseAuth: {
    firebaseUser: FirebaseUser | null;
    authReady: boolean;
    isAdminVerified: boolean;
    firestoreSyncActive: boolean;
    lastFirestoreError: string | null;
    syncSeedToFirestore: () => Promise<number>;
  };

  // Actions strictement réservées à /administrateur (Super-Admin & Technique)
  superAdminActions: {
    createBackofficeUser: (payload: {
      fullName: string;
      email: string;
      phone: string;
      roleCode: BackofficeRoleCode;
      allowedSpaces: RouteSpace[];
    }) => void;
    updateBackofficeUser: (
      userId: string,
      updates: Pick<
        BackofficeUserAccount,
        'allowedSpaces' | 'permissions' | 'isActive' | 'mfaEnabled' | 'roleCode' | 'roleTitle'
      >
    ) => void;
    updateSystemConfig: (nextConfig: SystemConfigState, summaryNote: string) => void;
    logSecurityEvent: (
      severity: SecurityAuditLog['severity'],
      summary: string,
      details: string
    ) => void;
  };

  // Actions strictement réservées à /administration (Opérations & Logistique Terrain)
  adminLogisticsActions: {
    reviewDriverCniSide: (
      driverId: string,
      side: 'recto' | 'verso',
      status: DocumentCheckStatus,
      rejectionReason?: string
    ) => void;
    updateDriverCniNumber: (driverId: string, cniNumber: string) => void;
    reviewDriverDocument: (
      driverId: string,
      docType: 'cni' | 'permis' | 'carteGrise',
      status: DocumentCheckStatus,
      rejectionReason?: string
    ) => void;
    toggleDriverOnline: (driverId: string) => void;
    reassignOrderDriver: (orderId: string, driverId: string) => void;
    cancelOrderAdmin: (orderId: string, reason: string) => void;
    advanceOrderStatus: (orderId: string, nextStatus: LogisticsOrder['status']) => void;
    updateWarehouseStatus: (warehouseId: string, status: WarehouseDepot['status']) => void;
    resolveEmergencyIncident: (incidentId: string, resolutionNote: string) => void;
    toggleClientBlockStatus: (clientId: string, reason?: string) => void;
  };

  // Actions strictement réservées à /direction (Pilotage Stratégique)
  directionActions: {
    addStrategicDirective: (payload: {
      title: string;
      horizon: StrategicDirective['horizon'];
      targetZone: string;
      kpiTarget: string;
      ownerName: string;
    }) => void;
    updateDirectiveStatus: (
      directiveId: string,
      status: StrategicDirective['status'],
      progressPercent: number
    ) => void;
  };

  // Actions strictement réservées à /finances (Finances & Comptabilité)
  financeActions: {
    updatePricingRules: (nextRules: PricingRuleConfig) => void;
    approveCashoutRequest: (cashoutId: string) => void;
    rejectCashoutRequest: (cashoutId: string, reason: string) => void;
    creditDriverPrepaid: (
      driverId: string,
      amountXOF: number,
      channel: 'wave' | 'orange_money' | 'cash_agency'
    ) => void;
    generateOrderInvoice: (orderId: string) => void;
  };
}

const ManagementContext = createContext<ManagementEcosystemStore | null>(null);

function nowTimeStr(): string {
  return new Date().toLocaleTimeString('fr-FR', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

const ROLE_TITLES: Record<BackofficeRoleCode, string> = {
  super_admin: 'Super-Administrateur Système',
  admin_logistique: 'Responsable Administration & Logistique',
  direction_generale: 'Direction Générale',
  responsable_finances: 'Responsable Finances & Comptabilité',
};

export const ManagementEcosystemProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const remoteSyncFlagRef = useRef(false);

  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isAdminVerified, setIsAdminVerified] = useState(false);
  const [firestoreSyncActive, setFirestoreSyncActive] = useState(false);
  const [lastFirestoreError, setLastFirestoreError] = useState<string | null>(null);
  const cniDebounceTimersRef = useRef<Record<string, number>>({});

  const [backofficeUsers, setBackofficeUsers] = useState<BackofficeUserAccount[]>(() =>
    loadPersistedSlice('backofficeUsers', INITIAL_BACKOFFICE_USERS).map((user) =>
      user.roleCode === 'super_admin' && !user.allowedSpaces.includes('controle-apps')
        ? { ...user, allowedSpaces: [...user.allowedSpaces, 'controle-apps'] }
        : user
    )
  );
  const [systemConfig, setSystemConfig] = useState<SystemConfigState>(() => {
    const loaded = loadPersistedSlice('systemConfig', INITIAL_SYSTEM_CONFIG);
    return {
      ...loaded,
      firebase: {
        ...loaded.firebase,
        projectId: FIREBASE_APP_CONFIG.projectId,
        authDomain: FIREBASE_APP_CONFIG.authDomain,
      },
    };
  });
  const [auditLogs, setAuditLogs] = useState<SecurityAuditLog[]>(() =>
    loadPersistedSlice('auditLogs', INITIAL_AUDIT_LOGS)
  );
  const [drivers, setDrivers] = useState<ManagedDriver[]>(() =>
    loadPersistedSlice('drivers', INITIAL_DRIVERS)
  );
  const [clients, setClients] = useState<ManagedClient[]>(() =>
    loadPersistedSlice('clients', INITIAL_CLIENTS)
  );
  const [orders, setOrders] = useState<LogisticsOrder[]>(() =>
    loadPersistedSlice('orders', INITIAL_ORDERS)
  );
  const [warehouses, setWarehouses] = useState<WarehouseDepot[]>(() =>
    loadPersistedSlice('warehouses', INITIAL_WAREHOUSES)
  );
  const [incidents, setIncidents] = useState<EmergencyIncident[]>(() =>
    loadPersistedSlice('incidents', INITIAL_INCIDENTS)
  );
  const [growthSeries] = useState<GrowthSeriesPoint[]>(INITIAL_GROWTH_SERIES);
  const [strategicDirectives, setStrategicDirectives] = useState<StrategicDirective[]>(() =>
    loadPersistedSlice('strategicDirectives', INITIAL_STRATEGIC_DIRECTIVES)
  );
  const [pricingConfig, setPricingConfig] = useState<PricingRuleConfig>(() =>
    loadPersistedSlice('pricingConfig', INITIAL_PRICING_CONFIG)
  );
  const [transactions, setTransactions] = useState<FinancialTransaction[]>(() =>
    loadPersistedSlice('transactions', INITIAL_FINANCE_TRANSACTIONS)
  );
  const [cashoutRequests, setCashoutRequests] = useState<DriverCashoutRequest[]>(() =>
    loadPersistedSlice('cashoutRequests', INITIAL_CASHOUT_REQUESTS)
  );
  const [invoices, setInvoices] = useState<BillingInvoiceRecord[]>(() =>
    loadPersistedSlice('invoices', INITIAL_INVOICES)
  );

  const persistToFirestore = (
    collectionName: Parameters<typeof upsertFirestoreDoc>[0],
    docId: string,
    payload: Record<string, unknown>,
    operationType: OperationType = OperationType.WRITE
  ) => {
    if (!firebaseUser || !isAdminVerified) return;
    void upsertFirestoreDoc(collectionName, docId, payload, operationType).catch((err) => {
      setLastFirestoreError(err instanceof Error ? err.message : String(err));
    });
  };

  const appendAudit = (
    domain: RouteSpace,
    severity: SecurityAuditLog['severity'],
    actorName: string,
    actorRole: string,
    actionType: SecurityAuditLog['actionType'],
    summary: string,
    details: string,
    targetId?: string
  ) => {
    const entry: SecurityAuditLog = {
      id: `AUD-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      timestamp: nowTimeStr(),
      isoTimestamp: new Date().toISOString(),
      domain,
      severity,
      actorName,
      actorRole,
      actionType,
      summary,
      details,
      targetId,
    };
    setAuditLogs((prev) => [entry, ...prev].slice(0, 150));
    persistToFirestore('audit_logs', entry.id, entry as unknown as Record<string, unknown>, OperationType.CREATE);
  };

  useEffect(() => {
    if (!remoteSyncFlagRef.current) saveAndBroadcastSlice('backofficeUsers', backofficeUsers);
  }, [backofficeUsers]);
  useEffect(() => {
    if (!remoteSyncFlagRef.current) saveAndBroadcastSlice('systemConfig', systemConfig);
  }, [systemConfig]);
  useEffect(() => {
    if (!remoteSyncFlagRef.current) saveAndBroadcastSlice('auditLogs', auditLogs);
  }, [auditLogs]);
  useEffect(() => {
    if (!remoteSyncFlagRef.current) saveAndBroadcastSlice('drivers', drivers);
  }, [drivers]);
  useEffect(() => {
    if (!remoteSyncFlagRef.current) saveAndBroadcastSlice('clients', clients);
  }, [clients]);
  useEffect(() => {
    if (!remoteSyncFlagRef.current) saveAndBroadcastSlice('orders', orders);
  }, [orders]);
  useEffect(() => {
    if (!remoteSyncFlagRef.current) saveAndBroadcastSlice('warehouses', warehouses);
  }, [warehouses]);
  useEffect(() => {
    if (!remoteSyncFlagRef.current) saveAndBroadcastSlice('incidents', incidents);
  }, [incidents]);
  useEffect(() => {
    if (!remoteSyncFlagRef.current)
      saveAndBroadcastSlice('strategicDirectives', strategicDirectives);
  }, [strategicDirectives]);
  useEffect(() => {
    if (!remoteSyncFlagRef.current) saveAndBroadcastSlice('pricingConfig', pricingConfig);
  }, [pricingConfig]);
  useEffect(() => {
    if (!remoteSyncFlagRef.current) saveAndBroadcastSlice('transactions', transactions);
  }, [transactions]);
  useEffect(() => {
    if (!remoteSyncFlagRef.current) saveAndBroadcastSlice('cashoutRequests', cashoutRequests);
  }, [cashoutRequests]);
  useEffect(() => {
    if (!remoteSyncFlagRef.current) saveAndBroadcastSlice('invoices', invoices);
  }, [invoices]);

  useEffect(() => {
    return subscribeRealtimeManagementSync((key, value) => {
      remoteSyncFlagRef.current = true;
      try {
        if (key === 'backofficeUsers' && Array.isArray(value))
          setBackofficeUsers(value as BackofficeUserAccount[]);
        if (key === 'systemConfig' && value && typeof value === 'object')
          setSystemConfig(value as SystemConfigState);
        if (key === 'auditLogs' && Array.isArray(value))
          setAuditLogs(value as SecurityAuditLog[]);
        if (key === 'drivers' && Array.isArray(value)) setDrivers(value as ManagedDriver[]);
        if (key === 'clients' && Array.isArray(value)) setClients(value as ManagedClient[]);
        if (key === 'orders' && Array.isArray(value)) setOrders(value as LogisticsOrder[]);
        if (key === 'incidents' && Array.isArray(value))
          setIncidents(value as EmergencyIncident[]);
        if (key === 'strategicDirectives' && Array.isArray(value))
          setStrategicDirectives(value as StrategicDirective[]);
        if (key === 'cashoutRequests' && Array.isArray(value))
          setCashoutRequests(value as DriverCashoutRequest[]);
        if (key === 'transactions' && Array.isArray(value))
          setTransactions(value as FinancialTransaction[]);
        if (key === 'invoices' && Array.isArray(value))
          setInvoices(value as BillingInvoiceRecord[]);
      } finally {
        window.setTimeout(() => {
          remoteSyncFlagRef.current = false;
        }, 0);
      }
    });
  }, []);

  // Écoute Firebase Auth (Google & E-mail/Mot de passe)
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      setAuthReady(true);
      setLastFirestoreError(null);
      if (!user) {
        setIsAdminVerified(false);
        setFirestoreSyncActive(false);
        setSystemConfig((prev) => ({
          ...prev,
          firebase: {
            ...prev.firebase,
            projectId: FIREBASE_APP_CONFIG.projectId,
            authDomain: FIREBASE_APP_CONFIG.authDomain,
            connectionStatus: 'ready_for_credentials',
          },
        }));
        return;
      }

      try {
        const isAdmin = await checkIsFirestoreAdmin(user);
        setIsAdminVerified(isAdmin);
        setSystemConfig((prev) => ({
          ...prev,
          firebase: {
            ...prev.firebase,
            projectId: FIREBASE_APP_CONFIG.projectId,
            authDomain: FIREBASE_APP_CONFIG.authDomain,
            connectionStatus: isAdmin ? 'connected' : 'ready_for_credentials',
          },
        }));
        if (isAdmin && user.email?.toLowerCase() === 'diazfine@gmail.com') {
          void upsertFirestoreDoc(
            'admins',
            user.uid,
            {
              uid: user.uid,
              email: user.email,
              role: 'super_admin',
              createdAt: new Date().toISOString(),
            },
            OperationType.WRITE
          ).catch(() => {
            // Ignoré silencieusement si déjà bootstrappé
          });
        }
      } catch (err) {
        setIsAdminVerified(false);
        setLastFirestoreError(err instanceof Error ? err.message : String(err));
      }
    });
    return unsubscribe;
  }, []);

  // Abonnements Cloud Firestore temps réel (strictement conditionnés à authReady + admin vérifié)
  const firebaseUid = firebaseUser?.uid;
  useEffect(() => {
    if (!authReady || !firebaseUid || !isAdminVerified) {
      setFirestoreSyncActive(false);
      return;
    }

    setFirestoreSyncActive(true);
    const applyRemote = (fn: () => void) => {
      remoteSyncFlagRef.current = true;
      try {
        fn();
      } finally {
        window.setTimeout(() => {
          remoteSyncFlagRef.current = false;
        }, 0);
      }
    };

    const onSnapshotErr = (err: unknown) => {
      setLastFirestoreError(err instanceof Error ? err.message : String(err));
    };

    const unsubscribers = [
      subscribeCollectionLimited<BackofficeUserAccount>(
        'backoffice_users',
        50,
        (items) => {
          if (items.length > 0) applyRemote(() => setBackofficeUsers(items));
        },
        onSnapshotErr
      ),
      subscribeCollectionLimited<ManagedDriver>(
        'drivers',
        50,
        (items) => {
          if (items.length > 0) applyRemote(() => setDrivers(items));
        },
        onSnapshotErr
      ),
      subscribeCollectionLimited<ManagedClient>(
        'clients',
        50,
        (items) => {
          if (items.length > 0) applyRemote(() => setClients(items));
        },
        onSnapshotErr
      ),
      subscribeCollectionLimited<LogisticsOrder>(
        'orders',
        50,
        (items) => {
          if (items.length > 0) applyRemote(() => setOrders(items));
        },
        onSnapshotErr
      ),
      subscribeCollectionLimited<WarehouseDepot>(
        'warehouses',
        30,
        (items) => {
          if (items.length > 0) applyRemote(() => setWarehouses(items));
        },
        onSnapshotErr
      ),
      subscribeCollectionLimited<EmergencyIncident>(
        'incidents',
        50,
        (items) => {
          if (items.length > 0) applyRemote(() => setIncidents(items));
        },
        onSnapshotErr
      ),
      subscribeCollectionLimited<StrategicDirective>(
        'strategic_directives',
        30,
        (items) => {
          if (items.length > 0) applyRemote(() => setStrategicDirectives(items));
        },
        onSnapshotErr
      ),
      subscribeCollectionLimited<DriverCashoutRequest>(
        'cashout_requests',
        50,
        (items) => {
          if (items.length > 0) applyRemote(() => setCashoutRequests(items));
        },
        onSnapshotErr
      ),
      subscribeCollectionLimited<FinancialTransaction>(
        'wallets_transactions',
        50,
        (items) => {
          if (items.length > 0) applyRemote(() => setTransactions(items));
        },
        onSnapshotErr
      ),
      subscribeCollectionLimited<BillingInvoiceRecord>(
        'invoices',
        50,
        (items) => {
          if (items.length > 0) applyRemote(() => setInvoices(items));
        },
        onSnapshotErr
      ),
      subscribeCollectionLimited<SecurityAuditLog>(
        'audit_logs',
        50,
        (items) => {
          if (items.length > 0) {
            const sorted = [...items].sort((a, b) =>
              b.isoTimestamp.localeCompare(a.isoTimestamp)
            );
            applyRemote(() => setAuditLogs(sorted));
          }
        },
        onSnapshotErr
      ),
      subscribeCollectionLimited<{ configKey: string; payload: unknown }>(
        'system_config',
        10,
        (items) => {
          const platformDoc = items.find((d) => d.configKey === 'platform');
          const pricingDoc = items.find((d) => d.configKey === 'pricing');
          if (platformDoc?.payload && typeof platformDoc.payload === 'object') {
            applyRemote(() =>
              setSystemConfig({
                ...(platformDoc.payload as SystemConfigState),
                firebase: {
                  ...(platformDoc.payload as SystemConfigState).firebase,
                  projectId: FIREBASE_APP_CONFIG.projectId,
                  authDomain: FIREBASE_APP_CONFIG.authDomain,
                  connectionStatus: 'connected',
                },
              })
            );
          }
          if (pricingDoc?.payload && typeof pricingDoc.payload === 'object') {
            applyRemote(() => setPricingConfig(pricingDoc.payload as PricingRuleConfig));
          }
        },
        onSnapshotErr
      ),
    ];

    return () => {
      unsubscribers.forEach((unsub) => unsub());
    };
  }, [authReady, firebaseUid, isAdminVerified]);

  const recomputeDriverVerification = (
    drv: ManagedDriver,
    nextDocs: ManagedDriver['documents']
  ): ManagedDriver['verificationStatus'] => {
    const isTwoOrThreeWheeler = drv.vehicleCode === 'moto' || drv.vehicleCode === 'tricycle';
    const cniComplete =
      nextDocs.cni.number.trim().length >= 8 &&
      Boolean(nextDocs.cni.rectoPhotoUrl) &&
      Boolean(nextDocs.cni.versoPhotoUrl);

    const statuses = [nextDocs.cni.status, nextDocs.permis.status, nextDocs.carteGrise.status];
    if (statuses.includes('rejected')) return 'rejected';
    if (isTwoOrThreeWheeler && !cniComplete) return 'pending';
    if (statuses.every((s) => s === 'approved')) return 'approved';
    return 'pending';
  };

  // =========================================================================
  // 1. ACTIONS SUPER-ADMINISTRATEUR (/administrateur)
  // =========================================================================
  const superAdminActions: ManagementEcosystemStore['superAdminActions'] = {
    createBackofficeUser: (payload) => {
      const id = `bo-${Date.now().toString().slice(-4)}`;
      const isSuper = payload.roleCode === 'super_admin';
      const newUser: BackofficeUserAccount = {
        id,
        firebaseUid: `fb_uid_${payload.roleCode}_${Date.now().toString().slice(-5)}`,
        fullName: payload.fullName.trim(),
        email: payload.email.trim().toLowerCase(),
        phone: payload.phone.trim(),
        roleCode: payload.roleCode,
        roleTitle: ROLE_TITLES[payload.roleCode],
        allowedSpaces: payload.allowedSpaces,
        permissions: {
          canManageSystemConfig: isSuper,
          canManageBackofficeUsers: isSuper,
          canManageLogisticsOps: payload.allowedSpaces.includes('administration'),
          canValidateDriverDocs: payload.allowedSpaces.includes('administration'),
          canViewStrategicKpis: payload.allowedSpaces.includes('direction'),
          canManageFinanceAndCashouts: payload.allowedSpaces.includes('finances'),
          canExportSecurityAudit: isSuper || payload.allowedSpaces.includes('direction'),
        },
        isActive: true,
        mfaEnabled: systemConfig.general.enforceBackofficeMfa,
        lastLoginAt: 'Jamais connecté',
        createdAt: new Date().toLocaleDateString('fr-FR', {
          day: '2-digit',
          month: 'short',
          year: 'numeric',
        }),
      };
      setBackofficeUsers((prev) => [newUser, ...prev]);
      persistToFirestore(
        'backoffice_users',
        newUser.id,
        newUser as unknown as Record<string, unknown>,
        OperationType.CREATE
      );
      appendAudit(
        'administrateur',
        'warning',
        'Super-Administrateur',
        'Contrôle Système',
        'backoffice_user_created',
        `Compte back-office créé : ${newUser.fullName} (${newUser.roleTitle})`,
        `Espaces autorisés : ${newUser.allowedSpaces.map((s) => `/${s}`).join(', ')}`,
        newUser.id
      );
    },

    updateBackofficeUser: (userId, updates) => {
      let updatedDoc: BackofficeUserAccount | null = null;
      setBackofficeUsers((prev) =>
        prev.map((u) => {
          if (u.id !== userId) return u;
          updatedDoc = { ...u, ...updates };
          return updatedDoc;
        })
      );
      if (updatedDoc) {
        persistToFirestore(
          'backoffice_users',
          userId,
          updatedDoc as unknown as Record<string, unknown>,
          OperationType.UPDATE
        );
      }
      appendAudit(
        'administrateur',
        'warning',
        'Super-Administrateur',
        'Contrôle Système',
        'backoffice_role_updated',
        `Droits d’accès modifiés pour le compte ${userId}`,
        `Espaces : ${updates.allowedSpaces.map((s) => `/${s}`).join(', ')} · Statut : ${
          updates.isActive ? 'Actif' : 'Suspendu'
        }`,
        userId
      );
    },

    updateSystemConfig: (nextConfig, summaryNote) => {
      setSystemConfig(nextConfig);
      persistToFirestore(
        'system_config',
        'platform',
        {
          configKey: 'platform',
          payload: nextConfig,
          updatedAtIso: new Date().toISOString(),
        },
        OperationType.WRITE
      );
      appendAudit(
        'administrateur',
        nextConfig.general.maintenanceMode ? 'critical' : 'warning',
        'Super-Administrateur',
        'Contrôle Technique',
        'system_config_updated',
        summaryNote,
        `Env: ${nextConfig.general.environment} · Firebase: ${nextConfig.firebase.connectionStatus} · Maps: ${
          nextConfig.googleMaps.enabled ? 'Actif' : 'Inactif'
        }`
      );
    },

    logSecurityEvent: (severity, summary, details) => {
      appendAudit(
        'administrateur',
        severity,
        'Super-Administrateur',
        'Audit Sécurité',
        'integration_toggled',
        summary,
        details
      );
    },
  };

  // =========================================================================
  // 2. ACTIONS ADMINISTRATION OPÉRATIONNELLE (/administration)
  // =========================================================================
  const adminLogisticsActions: ManagementEcosystemStore['adminLogisticsActions'] = {
    reviewDriverCniSide: (driverId, side, status, rejectionReason) => {
      let updatedDriver: ManagedDriver | null = null;
      setDrivers((prev) =>
        prev.map((drv) => {
          if (drv.id !== driverId) return drv;
          const prevCni = drv.documents.cni;
          const nextRectoStatus = side === 'recto' ? status : prevCni.rectoStatus;
          const nextVersoStatus = side === 'verso' ? status : prevCni.versoStatus;
          const nextCniStatus: DocumentCheckStatus =
            nextRectoStatus === 'rejected' || nextVersoStatus === 'rejected'
              ? 'rejected'
              : nextRectoStatus === 'approved' && nextVersoStatus === 'approved'
              ? 'approved'
              : 'pending';

          const nextDocs: ManagedDriver['documents'] = {
            ...drv.documents,
            cni: {
              ...prevCni,
              rectoStatus: nextRectoStatus,
              versoStatus: nextVersoStatus,
              status: nextCniStatus,
              rejectionReason:
                nextCniStatus === 'rejected'
                  ? rejectionReason || `Photo CNI ${side} non conforme`
                  : undefined,
            },
          };

          updatedDriver = {
            ...drv,
            documents: nextDocs,
            verificationStatus: recomputeDriverVerification(drv, nextDocs),
            updatedAtIso: new Date().toISOString(),
          };
          return updatedDriver;
        })
      );
      if (updatedDriver) {
        persistToFirestore(
          'drivers',
          driverId,
          updatedDriver as unknown as Record<string, unknown>,
          OperationType.UPDATE
        );
      }
      appendAudit(
        'administration',
        'info',
        'Responsable Logistique',
        'Administration',
        'driver_doc_validation',
        `Contrôle CNI (${side.toUpperCase()}) : ${status} pour ${driverId}`,
        rejectionReason || `Vérification face ${side} effectuée.`,
        driverId
      );
    },

    updateDriverCniNumber: (driverId, cniNumber) => {
      let updatedDriver: ManagedDriver | null = null;
      setDrivers((prev) =>
        prev.map((drv) => {
          if (drv.id !== driverId) return drv;
          const nextDocs = {
            ...drv.documents,
            cni: {
              ...drv.documents.cni,
              number: cniNumber.trim(),
            },
          };
          updatedDriver = {
            ...drv,
            documents: nextDocs,
            verificationStatus: recomputeDriverVerification(drv, nextDocs),
            updatedAtIso: new Date().toISOString(),
          };
          return updatedDriver;
        })
      );
      if (cniDebounceTimersRef.current[driverId]) {
        window.clearTimeout(cniDebounceTimersRef.current[driverId]);
      }
      cniDebounceTimersRef.current[driverId] = window.setTimeout(() => {
        if (updatedDriver) {
          persistToFirestore(
            'drivers',
            driverId,
            updatedDriver as unknown as Record<string, unknown>,
            OperationType.UPDATE
          );
        }
      }, 1200);
    },

    reviewDriverDocument: (driverId, docType, status, rejectionReason) => {
      let updatedDriver: ManagedDriver | null = null;
      setDrivers((prev) =>
        prev.map((drv) => {
          if (drv.id !== driverId) return drv;
          const nextDocs = { ...drv.documents };
          if (docType === 'cni') {
            nextDocs.cni = {
              ...drv.documents.cni,
              rectoStatus: status,
              versoStatus: status,
              status,
              rejectionReason:
                status === 'rejected' ? rejectionReason || 'CNI non conforme' : undefined,
            };
          } else {
            nextDocs[docType] = {
              ...drv.documents[docType],
              status,
              rejectionReason:
                status === 'rejected' ? rejectionReason || 'Pièce illisible' : undefined,
            };
          }

          updatedDriver = {
            ...drv,
            documents: nextDocs,
            verificationStatus: recomputeDriverVerification(drv, nextDocs),
            updatedAtIso: new Date().toISOString(),
          };
          return updatedDriver;
        })
      );
      if (updatedDriver) {
        persistToFirestore(
          'drivers',
          driverId,
          updatedDriver as unknown as Record<string, unknown>,
          OperationType.UPDATE
        );
      }
      appendAudit(
        'administration',
        'info',
        'Responsable Logistique',
        'Administration',
        'driver_doc_validation',
        `Document ${docType.toUpperCase()} (${status}) pour chauffeur ${driverId}`,
        rejectionReason || 'Contrôle documentaire effectué.',
        driverId
      );
    },

    toggleDriverOnline: (driverId) => {
      let updatedDriver: ManagedDriver | null = null;
      setDrivers((prev) =>
        prev.map((d) => {
          if (d.id !== driverId) return d;
          updatedDriver = {
            ...d,
            isOnline: !d.isOnline,
            updatedAtIso: new Date().toISOString(),
          };
          return updatedDriver;
        })
      );
      if (updatedDriver) {
        persistToFirestore(
          'drivers',
          driverId,
          updatedDriver as unknown as Record<string, unknown>,
          OperationType.UPDATE
        );
      }
    },

    reassignOrderDriver: (orderId, driverId) => {
      const targetDriver = drivers.find((d) => d.id === driverId);
      if (!targetDriver) return;
      let updatedOrder: LogisticsOrder | null = null;
      setOrders((prev) =>
        prev.map((ord) => {
          if (ord.id !== orderId) return ord;
          updatedOrder = {
            ...ord,
            assignedDriverId: targetDriver.id,
            assignedDriverName: targetDriver.fullName,
            assignedDriverPlate: targetDriver.vehiclePlate,
            status: ord.status === 'searching_driver' ? 'driver_assigned' : ord.status,
            liveProgressPercent: Math.max(ord.liveProgressPercent, 15),
            updatedAtIso: new Date().toISOString(),
          };
          return updatedOrder;
        })
      );
      if (updatedOrder) {
        publishOrderSyncToEcosystem(updatedOrder, 'order:reassigned');
        persistToFirestore(
          'orders',
          orderId,
          updatedOrder as unknown as Record<string, unknown>,
          OperationType.UPDATE
        );
      }
      appendAudit(
        'administration',
        'info',
        'Régulateur Logistique',
        'Administration',
        'order_reassigned',
        `Course ${orderId} affectée à ${targetDriver.fullName}`,
        `Véhicule : ${targetDriver.vehicleDisplayLabel} (${targetDriver.vehiclePlate}).`,
        orderId
      );
    },

    cancelOrderAdmin: (orderId, reason) => {
      let updatedOrder: LogisticsOrder | null = null;
      setOrders((prev) =>
        prev.map((ord) => {
          if (ord.id !== orderId) return ord;
          updatedOrder = {
            ...ord,
            status: 'cancelled',
            cancellationReason: reason,
            updatedAtIso: new Date().toISOString(),
          };
          return updatedOrder;
        })
      );
      if (updatedOrder) {
        publishOrderSyncToEcosystem(updatedOrder, 'order:cancelled');
        persistToFirestore(
          'orders',
          orderId,
          updatedOrder as unknown as Record<string, unknown>,
          OperationType.UPDATE
        );
      }
      appendAudit(
        'administration',
        'warning',
        'Modérateur Logistique',
        'Administration',
        'order_cancelled',
        `Course ${orderId} annulée par l'administration`,
        `Motif : ${reason}`,
        orderId
      );
    },

    advanceOrderStatus: (orderId, nextStatus) => {
      const progressMap: Record<LogisticsOrder['status'], number> = {
        searching_driver: 5,
        driver_assigned: 20,
        en_route_pickup: 35,
        loading: 50,
        in_transit: 75,
        unloading: 90,
        driver_completed: 95,
        delivered: 100,
        cancelled: 0,
      };
      let updatedOrder: LogisticsOrder | null = null;
      setOrders((prev) =>
        prev.map((o) => {
          if (o.id !== orderId) return o;
          updatedOrder = {
            ...o,
            status: nextStatus,
            liveProgressPercent: progressMap[nextStatus],
            updatedAtIso: new Date().toISOString(),
          };
          return updatedOrder;
        })
      );
      if (updatedOrder) {
        publishOrderSyncToEcosystem(updatedOrder, 'order:status_updated');
        persistToFirestore(
          'orders',
          orderId,
          updatedOrder as unknown as Record<string, unknown>,
          OperationType.UPDATE
        );
      }
    },

    updateWarehouseStatus: (warehouseId, status) => {
      let updatedWarehouse: WarehouseDepot | null = null;
      setWarehouses((prev) =>
        prev.map((w) => {
          if (w.id !== warehouseId) return w;
          updatedWarehouse = { ...w, status };
          return updatedWarehouse;
        })
      );
      if (updatedWarehouse) {
        persistToFirestore(
          'warehouses',
          warehouseId,
          updatedWarehouse as unknown as Record<string, unknown>,
          OperationType.UPDATE
        );
      }
    },

    resolveEmergencyIncident: (incidentId, resolutionNote) => {
      let updatedIncident: EmergencyIncident | null = null;
      setIncidents((prev) =>
        prev.map((inc) => {
          if (inc.id !== incidentId) return inc;
          updatedIncident = { ...inc, status: 'resolved', resolutionNote };
          return updatedIncident;
        })
      );
      if (updatedIncident) {
        persistToFirestore(
          'incidents',
          incidentId,
          updatedIncident as unknown as Record<string, unknown>,
          OperationType.UPDATE
        );
      }
      appendAudit(
        'administration',
        'info',
        'Cellule Urgence BAGO',
        'Administration',
        'emergency_resolved',
        `Incident d'urgence ${incidentId} clôturé`,
        resolutionNote,
        incidentId
      );
    },

    toggleClientBlockStatus: (clientId, reason) => {
      let updatedClient: ManagedClient | null = null;
      setClients((prev) =>
        prev.map((c) => {
          if (c.id !== clientId) return c;
          const nextStatus = c.status === 'active' ? 'suspended' : 'active';
          updatedClient = {
            ...c,
            status: nextStatus,
            suspensionReason:
              nextStatus === 'suspended' ? reason || 'Blocage administratif' : undefined,
            updatedAtIso: new Date().toISOString(),
          };
          return updatedClient;
        })
      );
      if (updatedClient) {
        persistToFirestore(
          'clients',
          clientId,
          updatedClient as unknown as Record<string, unknown>,
          OperationType.UPDATE
        );
      }
      appendAudit(
        'administration',
        'warning',
        'Administrateur Comptes Clients',
        'Administration',
        'client_status_changed',
        `Statut compte client ${clientId} modifié`,
        reason || 'Action de modération client.',
        clientId
      );
    },
  };

  // =========================================================================
  // 3. ACTIONS DIRECTION STRATÉGIQUE (/direction)
  // =========================================================================
  const directionActions: ManagementEcosystemStore['directionActions'] = {
    addStrategicDirective: (payload) => {
      const directive: StrategicDirective = {
        id: `DIR-${Date.now().toString().slice(-3)}`,
        title: payload.title,
        horizon: payload.horizon,
        targetZone: payload.targetZone,
        kpiTarget: payload.kpiTarget,
        progressPercent: 10,
        status: 'on_track',
        ownerName: payload.ownerName,
        createdAt: new Date().toLocaleDateString('fr-FR', {
          day: '2-digit',
          month: 'short',
          year: 'numeric',
        }),
      };
      setStrategicDirectives((prev) => [directive, ...prev]);
      persistToFirestore(
        'strategic_directives',
        directive.id,
        directive as unknown as Record<string, unknown>,
        OperationType.CREATE
      );
      appendAudit(
        'direction',
        'info',
        payload.ownerName,
        'Direction Générale',
        'strategic_directive_logged',
        `Orientation stratégique créée : ${payload.title}`,
        `Zone : ${payload.targetZone} · Objectif : ${payload.kpiTarget}`,
        directive.id
      );
    },

    updateDirectiveStatus: (directiveId, status, progressPercent) => {
      let updatedDir: StrategicDirective | null = null;
      setStrategicDirectives((prev) =>
        prev.map((d) => {
          if (d.id !== directiveId) return d;
          updatedDir = { ...d, status, progressPercent };
          return updatedDir;
        })
      );
      if (updatedDir) {
        persistToFirestore(
          'strategic_directives',
          directiveId,
          updatedDir as unknown as Record<string, unknown>,
          OperationType.UPDATE
        );
      }
    },
  };

  // =========================================================================
  // 4. ACTIONS FINANCES & COMPTABILITÉ (/finances)
  // =========================================================================
  const financeActions: ManagementEcosystemStore['financeActions'] = {
    updatePricingRules: (nextRules) => {
      const clampedRate = Math.min(25, Math.max(5, Math.round(nextRules.commissionRatePercent)));
      const normalized: PricingRuleConfig = {
        ...nextRules,
        commissionRatePercent: clampedRate,
      };
      setPricingConfig(normalized);
      persistToFirestore(
        'system_config',
        'pricing',
        {
          configKey: 'pricing',
          payload: normalized,
          updatedAtIso: new Date().toISOString(),
        },
        OperationType.WRITE
      );
      appendAudit(
        'finances',
        'warning',
        'Directeur Financier',
        'Finances',
        'commission_rate_updated',
        `Barème mis à jour : Commission BAGO ${clampedRate}% (Chauffeur ${100 - clampedRate}%)`,
        `Manutention: ${normalized.porterFeeXOF} FCFA · Péage corridor: ${normalized.longDistanceTollXOF} FCFA.`
      );
    },

    approveCashoutRequest: (cashoutId) => {
      const req = cashoutRequests.find((c) => c.id === cashoutId);
      if (!req || req.status !== 'pending') return;

      const driver = drivers.find((d) => d.id === req.driverId);
      const balanceBefore = driver?.walletBalanceXOF ?? req.amountXOF;
      const balanceAfter = Math.max(0, balanceBefore - req.amountXOF);
      const payoutRef = `${req.method === 'wave' ? 'WV' : 'OM'}-PAY-${Date.now().toString().slice(-6)}`;

      const completedReq: DriverCashoutRequest = {
        ...req,
        status: 'completed',
        completedAt: `Aujourd’hui ${nowTimeStr()}`,
        payoutReference: payoutRef,
      };
      setCashoutRequests((prev) =>
        prev.map((c) => (c.id === cashoutId ? completedReq : c))
      );
      persistToFirestore(
        'cashout_requests',
        cashoutId,
        completedReq as unknown as Record<string, unknown>,
        OperationType.UPDATE
      );

      setDrivers((prev) =>
        prev.map((d) => {
          if (d.id !== req.driverId) return d;
          const updated = { ...d, walletBalanceXOF: balanceAfter };
          persistToFirestore(
            'drivers',
            d.id,
            updated as unknown as Record<string, unknown>,
            OperationType.UPDATE
          );
          return updated;
        })
      );

      const newTx: FinancialTransaction = {
        id: `tx-${Date.now()}`,
        driverId: req.driverId,
        driverName: req.driverName,
        type: 'cashout_payout',
        amountXOF: req.amountXOF,
        balanceBeforeXOF: balanceBefore,
        balanceAfterXOF: balanceAfter,
        channel: req.method,
        timestamp: `Aujourd’hui ${nowTimeStr()}`,
        referenceNumber: payoutRef,
      };
      setTransactions((prev) => [newTx, ...prev]);
      persistToFirestore(
        'wallets_transactions',
        newTx.id,
        newTx as unknown as Record<string, unknown>,
        OperationType.CREATE
      );

      appendAudit(
        'finances',
        'info',
        'Trésorerie BAGO',
        'Finances',
        'cashout_validated',
        `Versement ${req.method.toUpperCase()} validé : ${req.amountXOF.toLocaleString('fr-FR')} FCFA à ${req.driverName}`,
        `Référence : ${payoutRef} vers ${req.destinationPhone}.`,
        cashoutId
      );
    },

    rejectCashoutRequest: (cashoutId, reason) => {
      let rejectedDoc: DriverCashoutRequest | null = null;
      setCashoutRequests((prev) =>
        prev.map((c) => {
          if (c.id !== cashoutId) return c;
          rejectedDoc = { ...c, status: 'rejected' };
          return rejectedDoc;
        })
      );
      if (rejectedDoc) {
        persistToFirestore(
          'cashout_requests',
          cashoutId,
          rejectedDoc as unknown as Record<string, unknown>,
          OperationType.UPDATE
        );
      }
      appendAudit(
        'finances',
        'warning',
        'Contrôle Comptable',
        'Finances',
        'cashout_validated',
        `Retrait ${cashoutId} refusé`,
        reason,
        cashoutId
      );
    },

    creditDriverPrepaid: (driverId, amountXOF, channel) => {
      const driver = drivers.find((d) => d.id === driverId);
      if (!driver || amountXOF <= 0) return;
      const before = driver.prepaidCreditXOF;
      const after = before + amountXOF;
      const ref = `${channel.toUpperCase()}-TOPUP-${Date.now().toString().slice(-5)}`;

      setDrivers((prev) =>
        prev.map((d) => {
          if (d.id !== driverId) return d;
          const updated = { ...d, prepaidCreditXOF: after };
          persistToFirestore(
            'drivers',
            d.id,
            updated as unknown as Record<string, unknown>,
            OperationType.UPDATE
          );
          return updated;
        })
      );
      const newTx: FinancialTransaction = {
        id: `tx-${Date.now()}`,
        driverId,
        driverName: driver.fullName,
        type: 'deposit',
        amountXOF,
        balanceBeforeXOF: before,
        balanceAfterXOF: after,
        channel,
        timestamp: `Aujourd’hui ${nowTimeStr()}`,
        referenceNumber: ref,
      };
      setTransactions((prev) => [newTx, ...prev]);
      persistToFirestore(
        'wallets_transactions',
        newTx.id,
        newTx as unknown as Record<string, unknown>,
        OperationType.CREATE
      );
    },

    generateOrderInvoice: (orderId) => {
      const order = orders.find((o) => o.id === orderId);
      if (!order) return;
      if (invoices.some((i) => i.orderId === orderId)) return;

      const invoice: BillingInvoiceRecord = {
        id: `INV-${Date.now()}`,
        invoiceNumber: `FAC-BAGO-2026-${(1000 + invoices.length).toString()}`,
        orderId: order.id,
        clientName: order.clientName,
        driverName: order.assignedDriverName || 'En attente',
        zoneCity: order.zoneCity,
        grossAmountXOF: order.totalPriceXOF,
        commissionRatePercent: order.commissionRatePercent,
        bagoCommissionXOF: order.platformCommissionXOF,
        driverNetEarningsXOF: order.driverNetEarningsXOF,
        paymentMethod: order.paymentMethod.toUpperCase(),
        status: order.paymentStatus === 'paid' ? 'settled' : 'issued',
        issuedAt: `Aujourd’hui ${nowTimeStr()}`,
      };
      setInvoices((prev) => [invoice, ...prev]);
      persistToFirestore(
        'invoices',
        invoice.id,
        invoice as unknown as Record<string, unknown>,
        OperationType.CREATE
      );
      appendAudit(
        'finances',
        'info',
        'Facturation BAGO',
        'Finances',
        'invoice_generated',
        `Facture ${invoice.invoiceNumber} générée pour ${order.id}`,
        `Brut ${order.totalPriceXOF.toLocaleString('fr-FR')} FCFA · Commission ${order.platformCommissionXOF.toLocaleString('fr-FR')} FCFA.`,
        invoice.id
      );
    },
  };

  const syncSeedToFirestore = async (): Promise<number> => {
    if (!firebaseUser || !isAdminVerified) {
      throw new Error('Connexion administrateur Firebase requise pour synchroniser.');
    }
    let total = 0;
    total += await writeBoundedCollectionSeed(
      'system_config',
      [
        {
          id: 'platform',
          data: {
            configKey: 'platform',
            payload: systemConfig,
            updatedAtIso: new Date().toISOString(),
          },
        },
        {
          id: 'pricing',
          data: {
            configKey: 'pricing',
            payload: pricingConfig,
            updatedAtIso: new Date().toISOString(),
          },
        },
      ],
      10
    );
    total += await writeBoundedCollectionSeed(
      'backoffice_users',
      backofficeUsers.map((u) => ({ id: u.id, data: u as unknown as Record<string, unknown> })),
      10
    );
    total += await writeBoundedCollectionSeed(
      'drivers',
      drivers.map((d) => ({ id: d.id, data: d as unknown as Record<string, unknown> })),
      10
    );
    total += await writeBoundedCollectionSeed(
      'clients',
      clients.map((c) => ({ id: c.id, data: c as unknown as Record<string, unknown> })),
      10
    );
    total += await writeBoundedCollectionSeed(
      'orders',
      orders.map((o) => ({ id: o.id, data: o as unknown as Record<string, unknown> })),
      10
    );
    total += await writeBoundedCollectionSeed(
      'warehouses',
      warehouses.map((w) => ({ id: w.id, data: w as unknown as Record<string, unknown> })),
      10
    );
    total += await writeBoundedCollectionSeed(
      'incidents',
      incidents.map((i) => ({ id: i.id, data: i as unknown as Record<string, unknown> })),
      10
    );
    total += await writeBoundedCollectionSeed(
      'strategic_directives',
      strategicDirectives.map((s) => ({
        id: s.id,
        data: s as unknown as Record<string, unknown>,
      })),
      10
    );
    total += await writeBoundedCollectionSeed(
      'cashout_requests',
      cashoutRequests.map((c) => ({ id: c.id, data: c as unknown as Record<string, unknown> })),
      10
    );
    total += await writeBoundedCollectionSeed(
      'wallets_transactions',
      transactions.map((t) => ({ id: t.id, data: t as unknown as Record<string, unknown> })),
      10
    );
    total += await writeBoundedCollectionSeed(
      'invoices',
      invoices.map((inv) => ({ id: inv.id, data: inv as unknown as Record<string, unknown> })),
      10
    );
    total += await writeBoundedCollectionSeed(
      'audit_logs',
      auditLogs.slice(0, 10).map((a) => ({
        id: a.id,
        data: a as unknown as Record<string, unknown>,
      })),
      10
    );
    return total;
  };

  const value: ManagementEcosystemStore = {
    backofficeUsers,
    systemConfig,
    auditLogs,
    drivers,
    clients,
    orders,
    warehouses,
    incidents,
    growthSeries,
    strategicDirectives,
    pricingConfig,
    transactions,
    cashoutRequests,
    invoices,
    firebaseAuth: {
      firebaseUser,
      authReady,
      isAdminVerified,
      firestoreSyncActive,
      lastFirestoreError,
      syncSeedToFirestore,
    },
    superAdminActions,
    adminLogisticsActions,
    directionActions,
    financeActions,
  };

  return <ManagementContext.Provider value={value}>{children}</ManagementContext.Provider>;
};

// ============================================================================
// HOOKS CLOISONNÉS PAR ESPACE (1 hook dédié par route)
// ============================================================================

export function useFirebaseAuth() {
  const ctx = useContext(ManagementContext);
  if (!ctx) throw new Error('useFirebaseAuth hors ManagementEcosystemProvider');
  return ctx.firebaseAuth;
}

export function useGlobalBackofficeAuth() {
  const ctx = useContext(ManagementContext);
  if (!ctx) throw new Error('useGlobalBackofficeAuth hors ManagementEcosystemProvider');
  return useMemo(
    () => ({
      backofficeUsers: ctx.backofficeUsers,
      maintenanceMode: ctx.systemConfig.general.maintenanceMode,
      maintenanceMessage: ctx.systemConfig.general.maintenanceMessage,
      firebaseStatus: ctx.systemConfig.firebase.connectionStatus,
    }),
    [
      ctx.backofficeUsers,
      ctx.systemConfig.general.maintenanceMode,
      ctx.systemConfig.general.maintenanceMessage,
      ctx.systemConfig.firebase.connectionStatus,
    ]
  );
}

export function useSuperAdminSystem() {
  const ctx = useContext(ManagementContext);
  if (!ctx) throw new Error('useSuperAdminSystem hors ManagementEcosystemProvider');
  return useMemo(
    () => ({
      backofficeUsers: ctx.backofficeUsers,
      systemConfig: ctx.systemConfig,
      auditLogs: ctx.auditLogs,
      firestoreSchema: FIRESTORE_SHARED_SCHEMA,
      platformCounts: {
        drivers: ctx.drivers.length,
        clients: ctx.clients.length,
        orders: ctx.orders.length,
        invoices: ctx.invoices.length,
      },
      actions: ctx.superAdminActions,
    }),
    [
      ctx.backofficeUsers,
      ctx.systemConfig,
      ctx.auditLogs,
      ctx.drivers.length,
      ctx.clients.length,
      ctx.orders.length,
      ctx.invoices.length,
      ctx.superAdminActions,
    ]
  );
}

export function useAdminLogistics() {
  const ctx = useContext(ManagementContext);
  if (!ctx) throw new Error('useAdminLogistics hors ManagementEcosystemProvider');
  return useMemo(
    () => ({
      drivers: ctx.drivers,
      clients: ctx.clients,
      orders: ctx.orders,
      warehouses: ctx.warehouses,
      incidents: ctx.incidents,
      actions: ctx.adminLogisticsActions,
    }),
    [
      ctx.drivers,
      ctx.clients,
      ctx.orders,
      ctx.warehouses,
      ctx.incidents,
      ctx.adminLogisticsActions,
    ]
  );
}

export function useDirectionExecutive() {
  const ctx = useContext(ManagementContext);
  if (!ctx) throw new Error('useDirectionExecutive hors ManagementEcosystemProvider');

  const zoneMetrics: ZoneVolumeMetric[] = useMemo(() => {
    const map = new Map<string, LogisticsOrder[]>();
    ctx.orders.forEach((o) => {
      const list = map.get(o.zoneCity) || [];
      list.push(o);
      map.set(o.zoneCity, list);
    });
    return Array.from(map.entries()).map(([zone, list]) => {
      const nonCancelled = list.filter((o) => o.status !== 'cancelled');
      const assigned = nonCancelled.filter((o) => Boolean(o.assignedDriverId));
      const delivered = list.filter((o) => o.status === 'delivered');
      const cancelled = list.filter((o) => o.status === 'cancelled');
      const avgPickup =
        nonCancelled.length > 0
          ? Math.round(
              nonCancelled.reduce((acc, o) => acc + o.pickupResponseMinutes, 0) /
                nonCancelled.length
            )
          : 0;
      return {
        zone,
        totalOrders: list.length,
        deliveredOrders: delivered.length,
        cancelledOrders: cancelled.length,
        acceptanceRatePercent:
          nonCancelled.length > 0 ? Math.round((assigned.length / nonCancelled.length) * 100) : 0,
        deliveryRatePercent:
          nonCancelled.length > 0 ? Math.round((delivered.length / nonCancelled.length) * 100) : 0,
        avgPickupMinutes: avgPickup,
        grossRevenueXOF: nonCancelled.reduce((acc, o) => acc + o.totalPriceXOF, 0),
      };
    });
  }, [ctx.orders]);

  const vehicleBreakdown = useMemo(() => {
    const counts: Record<VehicleCode, number> = {
      moto: 0,
      tricycle: 0,
      pickup: 0,
      camionnette: 0,
      camion_plateau: 0,
      grand_camion: 0,
    };
    ctx.orders.forEach((o) => {
      counts[o.vehicleCode] = (counts[o.vehicleCode] || 0) + 1;
    });
    return counts;
  }, [ctx.orders]);

  return {
    drivers: ctx.drivers,
    clients: ctx.clients,
    driversCount: ctx.drivers.length,
    onlineDriversCount: ctx.drivers.filter((d) => d.isOnline).length,
    approvedDriversCount: ctx.drivers.filter((d) => d.verificationStatus === 'approved').length,
    clientsCount: ctx.clients.length,
    orders: ctx.orders,
    zoneMetrics,
    vehicleBreakdown,
    growthSeries: ctx.growthSeries,
    strategicDirectives: ctx.strategicDirectives,
    actions: ctx.directionActions,
  };
}

export function useFinanceAccounting() {
  const ctx = useContext(ManagementContext);
  if (!ctx) throw new Error('useFinanceAccounting hors ManagementEcosystemProvider');
  return useMemo(
    () => ({
      pricingConfig: ctx.pricingConfig,
      drivers: ctx.drivers,
      orders: ctx.orders,
      transactions: ctx.transactions,
      cashoutRequests: ctx.cashoutRequests,
      invoices: ctx.invoices,
      actions: ctx.financeActions,
    }),
    [
      ctx.pricingConfig,
      ctx.drivers,
      ctx.orders,
      ctx.transactions,
      ctx.cashoutRequests,
      ctx.invoices,
      ctx.financeActions,
    ]
  );
}
