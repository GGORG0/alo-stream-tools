import { useCallback, useEffect, useRef } from "react";
import { useOBS } from "../../lib/obs/context";
import { useOBSEvent } from "../../lib/obs/useOBSEvent";
import { isRunningInOBS } from "./obsStudio";
import {
  broadcastOverlayEvent,
  parseOverlayEvent,
  type OverlayDescriptor,
} from "../../lib/overlay";

/** How often an overlay announces itself while it is connected. */
export const OVERLAY_HEARTBEAT_MS = 5_000;

function randomId(): string {
  // crypto.randomUUID needs a secure context, which a browser source is not.
  return Math.random().toString(36).slice(2, 10);
}

/**
 * Announces this overlay so controllers can list the overlays that are actually
 * running. Repeated, because announcements are missed while a controller is
 * reconnecting, and repeated on demand when one asks.
 */
export function useOverlayPresence(): void {
  const { obs, call, isConnected } = useOBS();
  const descriptorRef = useRef<OverlayDescriptor>({
    id: randomId(),
    inOBS: isRunningInOBS(),
  });

  const announce = useCallback(() => {
    if (!isConnected) return;
    void broadcastOverlayEvent(call, {
      type: "overlay-hello",
      overlay: descriptorRef.current,
    }).catch((err: unknown) => {
      console.warn("[obs] could not announce the overlay", err);
    });
  }, [call, isConnected]);

  useEffect(() => {
    if (!isConnected) return;
    announce();
    const timer = setInterval(announce, OVERLAY_HEARTBEAT_MS);
    return () => clearInterval(timer);
  }, [announce, isConnected]);

  // A controller asked who is out there.
  useOBSEvent(obs, "CustomEvent", (payload) => {
    if (parseOverlayEvent(payload)?.type === "request-presence") announce();
  });
}
