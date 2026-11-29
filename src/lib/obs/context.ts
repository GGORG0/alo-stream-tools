import { createContext, useContext } from "react";
import type { UseOBSWebSocketResult } from "./useOBSWebSocket";

/** The single OBS websocket instance, shared through the controller tree. */
export type OBSContextValue = UseOBSWebSocketResult;

export const OBSContext = createContext<OBSContextValue | null>(null);

/**
 * Access the shared OBS connection.
 *
 *   const { status, isConnected, connect, disconnect } = useOBS();
 */
export function useOBS(): OBSContextValue {
  const value = useContext(OBSContext);
  if (value === null) {
    throw new Error("useOBS must be used inside an <OBSProvider>");
  }
  return value;
}
