import { Alert, Button, Card, Group, Stack, Text } from "@mantine/core";
import { Fragment, useState } from "react";
import RotationInsertForm from "./RotationInsertForm.tsx";
import RotationEntryRow from "./RotationEntryRow.tsx";
import { useOBS } from "../lib/obs/context.ts";
import { broadcastOverlayEvent } from "../lib/overlay.ts";
import { useOverlayState } from "../lib/useOverlayState.ts";
import type { ConnectedOverlay } from "../lib/useConnectedOverlays.ts";
import { createTickerEntry, insertRotationEntry } from "../lib/ticker.ts";
import { toError } from "../lib/validation.ts";

type Insertion = { beforeId: string | null } | null;

export default function RotationSection({
  overlays,
}: {
  overlays: ConnectedOverlay[];
}) {
  const { call } = useOBS();
  const {
    state: { rotation },
    update,
  } = useOverlayState();
  const [insertion, setInsertion] = useState<Insertion>(null);
  const [error, setError] = useState<Error | null>(null);

  const insert = async (text: string, tag: string) => {
    if (!insertion) return;
    const entry = createTickerEntry(text, tag);
    const { beforeId } = insertion;
    const saved = await update((current) => ({
      rotation: insertRotationEntry(current.rotation, beforeId, entry),
    }));
    if (saved)
      setInsertion((current) => (current === insertion ? null : current));
  };

  const restartTicker = async () => {
    setError(null);
    try {
      await broadcastOverlayEvent(call, { type: "restart-ticker" });
    } catch (error) {
      setError(toError(error));
    }
  };

  const insertForm = (
    <RotationInsertForm onInsert={insert} onCancel={() => setInsertion(null)} />
  );

  return (
    <Card withBorder padding="lg">
      <Stack gap="sm">
        <Group justify="space-between">
          <Text fw={600}>Ticker rotation</Text>
          <Text size="xs" c="dimmed">
            {rotation.length} headline{rotation.length === 1 ? "" : "s"}
          </Text>
        </Group>
        {error && (
          <Alert color="red" title="Could not restart the ticker">
            {error.message}
          </Alert>
        )}
        {rotation.length === 0 && (
          <Text size="sm" c="dimmed">
            The overlay ticker is empty. Add a headline to get it scrolling.
          </Text>
        )}
        <Stack gap={2}>
          {rotation.map((entry, index) => (
            <Fragment key={entry.id}>
              {insertion?.beforeId === entry.id && insertForm}
              <RotationEntryRow
                entry={entry}
                index={index}
                overlays={overlays.filter(
                  (overlay) => overlay.entryId === entry.id,
                )}
                onInsert={() =>
                  setInsertion({ beforeId: rotation[index + 1]?.id ?? null })
                }
                onRemove={() =>
                  void update((current) => ({
                    rotation: current.rotation.filter(
                      (item) => item.id !== entry.id,
                    ),
                  }))
                }
              />
            </Fragment>
          ))}
          {insertion &&
            (insertion.beforeId === null ||
              !rotation.some((entry) => entry.id === insertion.beforeId)) &&
            insertForm}
        </Stack>
        <Group justify="space-between">
          <Button
            size="xs"
            variant="default"
            onClick={() => setInsertion({ beforeId: null })}
          >
            Add headline
          </Button>
          <Button
            size="xs"
            variant="light"
            onClick={() => void restartTicker()}
          >
            Restart on all overlays
          </Button>
        </Group>
      </Stack>
    </Card>
  );
}
