import { createContext, useContext } from "react";
import type { UseOBSWebSocketResult } from "./useOBSWebSocket.ts";

export type OBSContextValue = UseOBSWebSocketResult;

export const OBSContext = createContext<OBSContextValue | null>(null);

export function useOBS(): OBSContextValue {
  const value = useContext(OBSContext);
  if (value === null) {
    throw new Error("useOBS must be used inside an <OBSProvider>");
  }
  return value;
}
