import { useCallback, useEffect, useRef, useState } from "react";
import OBSWebSocket, {
  EventSubscription,
  type OBSEventTypes,
  type OBSRequestTypes,
  type OBSResponseTypes,
} from "obs-websocket-js";

export { EventSubscription };
export type { OBSEventTypes, OBSRequestTypes, OBSResponseTypes };

export type OBSConnectionStatus =
  | "disconnected"
  | "connecting"
  | "connected"
  | "reconnecting";

export interface UseOBSWebSocketOptions {
  /** obs-websocket server URL. Default: ws://127.0.0.1:4455 */
  url?: string;
  /** Server password (leave undefined if authentication is disabled). */
  password?: string;
  /** Connect on mount and whenever url/password change. Default: true */
  autoConnect?: boolean;
  /** Retry (with exponential backoff) after a failed attempt or dropped connection. Default: true */
  reconnect?: boolean;
  /** Initial retry delay in ms. Default: 2000 */
  reconnectDelay?: number;
  /** Upper bound for the retry delay in ms. Default: 30000 */
  maxReconnectDelay?: number;
  /**
   * Bitmask of EventSubscription values. Default is EventSubscription.All,
   * which does NOT include high-volume events such as InputVolumeMeters,
   * so add those explicitly:
   *   EventSubscription.All | EventSubscription.InputVolumeMeters
   */
  eventSubscriptions?: number;
}

export interface UseOBSWebSocketResult {
  /** The underlying client. Stable for the lifetime of the component. */
  obs: OBSWebSocket;
  status: OBSConnectionStatus;
  isConnected: boolean;
  /** Last connection error, cleared on the next successful connection. */
  error: Error | null;
  /** Connect manually, optionally overriding url/password for this attempt. */
  connect: (override?: { url?: string; password?: string }) => Promise<void>;
  /** Disconnect and stop any automatic reconnection. */
  disconnect: () => Promise<void>;
  /** Typed wrapper around obs.call(). */
  call: <K extends keyof OBSRequestTypes>(
    requestType: K,
    requestData?: OBSRequestTypes[K],
  ) => Promise<OBSResponseTypes[K]>;
  /** Pass-through to obs.callBatch(). */
  callBatch: OBSWebSocket["callBatch"];
}

const DEFAULT_URL = "ws://127.0.0.1:4455";

