import { useCallback, useEffect, useRef } from "react";
import { useOBS } from "../../lib/obs/context.ts";
import { useOverlayEvent } from "../../lib/useOverlayEvent.ts";
import { isRunningInOBS } from "./obsStudio.ts";
import { OVERLAY_ID } from "./overlayId.ts";
import {
  broadcastOverlayEvent,
  OVERLAY_HEARTBEAT_MS,
  type OverlayDescriptor,
} from "../../lib/overlay.ts";

export function useOverlayPresence(): void {
  const { call, isConnected } = useOBS();
  const descriptorRef = useRef<OverlayDescriptor>({
    id: OVERLAY_ID,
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
  useOverlayEvent((event) => {
    if (event.type === "request-presence") announce();
  });
}
