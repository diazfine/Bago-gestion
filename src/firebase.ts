import { initializeApp } from 'firebase/app';
import {
  GoogleAuthProvider,
  User,
  createUserWithEmailAndPassword,
  getAuth,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import {
  DocumentData,
  QuerySnapshot,
  collection,
  doc,
  getDoc,
  getDocFromServer,
  getFirestore,
  limit,
  onSnapshot,
  query,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';
import type { BagoClientAppConfig, BagoProAppConfig } from './types/appConfig';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export const FIREBASE_APP_CONFIG = firebaseConfig;

export {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
};
export type { User as FirebaseUser };

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid ?? null,
      email: auth.currentUser?.email ?? null,
      emailVerified: auth.currentUser?.emailVerified ?? null,
      isAnonymous: auth.currentUser?.isAnonymous ?? null,
      tenantId: auth.currentUser?.tenantId ?? null,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  const serialized = JSON.stringify(errInfo);
  console.error('Firestore Error: ', serialized);
  throw new Error(serialized);
}

async function testConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (
      error instanceof Error &&
      error.message.includes('the client is offline')
    ) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

void testConnection();

export const ALLOWED_FIELDS_BY_COLLECTION = {
  admins: ['uid', 'email', 'role', 'createdAt'] as const,
  backoffice_users: [
    'id',
    'firebaseUid',
    'fullName',
    'email',
    'phone',
    'roleCode',
    'roleTitle',
    'allowedSpaces',
    'permissions',
    'isActive',
    'mfaEnabled',
    'lastLoginAt',
    'createdAt',
    'updatedAtIso',
  ] as const,
  drivers: [
    'id',
    'firebaseUid',
    'fullName',
    'phone',
    'photoUrl',
    'companyName',
    'vehicleCode',
    'vehicleDisplayLabel',
    'vehicleModel',
    'vehiclePlate',
    'rating',
    'totalMissions',
    'completedMissions',
    'acceptanceRatePercent',
    'isOnline',
    'verificationStatus',
    'documents',
    'currentLocationName',
    'currentCoords',
    'registeredDate',
    'updatedAtIso',
    'walletBalanceXOF',
    'prepaidCreditXOF',
  ] as const,
  clients: [
    'id',
    'firebaseUid',
    'fullName',
    'phone',
    'role',
    'city',
    'totalOrdersCount',
    'totalSpentXOF',
    'status',
    'suspensionReason',
    'createdAt',
    'lastOrderDate',
    'updatedAtIso',
  ] as const,
  orders: [
    'id',
    'clientId',
    'clientName',
    'clientPhone',
    'pickupLocation',
    'deliveryLocation',
    'pickupCoords',
    'deliveryCoords',
    'zoneCity',
    'vehicleCode',
    'cargoType',
    'distanceKm',
    'status',
    'assignedDriverId',
    'assignedDriverName',
    'assignedDriverPlate',
    'liveProgressPercent',
    'pickupResponseMinutes',
    'paymentMethod',
    'paymentStatus',
    'totalPriceXOF',
    'commissionRatePercent',
    'platformCommissionXOF',
    'driverNetEarningsXOF',
    'cancellationReason',
    'createdAt',
    'createdAtIso',
    'updatedAtIso',
  ] as const,
  system_config: ['configKey', 'payload', 'updatedAtIso'] as const,
  cashout_requests: [
    'id',
    'driverId',
    'driverName',
    'driverPlate',
    'amountXOF',
    'method',
    'destinationPhone',
    'isPrimaryPhone',
    'status',
    'requestedAt',
    'completedAt',
    'payoutReference',
  ] as const,
  wallets_transactions: [
    'id',
    'driverId',
    'driverName',
    'type',
    'amountXOF',
    'balanceBeforeXOF',
    'balanceAfterXOF',
    'orderId',
    'channel',
    'timestamp',
    'referenceNumber',
  ] as const,
  invoices: [
    'id',
    'invoiceNumber',
    'orderId',
    'clientName',
    'driverName',
    'zoneCity',
    'grossAmountXOF',
    'commissionRatePercent',
    'bagoCommissionXOF',
    'driverNetEarningsXOF',
    'paymentMethod',
    'status',
    'issuedAt',
  ] as const,
  strategic_directives: [
    'id',
    'title',
    'horizon',
    'targetZone',
    'kpiTarget',
    'progressPercent',
    'status',
    'ownerName',
    'createdAt',
  ] as const,
  warehouses: [
    'id',
    'title',
    'city',
    'locationLabel',
    'surfaceM2',
    'occupancyPercent',
    'status',
    'coords',
    'ownerName',
    'ownerPhone',
  ] as const,
  incidents: [
    'id',
    'orderId',
    'severity',
    'category',
    'reporterRole',
    'reporterName',
    'reporterPhone',
    'locationLabel',
    'description',
    'status',
    'resolutionNote',
    'createdAt',
  ] as const,
  audit_logs: [
    'id',
    'timestamp',
    'isoTimestamp',
    'domain',
    'severity',
    'actorName',
    'actorRole',
    'actionType',
    'summary',
    'details',
    'targetId',
  ] as const,
} as const;

export type ManagedCollectionName = keyof typeof ALLOWED_FIELDS_BY_COLLECTION;

function stripUndefinedDeep<T>(value: T): T {
  if (Array.isArray(value)) {
    return value
      .filter((item) => item !== undefined)
      .map((item) => stripUndefinedDeep(item)) as unknown as T;
  }
  if (value !== null && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v !== undefined) {
        out[k] = stripUndefinedDeep(v);
      }
    }
    return out as T;
  }
  return value;
}

