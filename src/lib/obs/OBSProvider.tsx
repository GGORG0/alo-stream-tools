import { useMemo, type PropsWithChildren } from "react";
import { useOBSWebSocket } from "./useOBSWebSocket";
import { OBSContext } from "./context";

/** Owns the OBS connection (and its stored credentials) for the whole app. */
export default function OBSProvider({ children }: PropsWithChildren) {
  const {
    obs,
    status,
    isConnected,
    error,
    credentials,
    connect,
    disconnect,
    call,
    callBatch,
  } = useOBSWebSocket();

  const value = useMemo(
    () => ({
      obs,
      status,
      isConnected,
      error,
      credentials,
      connect,
      disconnect,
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
      call,
      callBatch,
    ],
  );

  return <OBSContext.Provider value={value}>{children}</OBSContext.Provider>;
}
