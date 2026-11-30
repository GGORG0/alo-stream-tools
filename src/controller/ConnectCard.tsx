import {
  Alert,
  Button,
  Card,
  Group,
  PasswordInput,
  Stack,
  Text,
  TextInput,
} from "@mantine/core";
import { useForm } from "@mantine/form";
import { DEFAULT_OBS_URL, isWebSocketUrl } from "../lib/obs/credentials.ts";
import { useOBS } from "../lib/obs/context.ts";

interface ConnectFormValues {
  url: string;
  password: string;
}

export default function ConnectCard() {
  const { credentials, status, error, connect, disconnect } = useOBS();

  const form = useForm<ConnectFormValues>({
    initialValues: {
      url: credentials?.url ?? DEFAULT_OBS_URL,
      password: credentials?.password ?? "",
    },
    validate: {
      url: (value) =>
        isWebSocketUrl(value)
          ? null
          : "Enter a valid WebSocket URL (ws:// or wss://)",
    },
  });

  const busy = status === "connecting" || status === "reconnecting";

  const handleSubmit = ({ url, password }: ConnectFormValues) => {
    void connect({ url: url.trim(), password });
  };

  return (
    <Card withBorder padding="lg">
      <form onSubmit={form.onSubmit(handleSubmit)} noValidate>
        <Stack gap="md">
          <TextInput
            label="WebSocket URL"
            placeholder={DEFAULT_OBS_URL}
            disabled={busy}
            {...form.getInputProps("url")}
          />
          <PasswordInput
            label="Password"
            description="Leave empty if authentication is turned off in OBS."
            disabled={busy}
            {...form.getInputProps("password")}
          />

          {error && (
            <Alert color="red" title="Couldn't connect">
              <Text size="sm">{error.message}</Text>
            </Alert>
          )}

          <Group>
            <Button type="submit" loading={busy}>
              Connect
            </Button>
            {busy && (
              <Button variant="default" onClick={() => void disconnect()}>
                Cancel
              </Button>
            )}
          </Group>
        </Stack>
      </form>
    </Card>
  );
}
