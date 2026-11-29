import clsx from "clsx";
import Dots from "../Dots/Dots";
import css from "./Ticker.module.css";
import Clock from "../Clock/Clock";
import type { ClockMode, TimerState } from "../../lib/obs/timer";

interface TickerProps {
  clockOnly?: boolean;
  mode: ClockMode;
  timer: TimerState;
}

export default function Ticker({ clockOnly, mode, timer }: TickerProps) {
  return (
    <div className={clsx(css.ticker, clockOnly && css.clockOnly)}>
      <Clock mode={mode} timer={timer} />
      {!clockOnly && (
        <div className={css.viewport}>
          <div className={css.content}>
            <div>
              aaaaaaaAaaaaaaaBaaaaaCaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaAaaaaaaaaaaaaa
            </div>
          </div>
          <div className={css.leftGradient} />
          <div className={css.dotsContainer}>
            <Dots />
          </div>
        </div>
      )}
    </div>
  );
}
