import { Badge, Button, Card, Group, Stack, Text } from "@mantine/core";
import { useConnectedOverlays } from "../lib/useConnectedOverlays";

export default function ConnectedOverlays() {
  const { overlays, refresh } = useConnectedOverlays();

  return (
    <Card withBorder padding="lg">
      <Stack gap="sm">
        <Group justify="space-between">
          <Text fw={600}>Connected overlays</Text>
          <Button size="xs" variant="default" onClick={refresh}>
            Refresh
          </Button>
        </Group>

        {overlays.length === 0 ? (
          <Text size="sm" c="dimmed">
            None yet
          </Text>
        ) : (
          overlays.map((overlay) => (
            <Group key={overlay.id} justify="space-between" wrap="nowrap">
              <Text size="sm" ff="monospace">
                {overlay.id}
              </Text>
              <Badge
                variant="light"
                color={overlay.inOBS ? "blue" : "grape"}
                size="sm"
              >
                {overlay.inOBS ? "OBS" : "Browser"}
              </Badge>
            </Group>
          ))
        )}
      </Stack>
    </Card>
  );
}
