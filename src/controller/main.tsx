import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import ControllerApp from "./ControllerApp.tsx";
import "@fontsource-variable/saira";
import "@fontsource-variable/saira/wght.css";
import "@fontsource-variable/saira/wdth.css";
import { ColorSchemeScript, MantineProvider } from "@mantine/core";
import '@mantine/core/styles.css';

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ColorSchemeScript defaultColorScheme="dark" />
    <MantineProvider forceColorScheme="dark">
      <ControllerApp />
    </MantineProvider>
  </StrictMode>,
);
