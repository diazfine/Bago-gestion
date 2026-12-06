// ============================================================================
// TYPES PARTAGÉS DE L'ÉCOSYSTÈME BAGO (COMPATIBLES BAGO CLIENT & BAGO PRO)
// Structurés pour une connexion commune directe à Firebase Firestore & Auth
// ============================================================================

export type VehicleCode =
  | 'moto'
  | 'tricycle'
  | 'pickup' // Affiché obligatoirement comme "Petit Fourgon"
  | 'camionnette'
  | 'camion_plateau'
  | 'grand_camion';

export interface VehicleCategorySpec {
  code: VehicleCode;
  displayName: string;
  legacyLabel: string;
  maxWeightKg: number;
  maxVolumeM3: number;
  baseFeeXOF: number;
  ratePerKmXOF: number;
  description: string;
  requiresDualCniPhotos: boolean;
}

export type OrderStatus =
  | 'searching_driver'
  | 'driver_assigned'
  | 'en_route_pickup'
  | 'loading'
  | 'in_transit'
  | 'unloading'
  | 'driver_completed'
  | 'delivered'
  | 'cancelled';

export type RouteSpace =
  | 'administrateur'
  | 'administration'
  | 'direction'
  | 'finances'
  | 'controle-apps';

// ============================================================================
// 1. SUPER-ADMINISTRATEUR & SYSTÈME (/administrateur)
// ============================================================================

export type BackofficeRoleCode =
  | 'super_admin'
  | 'admin_logistique'
  | 'direction_generale'
  | 'responsable_finances';

export interface BackofficePermissions {
  canManageSystemConfig: boolean;
  canManageBackofficeUsers: boolean;
  canManageLogisticsOps: boolean;
  canValidateDriverDocs: boolean;
  canViewStrategicKpis: boolean;
  canManageFinanceAndCashouts: boolean;
  canExportSecurityAudit: boolean;
}

export interface BackofficeUserAccount {
  id: string;
  firebaseUid: string;
  fullName: string;
  email: string;
  phone: string;
  roleCode: BackofficeRoleCode;
  roleTitle: string;
  allowedSpaces: RouteSpace[];
  permissions: BackofficePermissions;
  isActive: boolean;
  mfaEnabled: boolean;
  lastLoginAt: string;
  createdAt: string;
}

export interface FirestoreCollectionMapping {
  collection: string;
  sharedWith: ('Bago Client' | 'Bago Pro' | 'Portail Unifié')[];
  primaryKey: string;
  syncStrategy: 'realtime_listener' | 'on_demand_query' | 'append_only';
  description: string;
}

export interface SystemConfigState {
  general: {
    platformName: string;
    environment: 'production' | 'preproduction';
    ecosystemSchemaVersion: string;
    defaultCurrency: 'XOF';
    maintenanceMode: boolean;
    maintenanceMessage: string;
    sessionTimeoutMinutes: number;
    enforceBackofficeMfa: boolean;
  };
  firebase: {
    connectionStatus: 'prepared_local' | 'ready_for_credentials' | 'connected';
    projectId: string;
    authDomain: string;
    firestoreRegion: string;
    clientAppIdentifier: string;
    proAppIdentifier: string;
    adminAppIdentifier: string;
    enableOfflinePersistence: boolean;
    syncUserClaimsOnRoleChange: boolean;
  };
  googleMaps: {
    enabled: boolean;
    apiKeyProvisioned: boolean;
    defaultCountryCode: string;
    distanceMatrixMode: 'driving' | 'driving_traffic';
    liveGpsIntervalSeconds: number;
    geocodingCacheTtlHours: number;
  };
  mobilePayments: {
    waveEnabled: boolean;
    waveMerchantId: string;
    waveWebhookVerified: boolean;
    orangeMoneyEnabled: boolean;
    orangeMoneyMerchantCode: string;
    orangeMoneySettlementMode: 'instant_api' | 'batch_daily';
    cashOnDeliveryEnabled: boolean;
  };
}

export interface SecurityAuditLog {
  id: string;
  timestamp: string;
  isoTimestamp: string;
  domain: RouteSpace;
  severity: 'info' | 'warning' | 'critical';
  actorName: string;
  actorRole: string;
  actionType:
    | 'system_config_updated'
    | 'integration_toggled'
    | 'backoffice_user_created'
    | 'backoffice_role_updated'
    | 'driver_doc_validation'
    | 'order_reassigned'
    | 'order_cancelled'
    | 'emergency_resolved'
    | 'client_status_changed'
    | 'strategic_directive_logged'
    | 'commission_rate_updated'
    | 'cashout_validated'
    | 'invoice_generated';
  summary: string;
  details: string;
  targetId?: string;
}

// ============================================================================
// 2. ADMINISTRATION OPÉRATIONNELLE & LOGISTIQUE (/administration)
// ============================================================================

export type DocumentCheckStatus = 'pending' | 'approved' | 'rejected';

export interface CniDocumentRecord {
  number: string;
  expiryDate: string;
  rectoPhotoUrl: string;
  versoPhotoUrl: string;
  rectoStatus: DocumentCheckStatus;
  versoStatus: DocumentCheckStatus;
  status: DocumentCheckStatus;
  rejectionReason?: string;
}

export interface DriverDocumentRecord {
  number: string;
  expiryDate: string;
  photoUrl: string;
  status: DocumentCheckStatus;
  rejectionReason?: string;
}

