import { useEffect, useRef } from "react";
import { useOBS } from "../../lib/obs/context";
import { useOBSEvent } from "../../lib/obs/useOBSEvent";
import { parseOverlayEvent } from "../../lib/overlay";
import type { TickerEntry } from "../../lib/obs/ticker";
import { TickerEngine } from "./TickerEngine";

interface TickerProps {
  /** Headlines only run while the strip is on screen. */
  active: boolean;
  rotation: readonly TickerEntry[];
  /** Reports the headline that just started, so controllers can follow along. */
  onPlaying: (entryId: string) => void;
}

/**
 * The scrolling headlines. Owns the element the engine paints into and keeps it
 * in step with the shared rotation; the strip around it is `Strip`.
 */
export default function Ticker({ active, rotation, onPlaying }: TickerProps) {
  const { obs } = useOBS();
  const hostRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<TickerEngine | null>(null);

  // The engine is built and rebuilt, and only knows about rotation *changes*,
  // so it has to be handed the current one when it starts.
  const rotationRef = useRef(rotation);
  useEffect(() => {
    rotationRef.current = rotation;
  });

  useEffect(() => {
    if (!active) return;
    const host = hostRef.current;
    if (host === null) return;

    const engine = new TickerEngine(host, { onPlaying });
    engineRef.current = engine;
    engine.setRotation(rotationRef.current);

    return () => {
      engine.destroy();
      engineRef.current = null;
    };
  }, [active, onPlaying]);

  // Rotation edits never restart the headline that is on screen.
  useEffect(() => {
    engineRef.current?.setRotation(rotation);
  }, [rotation]);

  // "Restart ticker" from any controller.
  useOBSEvent(obs, "CustomEvent", (payload) => {
    if (parseOverlayEvent(payload)?.type === "restart-ticker") {
      engineRef.current?.restart();
    }
  });

  return <div className="ticker-host" ref={hostRef} />;
}