export function sanitizeDocumentPayload<K extends ManagedCollectionName>(
  collectionName: K,
  rawData: Record<string, unknown>
): Record<string, unknown> {
  const allowed = ALLOWED_FIELDS_BY_COLLECTION[collectionName] as readonly string[];
  const sanitized: Record<string, unknown> = {};
  for (const field of allowed) {
    if (rawData[field] !== undefined) {
      sanitized[field] = stripUndefinedDeep(rawData[field]);
    }
  }
  return sanitized;
}

export async function checkIsFirestoreAdmin(user: User | null): Promise<boolean> {
  if (!user || !user.emailVerified) return false;
  if (user.email?.toLowerCase() === 'diazfine@gmail.com') return true;
  const path = `admins/${user.uid}`;
  try {
    const snap = await getDoc(doc(db, 'admins', user.uid));
    return snap.exists();
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function upsertFirestoreDoc<K extends ManagedCollectionName>(
  collectionName: K,
  docId: string,
  rawData: Record<string, unknown>,
  operationType: OperationType = OperationType.WRITE
): Promise<void> {
  const path = `${collectionName}/${docId}`;
  const cleanPayload = sanitizeDocumentPayload(collectionName, rawData);
  try {
    await setDoc(doc(db, collectionName, docId), cleanPayload, { merge: true });
  } catch (error) {
    handleFirestoreError(error, operationType, path);
  }
}

export async function patchFirestoreDoc<K extends ManagedCollectionName>(
  collectionName: K,
  docId: string,
  partialData: Record<string, unknown>
): Promise<void> {
  const path = `${collectionName}/${docId}`;
  const cleanPayload = sanitizeDocumentPayload(collectionName, partialData);
  try {
    await updateDoc(doc(db, collectionName, docId), cleanPayload as DocumentData);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export function subscribeCollectionLimited<T>(
  collectionName: ManagedCollectionName,
  maxDocs: number,
  onData: (items: T[]) => void,
  onErrorCallback?: (error: unknown) => void
): () => void {
  const q = query(collection(db, collectionName), limit(maxDocs));
  return onSnapshot(
    q,
    (snapshot: QuerySnapshot<DocumentData>) => {
      const items = snapshot.docs.map((d) => d.data() as T);
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, collectionName);
      } catch (wrappedError) {
        if (onErrorCallback) {
          onErrorCallback(wrappedError);
        }
      }
    }
  );
}

export async function writeBoundedCollectionSeed<K extends ManagedCollectionName>(
  collectionName: K,
  entries: Array<{ id: string; data: Record<string, unknown> }>,
  maxCount = 10
): Promise<number> {
  const slice = entries.slice(0, maxCount);
  if (slice.length === 0) return 0;
  const batch = writeBatch(db);
  for (const item of slice) {
    const cleanPayload = sanitizeDocumentPayload(collectionName, item.data);
    batch.set(doc(db, collectionName, item.id), cleanPayload, { merge: true });
  }
  try {
    await batch.commit();
    return slice.length;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, collectionName);
  }
}

export type RemoteAppConfigId = 'client' | 'bagoPro';
export type RemoteAppConfigPayload<T extends RemoteAppConfigId> = T extends 'client'
  ? BagoClientAppConfig
  : BagoProAppConfig;

export function subscribeAppConfigDoc<T extends RemoteAppConfigId>(
  appId: T,
  onData: (config: RemoteAppConfigPayload<T> | null, exists: boolean) => void,
  onErrorCallback?: (error: unknown) => void
): () => void {
  const path = `appConfig/${appId}`;
  const ref = doc(db, 'appConfig', appId);
  return onSnapshot(
    ref,
    (snapshot) => {
      if (!snapshot.exists()) {
        onData(null, false);
        return;
      }
      onData(snapshot.data() as RemoteAppConfigPayload<T>, true);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, path);
      } catch (wrapped) {
        if (onErrorCallback) {
          onErrorCallback(wrapped);
        }
      }
    }
  );
}

export async function saveAppConfigDoc<T extends RemoteAppConfigId>(
  appId: T,
  config: RemoteAppConfigPayload<T>
): Promise<void> {
  const path = `appConfig/${appId}`;
  const cleanPayload = stripUndefinedDeep({
    ...config,
    appId,
    updatedAtIso: new Date().toISOString(),
  });
  try {
    await setDoc(doc(db, 'appConfig', appId), cleanPayload, { merge: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

