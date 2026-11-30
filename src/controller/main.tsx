import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import OverlayStateProvider from "../lib/state/OverlayStateProvider.tsx";
import ControllerApp from "./ControllerApp.tsx";
import OBSProvider from "../lib/obs/OBSProvider.tsx";
import { MantineProvider } from "@mantine/core";
import "@mantine/core/styles.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <MantineProvider forceColorScheme="dark">
      <OBSProvider>
        <OverlayStateProvider>
          <ControllerApp />
        </OverlayStateProvider>
      </OBSProvider>
    </MantineProvider>
  </StrictMode>,
);
