import { useCallback, useEffect, useRef, useState } from "react";
import { useLocalStorage } from "@mantine/hooks";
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

/** Where to connect. Persisted in localStorage, password included. */
export interface OBSCredentials {
  /** obs-websocket server URL, e.g. ws://127.0.0.1:4455 */
  url: string;
  /** Server password; "" when authentication is disabled in OBS. */
  password: string;
}

export interface UseOBSWebSocketOptions {
  /** Connect on mount when credentials are stored. Default: true */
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
  /** localStorage key the credentials are kept under. Default: "obs-credentials" */
  storageKey?: string;
}

export interface UseOBSWebSocketResult {
  /** The underlying client. Stable for the lifetime of the component. */
  obs: OBSWebSocket;
  status: OBSConnectionStatus;
  isConnected: boolean;
  /** Last connection error, cleared on the next attempt or on disconnect. */
  error: Error | null;
  /** Credentials restored from localStorage; null when nothing is stored yet. */
  credentials: OBSCredentials | null;
  /**
   * Connect with the given credentials and store them for the next page load.
   * Called without arguments it retries the current target.
   */
  connect: (credentials?: OBSCredentials) => Promise<void>;
  /** Disconnect and stop any automatic reconnection. */
  disconnect: () => Promise<void>;
  /** Disconnect and forget the credentials stored for the next load. */
  forgetCredentials: () => Promise<void>;
  /** Typed wrapper around obs.call(). */
  call: <K extends keyof OBSRequestTypes>(
    requestType: K,
    requestData?: OBSRequestTypes[K],
  ) => Promise<OBSResponseTypes[K]>;
  /** Pass-through to obs.callBatch(). */
  callBatch: OBSWebSocket["callBatch"];
}

export const DEFAULT_OBS_URL = "ws://127.0.0.1:4455";

const DEFAULT_STORAGE_KEY = "obs-credentials";

/** Connection lifecycle only — credentials are never logged. */
const LOG_PREFIX = "[obs]";

/** Last-resort retry interval when the normal retry chain stalls. */
const WATCHDOG_INTERVAL_MS = 15_000;

function log(...args: unknown[]) {
  console.log(LOG_PREFIX, ...args);
}

function normalizeCredentials({
  url,
  password,
}: OBSCredentials): OBSCredentials {
  return { url: url.trim(), password };
}

