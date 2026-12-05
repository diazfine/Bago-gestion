const SHARED_CHANNEL_NAME = 'bago_shared_ecosystem_sync_v2';
const ORDER_CHANNEL_NAME = 'bago_realtime_order_v1';
const STORAGE_PREFIX = 'bago_mgmt_v2_';
const TAB_ID = `mgmt-tab-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

export function loadPersistedSlice<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(`${STORAGE_PREFIX}${key}`);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function saveAndBroadcastSlice<T>(key: string, value: T): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(`${STORAGE_PREFIX}${key}`, JSON.stringify(value));
    if (typeof BroadcastChannel !== 'undefined') {
      const ch = new BroadcastChannel(SHARED_CHANNEL_NAME);
      ch.postMessage({ key, value, senderId: TAB_ID, ts: Date.now() });
      ch.close();
    }
  } catch {
    // Ignorer les restrictions de quota navigateur
  }
}

export function publishOrderSyncToEcosystem(order: unknown, eventName: string): void {
  if (typeof window === 'undefined') return;
  const payload = {
    senderId: TAB_ID,
    order,
    event: { name: eventName, at: new Date().toISOString() },
  };
  try {
    if (typeof BroadcastChannel !== 'undefined') {
      const ch = new BroadcastChannel(ORDER_CHANNEL_NAME);
      ch.postMessage(payload);
      ch.close();
    }
    void fetch('/api/realtime/order', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }).catch(() => undefined);
  } catch {
    // Mode dégradé silencieux
  }
}

export function subscribeRealtimeManagementSync(
  onSliceUpdate: (key: string, value: unknown) => void,
  onOrderPulse?: (payload: unknown) => void
): () => void {
  if (typeof window === 'undefined') return () => {};

  let sharedCh: BroadcastChannel | null = null;
  let orderCh: BroadcastChannel | null = null;
  let ws: WebSocket | null = null;

  if (typeof BroadcastChannel !== 'undefined') {
    try {
      sharedCh = new BroadcastChannel(SHARED_CHANNEL_NAME);
      sharedCh.onmessage = (ev) => {
        if (!ev.data || ev.data.senderId === TAB_ID || !ev.data.key) return;
        onSliceUpdate(ev.data.key, ev.data.value);
      };

      orderCh = new BroadcastChannel(ORDER_CHANNEL_NAME);
      orderCh.onmessage = (ev) => {
        if (!ev.data || ev.data.senderId === TAB_ID) return;
        onOrderPulse?.(ev.data);
      };
    } catch {
      // BroadcastChannel indisponible
    }
  }

  const handleStorage = (ev: StorageEvent) => {
    if (!ev.key || !ev.key.startsWith(STORAGE_PREFIX) || !ev.newValue) return;
    try {
      onSliceUpdate(ev.key.slice(STORAGE_PREFIX.length), JSON.parse(ev.newValue));
    } catch {
      // JSON invalide ignoré
    }
  };
  window.addEventListener('storage', handleStorage);

  try {
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    ws = new WebSocket(`${protocol}//${window.location.host}/ws`);
    ws.onmessage = (event) => {
      try {
        const msg = JSON.parse(String(event.data || '{}'));
        if ((msg.type === 'init' || msg.type === 'order:sync') && msg.order) {
          onOrderPulse?.(msg);
        }
      } catch {
        // Trame ignorée
      }
    };
  } catch {
    // Mode local sans WebSocket actif
  }

  return () => {
    window.removeEventListener('storage', handleStorage);
    sharedCh?.close();
    orderCh?.close();
    ws?.close();
  };
}
