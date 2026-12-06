import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import {
  BagoClientAppConfig,
  BagoProAppConfig,
  DEFAULT_BAGO_CLIENT_CONFIG,
  DEFAULT_BAGO_PRO_CONFIG,
} from '../types/appConfig';
import { saveAppConfigDoc, subscribeAppConfigDoc } from '../firebase';
import { useFirebaseAuth } from './ManagementEcosystemContext';

const CLIENT_STORAGE_KEY = 'bago_remote_app_config_client_v1';
const PRO_STORAGE_KEY = 'bago_remote_app_config_pro_v1';

function mergeClientConfig(
  incoming?: Partial<BagoClientAppConfig> | null
): BagoClientAppConfig {
  const base = DEFAULT_BAGO_CLIENT_CONFIG;
  if (!incoming) return base;
  return {
    ...base,
    ...incoming,
    appId: 'client',
    authOnboarding: { ...base.authOnboarding, ...(incoming.authOnboarding || {}) },
    homeScreen: { ...base.homeScreen, ...(incoming.homeScreen || {}) },
    savedLocationsAndDeepLink: {
      ...base.savedLocationsAndDeepLink,
      ...(incoming.savedLocationsAndDeepLink || {}),
    },
    transportOrder: { ...base.transportOrder, ...(incoming.transportOrder || {}) },
    rideTrackingAndHistory: {
      ...base.rideTrackingAndHistory,
      ...(incoming.rideTrackingAndHistory || {}),
    },
    warehousesListings: {
      ...base.warehousesListings,
      ...(incoming.warehousesListings || {}),
    },
    navigationAndGlobals: {
      ...base.navigationAndGlobals,
      ...(incoming.navigationAndGlobals || {}),
    },
  };
}

function mergeProConfig(
  incoming?: Partial<BagoProAppConfig> | null
): BagoProAppConfig {
  const base = DEFAULT_BAGO_PRO_CONFIG;
  if (!incoming) return base;
  return {
    ...base,
    ...incoming,
    appId: 'bagoPro',
    driverAuth: { ...base.driverAuth, ...(incoming.driverAuth || {}) },
    registrationAndDocs: {
      ...base.registrationAndDocs,
      ...(incoming.registrationAndDocs || {}),
      activeZones: {
        ...base.registrationAndDocs.activeZones,
        ...(incoming.registrationAndDocs?.activeZones || {}),
      },
    },
    statusDispatchAndRadius: {
      ...base.statusDispatchAndRadius,
      ...(incoming.statusDispatchAndRadius || {}),
    },
    missionAndNegotiation: {
      ...base.missionAndNegotiation,
      ...(incoming.missionAndNegotiation || {}),
    },
    mapsAndNavigation: {
      ...base.mapsAndNavigation,
      ...(incoming.mapsAndNavigation || {}),
    },
    walletCommissionAndCashout: {
      ...base.walletCommissionAndCashout,
      ...(incoming.walletCommissionAndCashout || {}),
    },
    interfaceAndNav: {
      ...base.interfaceAndNav,
      ...(incoming.interfaceAndNav || {}),
    },
  };
}

function loadLocalClientConfig(): BagoClientAppConfig {
  try {
    const raw = window.localStorage.getItem(CLIENT_STORAGE_KEY);
    if (!raw) return DEFAULT_BAGO_CLIENT_CONFIG;
    return mergeClientConfig(JSON.parse(raw) as Partial<BagoClientAppConfig>);
  } catch {
    return DEFAULT_BAGO_CLIENT_CONFIG;
  }
}

function loadLocalProConfig(): BagoProAppConfig {
  try {
    const raw = window.localStorage.getItem(PRO_STORAGE_KEY);
    if (!raw) return DEFAULT_BAGO_PRO_CONFIG;
    return mergeProConfig(JSON.parse(raw) as Partial<BagoProAppConfig>);
  } catch {
    return DEFAULT_BAGO_PRO_CONFIG;
  }
}

export interface SaveActionResult {
  ok: boolean;
  persistedToFirestore: boolean;
  error?: string;
}

interface RemoteAppControlContextValue {
  clientConfig: BagoClientAppConfig;
  proConfig: BagoProAppConfig;
  clientDocExistsInFirestore: boolean | null;
  proDocExistsInFirestore: boolean | null;
  loadingFromFirestore: boolean;
  isSavingClient: boolean;
  isSavingPro: boolean;
  syncError: string | null;
  lastSavedMessage: string | null;
  updateClientField: <S extends keyof Omit<BagoClientAppConfig, 'appId' | 'updatedAtIso' | 'updatedBy'>>(
    section: S,
    patch: Partial<BagoClientAppConfig[S]>,
    immediateFirestore?: boolean
  ) => Promise<SaveActionResult>;
  updateProField: <S extends keyof Omit<BagoProAppConfig, 'appId' | 'updatedAtIso' | 'updatedBy'>>(
    section: S,
    patch: Partial<BagoProAppConfig[S]>,
    immediateFirestore?: boolean
  ) => Promise<SaveActionResult>;
  saveClientConfigNow: (sectionLabel?: string) => Promise<SaveActionResult>;
  saveProConfigNow: (sectionLabel?: string) => Promise<SaveActionResult>;
  resetClientConfigDefaults: () => Promise<SaveActionResult>;
  resetProConfigDefaults: () => Promise<SaveActionResult>;
  clearSyncFeedback: () => void;
}

