import clsx from "clsx";
import { useEffect, useRef, useState } from "react";
import Dots from "../Dots/Dots";
import css from "./Ticker.module.css";
import Clock from "../Clock/Clock";
import { TickerEngine } from "./TickerEngine";
import { useOBS } from "../../lib/obs/context";
import { useOBSEvent } from "../../lib/obs/useOBSEvent";
import { parseOverlayEvent } from "../../lib/overlay";
import type { TickerEntry } from "../../lib/obs/ticker";
import type { ClockMode, TimerState } from "../../lib/obs/timer";

interface TickerProps {
  clockOnly?: boolean;
  mode: ClockMode;
  timer: TimerState;
  rotation: readonly TickerEntry[];
  onPlaying: (entryId: string) => void;
}

/** Matches the strip transition in Ticker.module.css. */
const ENTER_MS = 440;

export default function Ticker({
  clockOnly,
  mode,
  timer,
  rotation,
  onPlaying,
}: TickerProps) {
  const { obs } = useOBS();
  const viewportRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<TickerEngine | null>(null);

  // The engine is rebuilt from time to time; it has to be seeded with the
  // current rotation, because the effect below only reacts to changes.
  const rotationRef = useRef(rotation);
  useEffect(() => {
    rotationRef.current = rotation;
  });

  // Headlines only run once the strip has slid in, and keep running while it
  // slides away on the way out — the delay covers both directions.
  const [active, setActive] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setActive(!clockOnly), ENTER_MS);
    return () => clearTimeout(timer);
  }, [clockOnly]);

  // The engine owns the headline DOM; React only mounts the viewport it paints
  // into. Re-created when the strip is shown (clock-only toggles).
  useEffect(() => {
    if (!active) return;
    const viewport = viewportRef.current;
    if (viewport === null) return;

    const engine = new TickerEngine(viewport, { onPlaying });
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

  return (
    <div className={clsx(css.ticker, clockOnly && css.clockOnly)}>
      <Clock mode={mode} timer={timer} />
      <div className={css.strip}>
        <div className={css.viewport} ref={viewportRef}>
          <div className={css.leftGradient} />
          <div className={css.dotsContainer}>
            <Dots />
          </div>
        </div>
      </div>
    </div>
  );
}
