import { useSyncExternalStore } from "react";
import { useOverlayStore } from "./state/context.ts";

export function useOverlayState() {
  const store = useOverlayStore();
  const snapshot = useSyncExternalStore(store.subscribe, store.getSnapshot);
  return { ...snapshot, update: store.update };
}
