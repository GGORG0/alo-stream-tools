import { Badge, Button, Card, Group, Stack, Text } from "@mantine/core";
import { overlayColor, shortOverlayId } from "../lib/overlayColor";
import type { ConnectedOverlay } from "../lib/useConnectedOverlays";

interface ConnectedOverlaysProps {
  overlays: ConnectedOverlay[];
  onRefresh: () => void;
}

/** Each overlay gets a colour picked from its id, used here and in the rotation. */
export default function ConnectedOverlays({
  overlays,
  onRefresh,
}: ConnectedOverlaysProps) {
  return (
    <Card withBorder padding="lg">
      <Stack gap="sm">
        <Group justify="space-between">
          <Text fw={600}>Connected overlays</Text>
          <Button size="xs" variant="default" onClick={onRefresh}>
            Refresh
          </Button>
        </Group>

        {overlays.length === 0 ? (
          <Text size="sm" c="dimmed">
            None yet. Overlays announce themselves every few seconds.
          </Text>
        ) : (
          overlays.map((overlay) => (
            <Group key={overlay.id} justify="space-between" wrap="nowrap">
              <Group gap={6} wrap="nowrap">
                <Badge
                  size="xs"
                  variant="filled"
                  color={overlayColor(overlay.id).name}
                  ff="monospace"
                >
                  {shortOverlayId(overlay.id)}
                </Badge>
                <Text
                  size="sm"
                  ff="monospace"
                  c={overlayColor(overlay.id).name}
                >
                  {overlay.id}
                </Text>
              </Group>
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
