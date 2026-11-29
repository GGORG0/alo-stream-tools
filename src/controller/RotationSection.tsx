import {
  ActionIcon,
  Badge,
  Button,
  Card,
  Group,
  Stack,
  Text,
} from "@mantine/core";
import { Fragment, useMemo, useState } from "react";
import RotationInsertForm from "./RotationInsertForm";
import { useOBS } from "../lib/obs/context";
import { broadcastOverlayEvent } from "../lib/overlay";
import { useOverlayState } from "../lib/useOverlayState";
import { overlayColor, shortOverlayId } from "../lib/overlayColor";
import type { ConnectedOverlay } from "../lib/useConnectedOverlays";
import {
  createTickerEntry,
  insertRotationEntry,
  type TickerEntry,
} from "../lib/obs/ticker";

interface RotationSectionProps {
  overlays: ConnectedOverlay[];
}

/**
 * Edits the headline rotation. Every overlay that is running highlights the
 * entry it is currently scrolling, in its own colour.
 */
export default function RotationSection({ overlays }: RotationSectionProps) {
  const { call } = useOBS();
  const { state, update } = useOverlayState();
  const rotation = state.rotation;

  const [insertAt, setInsertAt] = useState<number | null>(null);

  // rotation index → the overlays that are showing it right now
  const onScreen = useMemo(() => {
    const byIndex = new Map<number, ConnectedOverlay[]>();
    for (const overlay of overlays) {
      if (overlay.entryId === null) continue;
      const index = rotation.findIndex((entry) => entry.id === overlay.entryId);
      if (index < 0) continue;
      byIndex.set(index, [...(byIndex.get(index) ?? []), overlay]);
    }
    return byIndex;
  }, [overlays, rotation]);

  const insert = (at: number, text: string, tag: string) => {
    const entry = createTickerEntry(text, tag);
    setInsertAt(null);
    void update((current) => ({
      rotation: insertRotationEntry(current.rotation, at, entry),
    }));
  };

  const restartTicker = () => {
    void broadcastOverlayEvent(call, { type: "restart-ticker" }).catch(
      (err: unknown) => {
        console.warn("[obs] could not restart the overlays", err);
      },
    );
  };

  const remove = (entry: TickerEntry) => {
    void update((current) => ({
      rotation: current.rotation.filter((item) => item.id !== entry.id),
    }));
  };

  return (
    <Card withBorder padding="lg">
      <Stack gap="sm">
        <Group justify="space-between">
          <Text fw={600}>Ticker rotation</Text>
          <Text size="xs" c="dimmed">
            {rotation.length === 0
              ? "empty"
              : `${rotation.length} headline${rotation.length === 1 ? "" : "s"}`}
          </Text>
        </Group>

        {rotation.length === 0 && (
          <Text size="sm" c="dimmed">
            The overlay ticker is empty. Add a headline to get it scrolling.
          </Text>
        )}

        <Stack gap={2}>
          {rotation.map((entry, index) => {
            const scrolling = onScreen.get(index) ?? [];
            const lead = scrolling[0];

            return (
              <Fragment key={entry.id}>
                {/* Sits above the row it would be inserted before, which is
                    right below the row whose "+" was clicked. */}
                {insertAt === index && (
                  <RotationInsertForm
                    onInsert={(text, tag) => insert(index, text, tag)}
                    onCancel={() => setInsertAt(null)}
                  />
                )}

                <Group
                  gap="xs"
                  wrap="nowrap"
                  px="xs"
                  py={4}
                  style={
                    lead === undefined
                      ? undefined
                      : { backgroundColor: `${overlayColor(lead.id).hex}1f` }
                  }
                >
                  {/* One stripe per overlay that is showing this entry. */}
                  <div
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      gap: 2,
                      width: 4,
                      alignSelf: "stretch",
                      flex: "none",
                    }}
                  >
                    {scrolling.map((overlay) => (
                      <div
                        key={overlay.id}
                        title={`on screen in ${overlay.id}`}
                        style={{
                          flex: 1,
                          minHeight: 3,
                          borderRadius: 2,
                          background: overlayColor(overlay.id).hex,
                        }}
                      />
                    ))}
                  </div>

                  <Text size="xs" c="dimmed" w={16} ta="right">
                    {index + 1}
                  </Text>
                  {entry.tag && (
                    <Badge size="xs" variant="light" tt="uppercase">
                      {entry.tag}
                    </Badge>
                  )}
                  <Text size="sm" flex={1} truncate fw={lead ? 700 : 400}>
                    {entry.text}
                  </Text>

                  {scrolling.map((overlay) => (
                    <Badge
                      key={overlay.id}
                      size="xs"
                      variant="filled"
                      color={overlayColor(overlay.id).name}
                      title={`on screen in ${overlay.id}`}
                    >
                      {shortOverlayId(overlay.id)}
                    </Badge>
                  ))}

                  <ActionIcon
                    size="sm"
                    variant="subtle"
                    aria-label="Insert a headline after this one"
                    title="Insert a headline after this one"
                    onClick={() => setInsertAt(index + 1)}
                  >
                    +
                  </ActionIcon>
                  <ActionIcon
                    size="sm"
                    variant="subtle"
                    color="red"
                    aria-label="Remove this headline"
                    title="Remove this headline"
                    onClick={() => remove(entry)}
                  >
                    ×
                  </ActionIcon>
                </Group>
              </Fragment>
            );
          })}

          {insertAt === rotation.length && (
            <RotationInsertForm
              onInsert={(text, tag) => insert(rotation.length, text, tag)}
              onCancel={() => setInsertAt(null)}
            />
          )}
        </Stack>

        <Group justify="space-between">
          <Button
            size="xs"
            variant="default"
            onClick={() => setInsertAt(rotation.length)}
          >
            Add headline
          </Button>
          <Button size="xs" variant="light" onClick={restartTicker}>
            Restart on all overlays
          </Button>
        </Group>
      </Stack>
    </Card>
  );
}
