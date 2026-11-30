import clsx from "clsx";
import { useState } from "react";
import Clock from "../Clock/Clock.tsx";
import Ticker from "../Ticker/Ticker.tsx";
import css from "./Strip.module.css";
import type { TickerEntry } from "../../lib/ticker.ts";
import type { ClockMode, TimerState } from "../../lib/timer.ts";

interface StripProps {
  clockOnly: boolean;
  mode: ClockMode;
  timer: TimerState;
  rotation: readonly TickerEntry[];
  onPlaying: (entryId: string | null) => void;
}

export default function Strip({
  clockOnly,
  mode,
  timer,
  rotation,
  onPlaying,
}: StripProps) {
  const [active, setActive] = useState(!clockOnly);

  return (
    <div className={clsx(css.strip, clockOnly && css.clockOnly)}>
      <Clock mode={mode} timer={timer} />
      <div className={css.clip}>
        <div
          className={css.viewport}
          onTransitionEnd={(event) => {
            if (
              event.target === event.currentTarget &&
              event.propertyName === "transform"
            ) {
              setActive(!clockOnly);
            }
          }}
        >
          <Ticker active={active} rotation={rotation} onPlaying={onPlaying} />
          <div className={css.leftGradient} />
          <div className={css.dotsContainer}>
            <div className={css.dots} />
          </div>
        </div>
      </div>
    </div>
  );
}
