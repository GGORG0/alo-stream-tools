import { Button, Card, Group, Stack, TextInput } from "@mantine/core";
import { useState } from "react";

interface RotationInsertFormProps {
  onInsert: (text: string, tag: string) => void;
  onCancel: () => void;
}

/** Inline form used to add a headline at a specific point in the rotation. */
export default function RotationInsertForm({
  onInsert,
  onCancel,
}: RotationInsertFormProps) {
  const [text, setText] = useState("");
  const [tag, setTag] = useState("");

  const insert = () => {
    if (text.trim() === "") return;
    onInsert(text, tag);
  };

  return (
    <Card withBorder padding="xs" bg="dark.6">
      <Stack gap="xs">
        <TextInput
          size="xs"
          label="Headline"
          placeholder="What happened?"
          value={text}
          onChange={(event) => setText(event.currentTarget.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") insert();
            if (event.key === "Escape") onCancel();
          }}
          autoFocus
        />
        <TextInput
          size="xs"
          label="Tag"
          description="Optional, shown before the headline."
          placeholder="Just in"
          value={tag}
          onChange={(event) => setTag(event.currentTarget.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") insert();
            if (event.key === "Escape") onCancel();
          }}
        />
        <Group gap="xs">
          <Button size="xs" onClick={insert} disabled={text.trim() === ""}>
            Insert
          </Button>
          <Button size="xs" variant="default" onClick={onCancel}>
            Cancel
          </Button>
        </Group>
      </Stack>
    </Card>
  );
}
