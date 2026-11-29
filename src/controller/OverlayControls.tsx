import { Card, Stack, Switch, Text } from "@mantine/core";
import { useOverlayState } from "../lib/useOverlayState";

export default function OverlayControls() {
  const { state, update } = useOverlayState();

  return (
    <Card withBorder padding="lg">
      <Stack gap="md">
        <Text fw={600}>Overlay</Text>

        <Switch
          label="Clock only"
          checked={state.clockOnly}
          onChange={(event) =>
            void update({ clockOnly: event.currentTarget.checked })
          }
        />
        <Switch
          label="Emblem"
          checked={state.emblem}
          onChange={(event) =>
            void update({ emblem: event.currentTarget.checked })
          }
        />
        <Switch
          label="Timer mode"
          checked={state.timer}
          onChange={(event) =>
            void update({ timer: event.currentTarget.checked })
          }
        />
      </Stack>
    </Card>
  );
}
