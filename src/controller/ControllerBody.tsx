import { Alert, Button, Loader, Stack, Text } from "@mantine/core";
import ClockSection from "./ClockSection.tsx";
import ConnectCard from "./ConnectCard.tsx";
import ConnectedOverlays from "./ConnectedOverlays.tsx";
import OverlayControls from "./OverlayControls.tsx";
import RotationSection from "./RotationSection.tsx";
import { useOverlayState } from "../lib/useOverlayState.ts";
import { useOverlayStore } from "../lib/state/context.ts";
import { useOBS } from "../lib/obs/context.ts";
import { useConnectedOverlays } from "../lib/useConnectedOverlays.ts";

export default function ControllerBody() {
  const { isConnected } = useOBS();
  const { loading, saving, error: stateError } = useOverlayState();
  const store = useOverlayStore();
  const { overlays, refresh } = useConnectedOverlays();

  if (!isConnected) return <ConnectCard />;
  if (loading) return <Loader />;

  return (
    <Stack gap="md">
      {stateError && (
        <Alert color="red" title="Overlay state could not be synchronized">
          {stateError.message}
          <Button
            size="xs"
            variant="subtle"
            onClick={() => void store.connect()}
          >
            Reload from OBS
          </Button>
        </Alert>
      )}
      {saving && (
        <Text size="xs" c="dimmed" role="status">
          Saving changes…
        </Text>
      )}
      <ClockSection />
      <OverlayControls />
      <RotationSection overlays={overlays} />
      <ConnectedOverlays overlays={overlays} onRefresh={refresh} />
    </Stack>
  );
}
