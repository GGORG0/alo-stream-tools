import { Loader, Stack } from "@mantine/core";
import ClockSection from "./ClockSection";
import ConnectCard from "./ConnectCard";
import ConnectedOverlays from "./ConnectedOverlays";
import OverlayControls from "./OverlayControls";
import RotationSection from "./RotationSection";
import { useOBS } from "../lib/obs/context";
import { useConnectedOverlays } from "../lib/useConnectedOverlays";

export default function ControllerBody() {
  const { isConnected, status, error } = useOBS();
  // One presence tracker for the whole body, shared by both cards.
  const { overlays, refresh } = useConnectedOverlays();

  if (status === "disconnected" || error !== null) {
    return <ConnectCard />;
  }

  if (!isConnected) {
    return <Loader />;
  }

  return (
    <Stack gap="md">
      <ClockSection />
      <OverlayControls />
      <RotationSection overlays={overlays} />
      <ConnectedOverlays overlays={overlays} onRefresh={refresh} />
    </Stack>
  );
}