export function useOBSWebSocket(
  options: UseOBSWebSocketOptions = {},
): UseOBSWebSocketResult {
  const {
    url = DEFAULT_URL,
    password,
    autoConnect = true,
    reconnect = true,
    reconnectDelay = 2000,
    maxReconnectDelay = 30000,
    eventSubscriptions,
  } = options;

  // One client per component instance (lazy initializer: no ref access in render).
  const [obs] = useState(() => new OBSWebSocket());

  const [status, setStatus] = useState<OBSConnectionStatus>("disconnected");
  const [error, setError] = useState<Error | null>(null);

  // Mutable bookkeeping that must not trigger re-renders.
  const wantConnectedRef = useRef(false); // user intent
  const connectingRef = useRef(false); // an attempt is in flight
  const attemptRef = useRef(0); // invalidates stale attempts
  const retriesRef = useRef(0);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastTargetRef = useRef<{ url: string; password?: string }>({
    url,
    password,
  });

  // Latest retry settings / connect fn, synced in effects (never during render).
  const retryCfgRef = useRef({ reconnect, reconnectDelay, maxReconnectDelay });
  const connectRef = useRef<UseOBSWebSocketResult["connect"] | null>(null);

  const clearTimer = useCallback(() => {
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const scheduleReconnect = useCallback(() => {
    const cfg = retryCfgRef.current;
    if (
      !wantConnectedRef.current ||
      !cfg.reconnect ||
      timerRef.current !== null
    ) {
      setStatus("disconnected");
      return;
    }
    const delay = Math.min(
      cfg.reconnectDelay * 2 ** retriesRef.current,
      cfg.maxReconnectDelay,
    );
    retriesRef.current += 1;
    setStatus("reconnecting");
    timerRef.current = setTimeout(() => {
      timerRef.current = null;
      void connectRef.current?.(lastTargetRef.current);
    }, delay);
  }, []);

  const connect = useCallback(
    async (override?: { url?: string; password?: string }) => {
      const target = {
        url: override?.url ?? url,
        password:
          override && "password" in override ? override.password : password,
      };
      lastTargetRef.current = target;

      clearTimer();
      wantConnectedRef.current = true;
      connectingRef.current = true;
      const attempt = ++attemptRef.current;

      setStatus(retriesRef.current > 0 ? "reconnecting" : "connecting");
      setError(null);

      try {
        // Drop any existing socket first (no-op if there isn't one).
        await obs.disconnect().catch(() => {});
        if (attempt !== attemptRef.current) return;

        await obs.connect(target.url, target.password, { eventSubscriptions });
        if (attempt !== attemptRef.current) {
          // Superseded (unmount / disconnect / newer connect) while handshaking.
          if (!wantConnectedRef.current) await obs.disconnect().catch(() => {});
          return;
        }

        retriesRef.current = 0;
        connectingRef.current = false;
        setStatus("connected");
      } catch (e) {
        if (attempt !== attemptRef.current) return;
        connectingRef.current = false;
        setError(e instanceof Error ? e : new Error(String(e)));
        scheduleReconnect();
      }
    },
    [obs, url, password, eventSubscriptions, clearTimer, scheduleReconnect],
  );

  const disconnect = useCallback(async () => {
    wantConnectedRef.current = false;
    connectingRef.current = false;
    attemptRef.current++;
    retriesRef.current = 0;
    clearTimer();
    setStatus("disconnected");
    await obs.disconnect().catch(() => {});
  }, [obs, clearTimer]);

  // Sync latest values into refs (declared before the connect effects below).
  useEffect(() => {
    retryCfgRef.current = { reconnect, reconnectDelay, maxReconnectDelay };
  }, [reconnect, reconnectDelay, maxReconnectDelay]);

  useEffect(() => {
    connectRef.current = connect;
  }, [connect]);

  // Detect dropped connections after a successful connect.
  useEffect(() => {
    const onClosed = (err?: Error) => {
      // Failed/superseded attempts are handled by connect() itself.
      if (connectingRef.current || !wantConnectedRef.current) return;
      if (err) setError(err);
      scheduleReconnect();
    };
    const loose = obs as unknown as LooseEmitter;
    loose.on("ConnectionClosed", onClosed);
    return () => loose.off("ConnectionClosed", onClosed);
  }, [obs, scheduleReconnect]);

  // Always tear down on unmount, including after a manual connect().
  useEffect(() => {
    return () => {
      void disconnect();
    };
  }, [disconnect]);

  // Auto-connect + cleanup.
  useEffect(() => {
    if (!autoConnect) return;
    void connect();
    return () => {
      void disconnect();
    };
  }, [autoConnect, connect, disconnect]);

  const call = useCallback(
    <K extends keyof OBSRequestTypes>(
      requestType: K,
      requestData?: OBSRequestTypes[K],
    ) => obs.call(requestType, requestData) as Promise<OBSResponseTypes[K]>,
    [obs],
  );

  const callBatch = useCallback<OBSWebSocket["callBatch"]>(
    (...args) => obs.callBatch(...args),
    [obs],
  );

  return {
    obs,
    status,
    isConnected: status === "connected",
    error,
    connect,
    disconnect,
    call,
    callBatch,
  };
}

// ---------------------------------------------------------------------------

type LooseEmitter = {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  on(event: string, listener: (data: any) => void): void;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  off(event: string, listener: (data: any) => void): void;
};

/**
 * Subscribe to an obs-websocket event for the lifetime of the component.
 * The handler may change every render without resubscribing.
 *
 *   useOBSEvent(obs, 'CurrentProgramSceneChanged', (e) => setScene(e.sceneName));
 */
export function useOBSEvent<K extends keyof OBSEventTypes>(
  obs: OBSWebSocket,
  event: K,
  handler: (data: OBSEventTypes[K]) => void,
): void {
  const handlerRef = useRef(handler);
  useEffect(() => {
    handlerRef.current = handler;
  });

  useEffect(() => {
    const listener = (data: OBSEventTypes[K]) => handlerRef.current(data);
    const loose = obs as unknown as LooseEmitter;
    loose.on(event, listener);
    return () => loose.off(event, listener);
  }, [obs, event]);
}