export function useOBSWebSocket(
  options: UseOBSWebSocketOptions = {},
): UseOBSWebSocketResult {
  const {
    autoConnect = true,
    reconnect = true,
    reconnectDelay = 2000,
    maxReconnectDelay = 30000,
    eventSubscriptions,
    storageKey = DEFAULT_STORAGE_KEY,
  } = options;

  // One client per component instance (lazy initializer: no ref access in render).
  const [obs] = useState(() => new OBSWebSocket());

  // Credentials live in localStorage so a reload reconnects on its own.
  const [credentials, setCredentials, removeCredentials] =
    useLocalStorage<OBSCredentials | null>({
      key: storageKey,
      defaultValue: null,
      getInitialValueInEffect: false,
    });

  // Target of the current (or last) attempt; the retry timer and the
  // auto-connect effect below reuse it. Seeded with what a reload restored.
  const lastTargetRef = useRef<OBSCredentials | null>(credentials);

  const [status, setStatus] = useState<OBSConnectionStatus>(() =>
    autoConnect && credentials !== null ? "connecting" : "disconnected",
  );
  const [error, setError] = useState<Error | null>(null);

  // Mutable bookkeeping that must not trigger re-renders.
  const wantConnectedRef = useRef(false); // user intent
  const connectingRef = useRef(false); // an attempt is in flight
  const attemptRef = useRef(0); // invalidates stale attempts
  const retriesRef = useRef(0);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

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
    if (!wantConnectedRef.current || !cfg.reconnect) {
      log("not reconnecting");
      setStatus("disconnected");
      return;
    }
    // An attempt is already queued; leaving the status alone keeps the UI from
    // reporting "disconnected" while a retry is on its way.
    if (timerRef.current !== null) return;

    const delay = Math.min(
      cfg.reconnectDelay * 2 ** retriesRef.current,
      cfg.maxReconnectDelay,
    );
    retriesRef.current += 1;
    setStatus("reconnecting");
    log(`retry ${retriesRef.current} in ${delay} ms`);
    timerRef.current = setTimeout(() => {
      timerRef.current = null;
      // No argument: retries reuse the last target without re-persisting it.
      void connectRef.current?.();
    }, delay);
  }, []);

  const connect = useCallback(
    async (next?: OBSCredentials) => {
      const candidate = next ?? lastTargetRef.current;
      if (candidate === null) return;

      const target = normalizeCredentials(candidate);
      lastTargetRef.current = target;
      // Only an explicit target is new: remember it for the next page load.
      if (next) {
        setCredentials(target);
        log(`credentials for ${target.url} saved`);
      }

      clearTimer();
      wantConnectedRef.current = true;
      connectingRef.current = true;
      const attempt = ++attemptRef.current;

      setStatus(retriesRef.current > 0 ? "reconnecting" : "connecting");
      setError(null);
      log(`connecting to ${target.url}`);

      try {
        // Drop any existing socket first (no-op if there isn't one).
        await obs.disconnect().catch(() => {});
        if (attempt !== attemptRef.current) return;

        await obs.connect(target.url, target.password || undefined, {
          eventSubscriptions,
        });
        if (attempt !== attemptRef.current) {
          // Superseded (unmount / disconnect / newer connect) while handshaking.
          if (!wantConnectedRef.current) await obs.disconnect().catch(() => {});
          return;
        }

        retriesRef.current = 0;
        connectingRef.current = false;
        setStatus("connected");
        log(`connected to ${target.url}`);
      } catch (e) {
        if (attempt !== attemptRef.current) return;
        connectingRef.current = false;
        const failure = e instanceof Error ? e : new Error(String(e));
        log("connection attempt failed:", failure.message);
        setError(failure);
        scheduleReconnect();
      }
    },
    [obs, eventSubscriptions, setCredentials, clearTimer, scheduleReconnect],
  );

  const disconnect = useCallback(async () => {
    log("disconnecting");
    wantConnectedRef.current = false;
    connectingRef.current = false;
    attemptRef.current++;
    retriesRef.current = 0;
    clearTimer();
    setStatus("disconnected");
    setError(null);
    await obs.disconnect().catch(() => {});
  }, [obs, clearTimer]);

  /** Forget the stored credentials and drop the connection. */
  const forgetCredentials = useCallback(async () => {
    removeCredentials();
    lastTargetRef.current = null;
    log("stored credentials cleared");
    await disconnect();
  }, [removeCredentials, disconnect]);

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
      log("connection closed", err?.message ?? "(no reason reported)");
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

  // Connect once with whatever a reload restored from localStorage.
  useEffect(() => {
    if (!autoConnect) return;
    if (lastTargetRef.current === null) {
      log("no stored credentials");
      return;
    }
    log("using stored credentials");
    void connect();
    return () => {
      void disconnect();
    };
  }, [autoConnect, connect, disconnect]);

  // Safety net for the overlay in particular: retries are unlimited, so if a
  // connection is wanted but nothing is in flight, nothing is queued and the
  // socket is not identified, start another attempt instead of staying dark.
  useEffect(() => {
    const watchdog = setInterval(() => {
      if (!wantConnectedRef.current || obs.identified) return;
      if (connectingRef.current || timerRef.current !== null) return;
      log("no live connection, retrying");
      void connectRef.current?.();
    }, WATCHDOG_INTERVAL_MS);
    return () => clearInterval(watchdog);
  }, [obs]);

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
    credentials,
    connect,
    disconnect,
    forgetCredentials,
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
 * Note: for `CustomEvent`, obs-websocket-js passes the broadcast payload itself
 * as the argument (its `{ eventData }` type does not match what it emits), so
 * use `parseOverlayCommand` from `overlay.ts` to narrow it.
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
