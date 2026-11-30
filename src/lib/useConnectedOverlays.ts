import { useCallback, useEffect, useMemo, useState } from "react";
import { useOBS } from "./obs/context.ts";
import { useOverlayEvent } from "./useOverlayEvent.ts";
import {
  broadcastOverlayEvent,
  OVERLAY_HEARTBEAT_MS,
  type OverlayDescriptor,
} from "./overlay.ts";

const STALE_AFTER_MS = OVERLAY_HEARTBEAT_MS * 3;

export type ConnectedOverlay = OverlayDescriptor & {
  lastSeen: number;
  entryId: string | null;
};

export interface UseConnectedOverlaysResult {
  overlays: ConnectedOverlay[];
  refresh: () => void;
}

type Presence = Omit<ConnectedOverlay, "entryId">;

interface PresenceState {
  overlays: Record<string, Presence>;
  playheads: Record<string, string | null>;
}

const EMPTY: PresenceState = { overlays: {}, playheads: {} };

export function useConnectedOverlays(): UseConnectedOverlaysResult {
  const { obs, call, isConnected } = useOBS();
  const [presence, setPresence] = useState<PresenceState>(EMPTY);

  useOverlayEvent((event) => {
    if (event.type === "overlay-hello") {
      const { overlay } = event;
      setPresence((current) => ({
        ...current,
        overlays: {
          ...current.overlays,
          [overlay.id]: { ...overlay, lastSeen: Date.now() },
        },
      }));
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

  useEffect(() => {
    const reset = () => setPresence(EMPTY);
    obs.on("ConnectionClosed", reset);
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
          overlays: Object.fromEntries(
            overlays.map((overlay) => [overlay.id, overlay]),
          ),
          playheads: Object.fromEntries(playheads),
        };
      });
    }, STALE_AFTER_MS);
    return () => {
      clearInterval(timer);
      obs.off("ConnectionClosed", reset);
    };
  }, [obs]);

  const refresh = useCallback(() => {
    if (!isConnected) return;
    void broadcastOverlayEvent(call, { type: "request-presence" }).catch(
      (err: unknown) => {
        console.warn("[obs] could not ask the overlays to announce", err);
      },
    );
  }, [call, isConnected]);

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
