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

export type ConnectedOverlay = OverlayDescriptor & {
  lastSeen: number;
  /** Headline it reported as playing; null until it says something. */
  entryId: string | null;
};

export interface UseConnectedOverlaysResult {
  overlays: ConnectedOverlay[];
  /** Ask every overlay to announce itself right now. */
  refresh: () => void;
}

type Presence = Omit<ConnectedOverlay, "entryId">;

interface PresenceState {
  overlays: Record<string, Presence>;
  /** Latest headline per overlay id; ephemeral, never stored. */
  playheads: Record<string, string>;
}

const EMPTY: PresenceState = { overlays: {}, playheads: {} };

/**
 * Tracks the overlays announcing themselves over obs-websocket, plus the
 * headline each one is scrolling. Works for any number of overlays, in OBS and
 * in a dev browser alike.
 */
export function useConnectedOverlays(): UseConnectedOverlaysResult {
  const { obs, call, isConnected } = useOBS();
  const [presence, setPresence] = useState<PresenceState>(EMPTY);

  useOBSEvent(obs, "CustomEvent", (payload) => {
    const event = parseOverlayEvent(payload);
    if (event === null) return;

    if (event.type === "overlay-hello") {
      const { overlay } = event;
      setPresence((current) => {
        const known = current.overlays[overlay.id];
        if (
          known !== undefined &&
          known.inOBS === overlay.inOBS &&
          Date.now() - known.lastSeen < OVERLAY_HEARTBEAT_MS * 0.5
        ) {
          // Heartbeats only refresh the timestamp; skip the re-render noise.
          return current;
        }
        return {
          ...current,
          overlays: {
            ...current.overlays,
            [overlay.id]: { ...overlay, lastSeen: Date.now() },
          },
        };
      });
      return;
    }

    if (event.type === "ticker-playing") {
      setPresence((current) =>
        current.playheads[event.overlayId] === event.entryId
          ? current
          : {
              ...current,
              playheads: {
                ...current.playheads,
                [event.overlayId]: event.entryId,
              },
            },
      );
    }
  });

  // Drop overlays that went quiet (closed source, closed tab) and their
  // playheads with them.
  useEffect(() => {
    const timer = setInterval(() => {
      setPresence((current) => {
        const cutoff = Date.now() - STALE_AFTER_MS;
        const overlays = Object.values(current.overlays).filter(
          (overlay) => overlay.lastSeen >= cutoff,
        );
        const playheads = Object.entries(current.playheads).filter(([id]) =>
          overlays.some((overlay) => overlay.id === id),
        );
        if (
          overlays.length === Object.keys(current.overlays).length &&
          playheads.length === Object.keys(current.playheads).length
        ) {
          return current;
        }
        return {
          overlays: Object.fromEntries(overlays.map((o) => [o.id, o])),
          playheads: Object.fromEntries(playheads),
        };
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

  const overlays = useMemo(
    () =>
      Object.values(presence.overlays)
        .sort((a, b) => a.id.localeCompare(b.id))
        .map((overlay) => ({
          ...overlay,
          entryId: presence.playheads[overlay.id] ?? null,
        })),
    [presence],
  );

  return { overlays, refresh };
}
