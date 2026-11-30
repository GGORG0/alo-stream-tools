import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { useLocalStorage } from "@mantine/hooks";
import OBSWebSocket from "obs-websocket-js";
import { OBSConnection, type OBSCredentials } from "./OBSConnection.ts";
import { parseStoredCredentials } from "./credentials.ts";
import { withTimeout } from "../withTimeout.ts";
import type { OBSCall } from "../overlay.ts";

export type { OBSCredentials, OBSConnectionStatus } from "./OBSConnection.ts";
export { DEFAULT_OBS_URL } from "./credentials.ts";

export interface UseOBSWebSocketOptions {
  maxReconnectDelay?: number;
}

export function useOBSWebSocket({
  maxReconnectDelay,
}: UseOBSWebSocketOptions = {}) {
  const [obs] = useState(() => new OBSWebSocket());
  const [connection] = useState(
    () => new OBSConnection(obs, maxReconnectDelay),
  );
  const snapshot = useSyncExternalStore(
    connection.subscribe,
    connection.getSnapshot,
  );
  const [credentials, setCredentials, removeCredentials] =
    useLocalStorage<OBSCredentials | null>({
      key: "obs-credentials",
      defaultValue: null,
      getInitialValueInEffect: false,
      // A different tab may connect to another OBS server.
      sync: false,
      deserialize: parseStoredCredentials,
    });
  const [initialCredentials] = useState(credentials);

  useEffect(() => {
    obs.on("ConnectionClosed", connection.onClosed);
    if (initialCredentials) void connection.connect(initialCredentials);
    return () => {
      obs.off("ConnectionClosed", connection.onClosed);
      void connection.disconnect();
    };
  }, [obs, connection, initialCredentials]);

  const connect = useCallback(
    (next = credentials) => {
      if (next === null) return Promise.resolve();
      const target = { url: next.url.trim(), password: next.password };
      setCredentials(target);
      return connection.connect(target);
    },
    [connection, credentials, setCredentials],
  );

  const forgetCredentials = useCallback(() => {
    removeCredentials();
    return connection.disconnect();
  }, [connection, removeCredentials]);

  const call = useCallback<OBSCall>(
    (type, data) =>
      withTimeout(
        obs.call(type, data),
        10_000,
        `OBS request timed out: ${type}`,
      ),
    [obs],
  );

  return {
    obs,
    ...snapshot,
    isConnected: snapshot.status === "connected",
    credentials,
    connect,
    disconnect: connection.disconnect,
    forgetCredentials,
    call,
  };
}

export type UseOBSWebSocketResult = ReturnType<typeof useOBSWebSocket>;
