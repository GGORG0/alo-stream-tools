import clsx from "clsx";
import css from "./Dots.module.css";

export default function Dots({ className }: { className?: string }) {
  return <div className={clsx(css.dots, className)} />;
}
