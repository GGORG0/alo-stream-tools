import OBSWebSocket, { type OBSEventTypes } from "obs-websocket-js";
import { useRef, useEffect } from "react";

export type LooseEmitter = {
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
 * use `parseOverlayEvent` from `overlay.ts` to narrow it.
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
