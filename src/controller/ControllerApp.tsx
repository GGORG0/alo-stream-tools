import {
  Alert,
  AppShell,
  Badge,
  Button,
  Card,
  Container,
  Group,
  PasswordInput,
  Stack,
  Text,
  TextInput,
  Title,
} from "@mantine/core";
import { useForm } from "@mantine/form";
import { useLocalStorage } from "@mantine/hooks";
import {
  useOBSWebSocket,
  type OBSConnectionStatus,
} from "../lib/useOBSWebSocket";

const STATUS_LABEL: Record<OBSConnectionStatus, string> = {
  disconnected: "Disconnected",
  connecting: "Connecting",
  reconnecting: "Reconnecting",
  connected: "Connected",
};

const STATUS_COLOR: Record<OBSConnectionStatus, string> = {
  disconnected: "gray",
  connecting: "yellow",
  reconnecting: "yellow",
  connected: "green",
};

interface ConnectFormValues {
  url: string;
  password: string;
}

export default function ControllerApp() {
  const [savedUrl, setSavedUrl] = useLocalStorage({
    key: "obs-url",
    defaultValue: "ws://127.0.0.1:4455",
    getInitialValueInEffect: false,
  });

  const form = useForm<ConnectFormValues>({
    initialValues: { url: savedUrl, password: "" },
    validate: {
      url: (value) =>
        /^wss?:\/\/\S+$/i.test(value.trim())
          ? null
          : "Enter a URL starting with ws:// or wss://",
    },
  });

  const { status, error, connect, disconnect } = useOBSWebSocket({
    autoConnect: false,
  });

  const connected = status === "connected";
  const busy = status === "connecting" || status === "reconnecting";
  const failed = status === "disconnected" && error !== null;

  const handleSubmit = (values: ConnectFormValues) => {
    const url = values.url.trim();
    setSavedUrl(url);
    void connect({ url, password: values.password || undefined });
  };

  return (
    <AppShell header={{ height: 56 }} padding="md">
      <AppShell.Header>
        <Group h="100%" px="md" justify="space-between">
          <Title order={4}>OBS remote</Title>
          <Badge
            variant="dot"
            size="lg"
            color={failed ? "red" : STATUS_COLOR[status]}
            aria-live="polite"
          >
            {failed ? "Connection failed" : STATUS_LABEL[status]}
          </Badge>
        </Group>
      </AppShell.Header>

      <AppShell.Main>
        <Container size="xs" pt="xl">
          <Card withBorder padding="lg">
            {connected ? (
              <Stack gap="md">
                <Text>
                  Connected to <b>{form.values.url.trim()}</b>
                </Text>
                <Button variant="default" onClick={() => void disconnect()}>
                  Disconnect
                </Button>
              </Stack>
            ) : (
              <form onSubmit={form.onSubmit(handleSubmit)} noValidate>
                <Stack gap="md">
                  <TextInput
                    label="WebSocket URL"
                    placeholder="ws://127.0.0.1:4455"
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
                      <Button
                        variant="default"
                        onClick={() => void disconnect()}
                      >
                        Cancel
                      </Button>
                    )}
                  </Group>
                </Stack>
              </form>
            )}
          </Card>
        </Container>
      </AppShell.Main>
    </AppShell>
  );
}
