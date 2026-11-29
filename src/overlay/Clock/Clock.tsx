import css from "./Clock.module.css";
import TimerIcon from "./TimerIcon/TimerIcon";
import { useSecondNow } from "../../lib/obs/useSecondNow";
import { useTimerDisplay } from "../../lib/obs/useTimerDisplay";
import {
  formatClock,
  formatCountdown,
  type ClockMode,
  type TimerState,
} from "../../lib/obs/timer";

interface ClockProps {
  mode: ClockMode;
  timer: TimerState;
}

/**
 * Tells the time or counts down, depending on the shared mode. Both are derived
 * from a time grid every client shares, so the overlay and the controller
 * monitor always show the same digits.
 */
export default function Clock({ mode, timer }: ClockProps) {
  const now = useSecondNow();
  const { remainingMs } = useTimerDisplay(timer);
  const isTimer = mode === "timer";
  const progress =
    timer.durationMs > 0 ? (remainingMs / timer.durationMs) * 100 : 0;

  return (
    <div className={css.clock}>
      <TimerIcon percent={progress} show={isTimer} />
      <span className={css.clockDigits}>
        {isTimer ? formatCountdown(remainingMs) : formatClock(new Date(now))}
      </span>
    </div>
  );
}
