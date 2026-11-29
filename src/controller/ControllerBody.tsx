import ConnectCard from "./ConnectCard";
import TickerToggle from "./TickerToggle";
import { useOBS } from "../lib/obs/context";
import { Loader } from "@mantine/core";

export default function ControllerBody() {
  const { isConnected, status, error } = useOBS();

  if (status === "disconnected" || error !== null) {
    return <ConnectCard />;
  }

  if (!isConnected) {
    return <Loader />;
  }

  return <TickerToggle />;
}
