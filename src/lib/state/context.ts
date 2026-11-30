import { createContext, useContext } from "react";
import type { OverlayStore } from "./OverlayStore.ts";

export const OverlayStateContext = createContext<OverlayStore | null>(null);

export function useOverlayStore(): OverlayStore {
  const store = useContext(OverlayStateContext);
  if (store === null) throw new Error("OverlayStateProvider is missing");
  return store;
}
