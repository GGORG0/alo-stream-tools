import { AppShell, Container } from "@mantine/core";
import ControllerBody from "./ControllerBody";
import Header from "./Header";
import OverlayBridge from "./OverlayBridge";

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
