import { useMemo, type PropsWithChildren } from "react";
import {
  useOBSWebSocket,
  type UseOBSWebSocketOptions,
} from "./useOBSWebSocket";
import { OBSContext } from "./context";
import { useDevLoginApi } from "./devLogin";

export default function OBSProvider({
  children,
  ...options
}: PropsWithChildren<UseOBSWebSocketOptions>) {
  const {
    obs,
    status,
    isConnected,
    error,
    credentials,
    connect,
    disconnect,
    forgetCredentials,
    call,
    callBatch,
  } = useOBSWebSocket(options);

  useDevLoginApi({ connect, forgetCredentials });

  const value = useMemo(
    () => ({
      obs,
      status,
      isConnected,
      error,
      credentials,
      connect,
      disconnect,
      forgetCredentials,
      call,
      callBatch,
    }),
    [
      obs,
      status,
      isConnected,
      error,
      credentials,
      connect,
      disconnect,
      forgetCredentials,
      call,
      callBatch,
    ],
  );

  return <OBSContext.Provider value={value}>{children}</OBSContext.Provider>;
}