const RemoteAppControlContext = createContext<RemoteAppControlContextValue | null>(null);

export const RemoteAppControlProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const { firebaseUser, isAdminVerified } = useFirebaseAuth();

  const [clientConfig, setClientConfig] = useState<BagoClientAppConfig>(() =>
    loadLocalClientConfig()
  );
  const [proConfig, setProConfig] = useState<BagoProAppConfig>(() => loadLocalProConfig());
  const [clientDocExistsInFirestore, setClientDocExistsInFirestore] = useState<boolean | null>(
    null
  );
  const [proDocExistsInFirestore, setProDocExistsInFirestore] = useState<boolean | null>(null);
  const [loadingFromFirestore, setLoadingFromFirestore] = useState(true);
  const [isSavingClient, setIsSavingClient] = useState(false);
  const [isSavingPro, setIsSavingPro] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [lastSavedMessage, setLastSavedMessage] = useState<string | null>(null);

  const clientRef = useRef(clientConfig);
  const proRef = useRef(proConfig);
  clientRef.current = clientConfig;
  proRef.current = proConfig;

  const canWriteFirestore = Boolean(firebaseUser && isAdminVerified);

  // Lecture temps réel dès l'ouverture depuis /appConfig/client et /appConfig/bagoPro
  useEffect(() => {
    let clientLoaded = false;
    let proLoaded = false;
    const markReady = () => {
      if (clientLoaded && proLoaded) {
        setLoadingFromFirestore(false);
      }
    };

    const unsubClient = subscribeAppConfigDoc(
      'client',
      (data, exists) => {
        clientLoaded = true;
        setClientDocExistsInFirestore(exists);
        if (exists && data) {
          const merged = mergeClientConfig(data);
          setClientConfig(merged);
          clientRef.current = merged;
          try {
            window.localStorage.setItem(CLIENT_STORAGE_KEY, JSON.stringify(merged));
          } catch {
            // Ignorer quota localStorage
          }
        }
        markReady();
      },
      (err) => {
        clientLoaded = true;
        setSyncError(err instanceof Error ? err.message : String(err));
        markReady();
      }
    );

    const unsubPro = subscribeAppConfigDoc(
      'bagoPro',
      (data, exists) => {
        proLoaded = true;
        setProDocExistsInFirestore(exists);
        if (exists && data) {
          const merged = mergeProConfig(data);
          setProConfig(merged);
          proRef.current = merged;
          try {
            window.localStorage.setItem(PRO_STORAGE_KEY, JSON.stringify(merged));
          } catch {
            // Ignorer quota localStorage
          }
        }
        markReady();
      },
      (err) => {
        proLoaded = true;
        setSyncError(err instanceof Error ? err.message : String(err));
        markReady();
      }
    );

    return () => {
      unsubClient();
      unsubPro();
    };
  }, []);

  const persistClient = async (
    next: BagoClientAppConfig,
    feedbackLabel?: string
  ): Promise<SaveActionResult> => {
    try {
      window.localStorage.setItem(CLIENT_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore
    }

    if (!canWriteFirestore) {
      setLastSavedMessage(
        feedbackLabel
          ? `${feedbackLabel} modifié localement — connectez Firebase pour publier vers /appConfig/client.`
          : 'Modifié localement — connectez Firebase pour synchroniser /appConfig/client.'
      );
      return { ok: true, persistedToFirestore: false };
    }

    setIsSavingClient(true);
    setSyncError(null);
    try {
      await saveAppConfigDoc('client', {
        ...next,
        updatedBy: firebaseUser?.email || 'Super-Administrateur BAGO',
        updatedAtIso: new Date().toISOString(),
      });
      setClientDocExistsInFirestore(true);
      setLastSavedMessage(
        feedbackLabel
          ? `${feedbackLabel} enregistré sur /appConfig/client`
          : 'Configuration /appConfig/client synchronisée avec Firestore'
      );
      return { ok: true, persistedToFirestore: true };
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      setSyncError(msg);
      return { ok: false, persistedToFirestore: false, error: msg };
    } finally {
      setIsSavingClient(false);
    }
  };

  const persistPro = async (
    next: BagoProAppConfig,
    feedbackLabel?: string
  ): Promise<SaveActionResult> => {
    try {
      window.localStorage.setItem(PRO_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore
    }

    if (!canWriteFirestore) {
      setLastSavedMessage(
        feedbackLabel
          ? `${feedbackLabel} modifié localement — connectez Firebase pour publier vers /appConfig/bagoPro.`
          : 'Modifié localement — connectez Firebase pour synchroniser /appConfig/bagoPro.'
      );
      return { ok: true, persistedToFirestore: false };
    }

    setIsSavingPro(true);
    setSyncError(null);
    try {
      await saveAppConfigDoc('bagoPro', {
        ...next,
        updatedBy: firebaseUser?.email || 'Super-Administrateur BAGO',
        updatedAtIso: new Date().toISOString(),
      });
      setProDocExistsInFirestore(true);
      setLastSavedMessage(
        feedbackLabel
          ? `${feedbackLabel} enregistré sur /appConfig/bagoPro`
          : 'Configuration /appConfig/bagoPro synchronisée avec Firestore'
      );
      return { ok: true, persistedToFirestore: true };
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      setSyncError(msg);
      return { ok: false, persistedToFirestore: false, error: msg };
    } finally {
      setIsSavingPro(false);
    }
  };

  const updateClientField: RemoteAppControlContextValue['updateClientField'] = async (
    section,
    patch,
    immediateFirestore = true
  ) => {
    const prev = clientRef.current;
    const next: BagoClientAppConfig = {
      ...prev,
      updatedAtIso: new Date().toISOString(),
      updatedBy: firebaseUser?.email || prev.updatedBy || 'Super-Administrateur BAGO',
      [section]: {
        ...prev[section],
        ...patch,
      },
    };
    clientRef.current = next;
    setClientConfig(next);
    if (!immediateFirestore) {
      try {
        window.localStorage.setItem(CLIENT_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore
      }
      return { ok: true, persistedToFirestore: false };
    }
    return persistClient(next);
  };

  const updateProField: RemoteAppControlContextValue['updateProField'] = async (
    section,
    patch,
    immediateFirestore = true
  ) => {
    const prev = proRef.current;
    const next: BagoProAppConfig = {
      ...prev,
      updatedAtIso: new Date().toISOString(),
      updatedBy: firebaseUser?.email || prev.updatedBy || 'Super-Administrateur BAGO',
      [section]: {
        ...prev[section],
        ...patch,
      },
    };
    proRef.current = next;
    setProConfig(next);
    if (!immediateFirestore) {
      try {
        window.localStorage.setItem(PRO_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore
      }
      return { ok: true, persistedToFirestore: false };
    }
    return persistPro(next);
  };

  const saveClientConfigNow = async (sectionLabel?: string) => {
    return persistClient(clientRef.current, sectionLabel);
  };

  const saveProConfigNow = async (sectionLabel?: string) => {
    return persistPro(proRef.current, sectionLabel);
  };

  const resetClientConfigDefaults = async () => {
    const fresh: BagoClientAppConfig = {
      ...DEFAULT_BAGO_CLIENT_CONFIG,
      updatedAtIso: new Date().toISOString(),
      updatedBy: firebaseUser?.email || 'Super-Administrateur BAGO',
    };
    clientRef.current = fresh;
    setClientConfig(fresh);
    return persistClient(fresh, 'Valeurs par défaut Bago Client');
  };

  const resetProConfigDefaults = async () => {
    const fresh: BagoProAppConfig = {
      ...DEFAULT_BAGO_PRO_CONFIG,
      updatedAtIso: new Date().toISOString(),
      updatedBy: firebaseUser?.email || 'Super-Administrateur BAGO',
    };
    proRef.current = fresh;
    setProConfig(fresh);
    return persistPro(fresh, 'Valeurs par défaut Bago Pro');
  };

  return (
    <RemoteAppControlContext.Provider
      value={{
        clientConfig,
        proConfig,
        clientDocExistsInFirestore,
        proDocExistsInFirestore,
        loadingFromFirestore,
        isSavingClient,
        isSavingPro,
        syncError,
        lastSavedMessage,
        updateClientField,
        updateProField,
        saveClientConfigNow,
        saveProConfigNow,
        resetClientConfigDefaults,
        resetProConfigDefaults,
        clearSyncFeedback: () => {
          setSyncError(null);
          setLastSavedMessage(null);
        },
      }}
    >
      {children}
    </RemoteAppControlContext.Provider>
  );
};

export function useRemoteAppControl(): RemoteAppControlContextValue {
  const ctx = useContext(RemoteAppControlContext);
  if (!ctx) throw new Error('useRemoteAppControl hors RemoteAppControlProvider');
  return ctx;
}
