import css from "./Clock.module.css";
import TimerIcon from "./TimerIcon/TimerIcon";

export default function Clock({ timer }: { timer?: boolean }) {
  return (
    <div className={css.clock}>
      <TimerIcon percent={10} show={timer} />
      <span className={css.clockDigits}>00:00:00</span>
    </div>
  );
}
