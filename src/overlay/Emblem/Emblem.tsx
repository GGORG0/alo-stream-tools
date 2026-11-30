import css from "./Emblem.module.css";
import logo from "../../assets/logo-white.svg";
import clsx from "clsx";

export default function Emblem({ show = true }: { show?: boolean }) {
  return (
    <img
      src={logo}
      alt="ALO"
      className={clsx(css.logo, show && css.show)}
      width={115}
      height={115}
    />
  );
}
