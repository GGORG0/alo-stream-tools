import { AppShell, Container } from "@mantine/core";
import ControllerBody from "./ControllerBody.tsx";
import Header from "./Header.tsx";
import OverlayBridge from "./OverlayBridge.tsx";

export default function ControllerApp() {
  return (
    <AppShell header={{ height: 56 }} padding="md">
      <AppShell.Header>
        <Header />
      </AppShell.Header>

      <AppShell.Main>
        <Container size="xs" pt="xl">
          <ControllerBody />
        </Container>
      </AppShell.Main>

      <OverlayBridge />
    </AppShell>
  );
}
