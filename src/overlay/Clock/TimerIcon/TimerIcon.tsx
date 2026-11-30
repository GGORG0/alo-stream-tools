import clsx from "clsx";
import css from "./TimerIcon.module.css";

const CX = 12;
const CY = 14;
const RING_R = 8;
const STROKE_WIDTH = 2;

export default function TimerIcon({
  percent = 50,
  show,
}: {
  percent?: number;
  show?: boolean;
}) {
  const progress = Math.min(
    100,
    Math.max(0, Number.isFinite(percent) ? percent : 0),
  );

  const gap = 1.25;
  const fillR = Math.max(0, RING_R - STROKE_WIDTH / 2 - gap);

  const r = fillR / 2;
  const circumference = 2 * Math.PI * r;
  const filled = (progress / 100) * circumference;

  return (
    <div className={clsx(css.timerIconContainer, show && css.show)}>
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={STROKE_WIDTH}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        className={css.timerIcon}
      >
        <line x1="10" x2="14" y1="2" y2="2" />
        <circle cx={CX} cy={CY} r={RING_R} />
        <circle
          cx={CX}
          cy={CY}
          r={r}
          strokeWidth={fillR}
          strokeLinecap="butt"
          strokeDasharray={`${filled} ${circumference}`}
          transform={`rotate(-90 ${CX} ${CY})`}
          className={css.fill}
        />
      </svg>
    </div>
  );
}
