import { Loader, Stack } from "@mantine/core";
import ConnectCard from "./ConnectCard";
import ConnectedOverlays from "./ConnectedOverlays";
import OverlayControls from "./OverlayControls";
import { useOBS } from "../lib/obs/context";

export default function ControllerBody() {
  const { isConnected, status, error } = useOBS();

  if (status === "disconnected" || error !== null) {
    return <ConnectCard />;
  }

  if (!isConnected) {
    return <Loader />;
  }

  return (
    <Stack gap="md">
      <OverlayControls />
      <ConnectedOverlays />
    </Stack>
  );
}
