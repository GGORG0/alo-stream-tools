import { useCallback, useEffect, useRef } from "react";
import { useOBS } from "../../lib/obs/context.ts";
import { broadcastOverlayEvent } from "../../lib/overlay.ts";
import { useOverlayEvent } from "../../lib/useOverlayEvent.ts";
import { OVERLAY_ID } from "./overlayId.ts";

export function useTickerPlayback(): (entryId: string | null) => void {
  const { call, isConnected } = useOBS();
  const connectedRef = useRef(isConnected);
  const entryRef = useRef<string | null>(null);

  // Keep the callback stable so reconnecting does not restart the ticker.
  const report = useCallback(
    (entryId: string | null) => {
      entryRef.current = entryId;
      if (!connectedRef.current) return;
      void broadcastOverlayEvent(call, {
        type: "ticker-playing",
        overlayId: OVERLAY_ID,
        entryId,
      }).catch((error: unknown) => {
        console.warn("[obs] could not report the ticker position", error);
      });
    },
    [call],
  );

  useEffect(() => {
    connectedRef.current = isConnected;
    if (isConnected) report(entryRef.current);
  }, [isConnected, report]);

  useOverlayEvent((event) => {
    if (event.type === "request-presence") report(entryRef.current);
  });

  return report;
}
