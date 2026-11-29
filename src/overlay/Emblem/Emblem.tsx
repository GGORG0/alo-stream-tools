import css from "./Emblem.module.css";
import logo from "../../assets/logo-white.svg";

export default function Emblem({ show = true }: { show?: boolean }) {
  if (!show) return null;

  return <img src={logo} className={css.logo} width={115} height={115} />;
}
