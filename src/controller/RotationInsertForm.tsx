import { Button, Card, Group, Stack, TextInput } from "@mantine/core";
import { useState, type FormEvent } from "react";

interface RotationInsertFormProps {
  onInsert: (text: string, tag: string) => Promise<void>;
  onCancel: () => void;
}

export default function RotationInsertForm({
  onInsert,
  onCancel,
}: RotationInsertFormProps) {
  const [text, setText] = useState("");
  const [tag, setTag] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const insert = async (event: FormEvent) => {
    event.preventDefault();
    if (submitting || text.trim() === "") return;
    setSubmitting(true);
    try {
      await onInsert(text, tag);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Card withBorder padding="xs" bg="dark.6">
      <form
        onSubmit={(event) => void insert(event)}
        onKeyDown={(event) => {
          if (event.key === "Escape" && !submitting) onCancel();
        }}
      >
        <Stack gap="xs">
          <TextInput
            size="xs"
            disabled={submitting}
            label="Headline"
            placeholder="What happened?"
            value={text}
            onChange={(event) => setText(event.currentTarget.value)}
            autoFocus
          />
          <TextInput
            size="xs"
            disabled={submitting}
            label="Tag"
            description="Optional, shown before the headline."
            placeholder="Just in"
            value={tag}
            onChange={(event) => setTag(event.currentTarget.value)}
          />
          <Group gap="xs">
            <Button
              size="xs"
              type="submit"
              loading={submitting}
              disabled={text.trim() === ""}
            >
              Insert
            </Button>
            <Button
              size="xs"
              type="button"
              variant="default"
              disabled={submitting}
              onClick={onCancel}
            >
              Cancel
            </Button>
          </Group>
        </Stack>
      </form>
    </Card>
  );
}
