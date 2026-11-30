import { Button, Group, Title } from "@mantine/core";
import ConnectionBadge from "./ConnectionBadge.tsx";
import { useOBS } from "../lib/obs/context.ts";

export default function Header() {
  const { status, error, isConnected, disconnect } = useOBS();

  return (
    <Group h="100%" px="md" justify="space-between">
      <Title order={4}>ALO Stream Tools</Title>
      <Group gap="sm">
        <ConnectionBadge status={status} error={error} />
        {isConnected && (
          <Button size="xs" variant="default" onClick={() => void disconnect()}>
            Disconnect
          </Button>
        )}
      </Group>
    </Group>
  );
}
