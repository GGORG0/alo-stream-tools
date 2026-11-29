import { useEffect, useState } from "react";
import { useOBS } from "../lib/obs/context";
import {
  broadcastOverlayCommand,
  parseOverlayCommand,
} from "../lib/obs/overlay";
import { useOBSEvent } from "../lib/obs/useOBSWebSocket";

/**
 * Applies the commands the controller broadcasts as websocket custom events.
 * Works both inside OBS and in a browser, as long as the socket is connected.
 */
export function useTickerCommand(): boolean {
  const { obs, call, isConnected } = useOBS();
  const [clockOnly, setClockOnly] = useState(false);

  // The listener argument is the broadcast payload itself (see overlay.ts).
  useOBSEvent(obs, "CustomEvent", (payload) => {
    const command = parseOverlayCommand(payload);
    if (command?.type === "set-clock-only") {
      setClockOnly(command.clockOnly);
    }
  });

  // Ask the controller for the current state after every (re)connect, so a
  // reloaded overlay never keeps showing a stale view.
  useEffect(() => {
    if (!isConnected) return;
    void broadcastOverlayCommand(call, { type: "request-state" }).catch(
      (err: unknown) => {
        console.warn("Could not ask the controller for the overlay state", err);
      },
    );
  }, [isConnected, call]);

  return clockOnly;
}