export interface DriverVerificationDocs {
  cni: CniDocumentRecord;
  permis: DriverDocumentRecord;
  carteGrise: DriverDocumentRecord;
}

export interface ManagedDriver {
  id: string;
  firebaseUid: string;
  fullName: string;
  phone: string;
  photoUrl: string;
  companyName?: string;
  vehicleCode: VehicleCode;
  vehicleDisplayLabel: string;
  vehicleModel: string;
  vehiclePlate: string;
  rating: number;
  totalMissions: number;
  completedMissions: number;
  acceptanceRatePercent: number;
  isOnline: boolean;
  verificationStatus: 'pending' | 'approved' | 'rejected';
  documents: DriverVerificationDocs;
  currentLocationName: string;
  currentCoords: [number, number];
  registeredDate: string;
  updatedAtIso: string;
  walletBalanceXOF: number;
  prepaidCreditXOF: number;
}

export interface ManagedClient {
  id: string;
  firebaseUid: string;
  fullName: string;
  phone: string;
  role: 'sender' | 'recipient' | 'both';
  city: string;
  totalOrdersCount: number;
  totalSpentXOF: number;
  status: 'active' | 'suspended';
  suspensionReason?: string;
  createdAt: string;
  lastOrderDate?: string;
  updatedAtIso: string;
}

export interface LogisticsOrder {
  id: string;
  clientId: string;
  clientName: string;
  clientPhone: string;
  pickupLocation: string;
  deliveryLocation: string;
  pickupCoords: [number, number];
  deliveryCoords: [number, number];
  zoneCity: string;
  vehicleCode: VehicleCode;
  cargoType: string;
  distanceKm: number;
  status: OrderStatus;
  assignedDriverId: string | null;
  assignedDriverName: string | null;
  assignedDriverPlate: string | null;
  liveProgressPercent: number;
  pickupResponseMinutes: number;
  paymentMethod: 'wave' | 'orange_money' | 'cash' | 'card';
  paymentStatus: 'pending' | 'paid';
  totalPriceXOF: number;
  commissionRatePercent: number;
  platformCommissionXOF: number;
  driverNetEarningsXOF: number;
  cancellationReason?: string;
  createdAt: string;
  createdAtIso: string;
  updatedAtIso: string;
}

export interface WarehouseDepot {
  id: string;
  title: string;
  city: string;
  locationLabel: string;
  surfaceM2: number;
  occupancyPercent: number;
  status: 'operational' | 'maintenance' | 'full';
  coords: [number, number];
  ownerName: string;
  ownerPhone: string;
}

export interface EmergencyIncident {
  id: string;
  orderId: string;
  severity: 'critical' | 'high' | 'medium';
  category: 'accident_panne' | 'retard_critique' | 'litige_colis' | 'securite';
  reporterRole: 'Chauffeur' | 'Client';
  reporterName: string;
  reporterPhone: string;
  locationLabel: string;
  description: string;
  status: 'open' | 'in_progress' | 'resolved';
  resolutionNote?: string;
  createdAt: string;
}

// ============================================================================
// 3. DIRECTION & PILOTAGE STRATÉGIQUE (/direction)
// ============================================================================

export interface ZoneVolumeMetric {
  zone: string;
  totalOrders: number;
  deliveredOrders: number;
  cancelledOrders: number;
  acceptanceRatePercent: number;
  deliveryRatePercent: number;
  avgPickupMinutes: number;
  grossRevenueXOF: number;
}

export interface GrowthSeriesPoint {
  period: string;
  newDrivers: number;
  newClients: number;
  totalRides: number;
  completedRides: number;
  grossRevenueXOF: number;
}

export interface StrategicDirective {
  id: string;
  title: string;
  horizon: 'Court terme (30j)' | 'Trimestriel (T2)' | 'Annuel 2026';
  targetZone: string;
  kpiTarget: string;
  progressPercent: number;
  status: 'on_track' | 'at_risk' | 'achieved';
  ownerName: string;
  createdAt: string;
}

// ============================================================================
// 4. FINANCES & COMPTABILITÉ (/finances)
// ============================================================================

export interface PricingRuleConfig {
  commissionRatePercent: number;
  porterFeeXOF: number;
  longDistanceTollXOF: number;
  minimumCommissionReserveXOF: number;
}

export interface FinancialTransaction {
  id: string;
  driverId: string;
  driverName: string;
  type: 'deposit' | 'commission_deduction' | 'cashout_payout' | 'course_settlement';
  amountXOF: number;
  balanceBeforeXOF: number;
  balanceAfterXOF: number;
  orderId?: string;
  channel: 'wave' | 'orange_money' | 'cash_agency' | 'bank_transfer' | 'auto_deduction';
  timestamp: string;
  referenceNumber: string;
}

export interface DriverCashoutRequest {
  id: string;
  driverId: string;
  driverName: string;
  driverPlate: string;
  amountXOF: number;
  method: 'wave' | 'orange_money';
  destinationPhone: string;
  isPrimaryPhone: boolean;
  status: 'pending' | 'completed' | 'rejected';
  requestedAt: string;
  completedAt?: string;
  payoutReference?: string;
}

export interface BillingInvoiceRecord {
  id: string;
  invoiceNumber: string;
  orderId: string;
  clientName: string;
  driverName: string;
  zoneCity: string;
  grossAmountXOF: number;
  commissionRatePercent: number;
  bagoCommissionXOF: number;
  driverNetEarningsXOF: number;
  paymentMethod: string;
  status: 'issued' | 'settled';
  issuedAt: string;
}
