import { useCallback, useEffect, useMemo, useState } from "react";
import { useOBS } from "./obs/context";
import { useOBSEvent } from "./obs/useOBSEvent";
import {
  broadcastOverlayEvent,
  parseOverlayEvent,
  type OverlayDescriptor,
} from "./overlay";
import { OVERLAY_HEARTBEAT_MS } from "../overlay/lib/useOverlayPresence";

/** An overlay stays listed while it keeps announcing itself. */
const STALE_AFTER_MS = OVERLAY_HEARTBEAT_MS * 3;

export type ConnectedOverlay = OverlayDescriptor & { lastSeen: number };

export interface UseConnectedOverlaysResult {
  overlays: ConnectedOverlay[];
  /** Ask every overlay to announce itself right now. */
  refresh: () => void;
}

/**
 * Tracks the overlays that announce themselves over obs-websocket. Works for
 * any number of overlays, in OBS and in a dev browser alike.
 */
export function useConnectedOverlays(): UseConnectedOverlaysResult {
  const { obs, call, isConnected } = useOBS();
  const [overlays, setOverlays] = useState<Record<string, ConnectedOverlay>>(
    {},
  );

  useOBSEvent(obs, "CustomEvent", (payload) => {
    const event = parseOverlayEvent(payload);
    if (event?.type !== "overlay-hello") return;
    const { overlay } = event;
    setOverlays((current) => ({
      ...current,
      [overlay.id]: { ...overlay, lastSeen: Date.now() },
    }));
  });

  // Drop the overlays that went quiet (closed source, closed browser tab).
  useEffect(() => {
    const timer = setInterval(() => {
      const cutoff = Date.now() - STALE_AFTER_MS;
      setOverlays((current) => {
        const live = Object.values(current).filter(
          (overlay) => overlay.lastSeen >= cutoff,
        );
        if (live.length === Object.keys(current).length) return current;
        return Object.fromEntries(live.map((overlay) => [overlay.id, overlay]));
      });
    }, STALE_AFTER_MS);
    return () => clearInterval(timer);
  }, []);

  const refresh = useCallback(() => {
    if (!isConnected) return;
    void broadcastOverlayEvent(call, { type: "request-presence" }).catch(
      (err: unknown) => {
        console.warn("[obs] could not ask the overlays to announce", err);
      },
    );
  }, [call, isConnected]);

  // Ask on connect, then rely on the heartbeats.
  useEffect(() => {
    refresh();
  }, [refresh]);

  const list = useMemo(
    () => Object.values(overlays).sort((a, b) => a.id.localeCompare(b.id)),
    [overlays],
  );

  return { overlays: list, refresh };
}
