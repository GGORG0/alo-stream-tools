import css from "./Clock.module.css";
import TimerIcon from "./TimerIcon/TimerIcon.tsx";
import { useSecondNow } from "../../lib/useSecondNow.ts";
import { useTimerDisplay } from "../../lib/useTimerDisplay.ts";
import {
  formatClock,
  formatCountdown,
  type ClockMode,
  type TimerState,
} from "../../lib/timer.ts";

interface ClockProps {
  mode: ClockMode;
  timer: TimerState;
}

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
