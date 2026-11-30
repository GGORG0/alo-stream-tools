import { ActionIcon, Badge, Group, Text } from "@mantine/core";
import type { TickerEntry } from "../lib/ticker.ts";
import type { ConnectedOverlay } from "../lib/useConnectedOverlays.ts";
import { overlayColor, shortOverlayId } from "../lib/overlayColor.ts";
import css from "./RotationSection.module.css";

interface RotationEntryRowProps {
  entry: TickerEntry;
  index: number;
  overlays: ConnectedOverlay[];
  onInsert: () => void;
  onRemove: () => void;
}

export default function RotationEntryRow({
  entry,
  index,
  overlays,
  onInsert,
  onRemove,
}: RotationEntryRowProps) {
  const lead = overlays[0];
  return (
    <Group
      gap="xs"
      wrap="nowrap"
      px="xs"
      py={4}
      style={
        lead ? { backgroundColor: `${overlayColor(lead.id).hex}1f` } : undefined
      }
    >
      <div className={css.indicators}>
        {overlays.map((overlay) => (
          <div
            key={overlay.id}
            className={css.indicator}
            title={`On screen in ${overlay.id}`}
            style={{ backgroundColor: overlayColor(overlay.id).hex }}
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
      {overlays.map((overlay) => (
        <Badge
          key={overlay.id}
          size="xs"
          variant="filled"
          color={overlayColor(overlay.id).name}
          title={`On screen in ${overlay.id}`}
        >
          {shortOverlayId(overlay.id)}
        </Badge>
      ))}
      <ActionIcon
        size="sm"
        variant="subtle"
        aria-label="Insert a headline after this one"
        title="Insert a headline after this one"
        onClick={onInsert}
      >
        +
      </ActionIcon>
      <ActionIcon
        size="sm"
        variant="subtle"
        color="red"
        aria-label="Remove this headline"
        title="Remove this headline"
        onClick={onRemove}
      >
        ×
      </ActionIcon>
    </Group>
  );
}
