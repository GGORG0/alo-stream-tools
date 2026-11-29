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
  /** Reports the headline that just started, so controllers can follow along. */
  onPlaying: (entryId: string) => void;
}

interface StyleUpdatePayload {
  updates?: { type?: string }[];
}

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

  // Style hot updates change the CSS-module class names and keyframes the
  // engine baked into its nodes. Bump a counter so it gets rebuilt.
  const [styleRevision, setStyleRevision] = useState(0);
  useEffect(() => {
    const hot = import.meta.hot;
    if (hot === undefined) return;

    const onUpdate = (payload: StyleUpdatePayload) => {
      if (payload.updates?.some((update) => update.type === "css-update")) {
        setStyleRevision((revision) => revision + 1);
      }
    };

    hot.on("vite:afterUpdate", onUpdate);
    return () => hot.off("vite:afterUpdate", onUpdate);
  }, []);

  // The engine owns the headline DOM; React only mounts the viewport it paints
  // into. Re-created whenever the viewport exists or doesn't (clock-only) and
  // whenever the styles it depends on change.
  useEffect(() => {
    const viewport = viewportRef.current;
    if (viewport === null) return;

    const engine = new TickerEngine(viewport, { onPlaying });
    engineRef.current = engine;
    engine.setRotation(rotationRef.current);

    return () => {
      engine.destroy();
      engineRef.current = null;
    };
  }, [clockOnly, onPlaying, styleRevision]);

  // Rotation edits never restart the headline that is on screen.
  useEffect(() => {
    engineRef.current?.setRotation(rotation);
  }, [rotation, clockOnly]);

  // "Restart ticker" from any controller.
  useOBSEvent(obs, "CustomEvent", (payload) => {
    if (parseOverlayEvent(payload)?.type === "restart-ticker") {
      engineRef.current?.restart();
    }
  });

  return (
    <div className={clsx(css.ticker, clockOnly && css.clockOnly)}>
      <Clock mode={mode} timer={timer} />
      {!clockOnly && (
        <div className={css.viewport} ref={viewportRef}>
          <div className={css.leftGradient} />
          <div className={css.dotsContainer}>
            <Dots />
          </div>
        </div>
      )}
    </div>
  );
}
