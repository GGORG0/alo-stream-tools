import { AppShell, Container } from "@mantine/core";
import ConnectCard from "./ConnectCard";
import Header from "./Header";
import { useOBS } from "../lib/obs/context";

export default function ControllerApp() {
  const { isConnected, status, error } = useOBS();

  const showConnectCard =
    !isConnected && (status === "disconnected" || error !== null);

  return (
    <AppShell header={{ height: 56 }} padding="md">
      <AppShell.Header>
        <Header />
      </AppShell.Header>

      <AppShell.Main>
        {showConnectCard && (
          <Container size="xs" pt="xl">
            <ConnectCard />
          </Container>
        )}
      </AppShell.Main>
    </AppShell>
  );
}
