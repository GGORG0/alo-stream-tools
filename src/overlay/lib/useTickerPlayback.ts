import { useCallback, useEffect, useRef } from "react";
import { useOBS } from "../../lib/obs/context";
import { broadcastOverlayEvent } from "../../lib/overlay";
import { OVERLAY_ID } from "./overlayId";

/**
 * Reports which headline the ticker just started, so controllers can show what
 * comes next. Stable on purpose: the ticker engine restarts if this changes.
 */
export function useTickerPlayback(): (entryId: string) => void {
  const { call, isConnected } = useOBS();
  const connectedRef = useRef(isConnected);

  useEffect(() => {
    connectedRef.current = isConnected;
  });

  return useCallback(
    (entryId: string) => {
      if (!connectedRef.current) return;
      void broadcastOverlayEvent(call, {
        type: "ticker-playing",
        overlayId: OVERLAY_ID,
        entryId,
      }).catch((err: unknown) => {
        console.warn("[obs] could not report the ticker position", err);
      });
    },
    [call],
  );
}
