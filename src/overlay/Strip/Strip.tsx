import clsx from "clsx";
import { useEffect, useState } from "react";
import Clock from "../Clock/Clock";
import Dots from "../Dots/Dots";
import Ticker from "../Ticker/Ticker";
import css from "./Strip.module.css";
import type { TickerEntry } from "../../lib/obs/ticker";
import type { ClockMode, TimerState } from "../../lib/obs/timer";

/** Matches the strip transition in Strip.module.css. */
const ENTER_MS = 440;

interface StripProps {
  clockOnly?: boolean;
  mode: ClockMode;
  timer: TimerState;
  rotation: readonly TickerEntry[];
  onPlaying: (entryId: string) => void;
}

/**
 * The bar along the bottom: clock, accent line and the viewport the headlines
 * scroll through. It slides in and out when clock-only mode is toggled.
 */
export default function Strip({
  clockOnly,
  mode,
  timer,
  rotation,
  onPlaying,
}: StripProps) {
  // Headlines only run once the bar has slid in, and keep running while it
  // slides away on the way out — the delay covers both directions.
  const [active, setActive] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setActive(!clockOnly), ENTER_MS);
    return () => clearTimeout(timer);
  }, [clockOnly]);

  return (
    <div className={clsx(css.strip, clockOnly && css.clockOnly)}>
      <Clock mode={mode} timer={timer} />
      <div className={css.clip}>
        <div className={css.viewport}>
          <Ticker active={active} rotation={rotation} onPlaying={onPlaying} />
          <div className={css.leftGradient} />
          <div className={css.dotsContainer}>
            <Dots />
          </div>
        </div>
      </div>
    </div>
  );
}
