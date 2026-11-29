import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import ControllerApp from "./ControllerApp.tsx";
import OBSProvider from "../lib/obs/OBSProvider.tsx";
import "@fontsource-variable/saira";
import "@fontsource-variable/saira/wght.css";
import "@fontsource-variable/saira/wdth.css";
import { MantineProvider } from "@mantine/core";
import "@mantine/core/styles.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <MantineProvider forceColorScheme="dark">
      <OBSProvider>
        <ControllerApp />
      </OBSProvider>
    </MantineProvider>
  </StrictMode>,
);
