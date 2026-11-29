import clsx from "clsx";
import Dots from "../Dots/Dots";
import css from "./Ticker.module.css";
import Clock from "../Clock/Clock";

export default function Ticker({
  clockOnly,
  timer,
}: {
  clockOnly?: boolean;
  timer?: boolean;
}) {
  return (
    <div className={clsx(css.ticker, clockOnly && css.clockOnly)}>
      <Clock timer={timer} />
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
