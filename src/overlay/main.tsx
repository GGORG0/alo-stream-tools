import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import OBSProvider from "../lib/obs/OBSProvider.tsx";
import OverlayStateProvider from "../lib/state/OverlayStateProvider.tsx";
import OverlayApp from "./OverlayApp.tsx";
import "@fontsource-variable/saira/wdth.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <OBSProvider maxReconnectDelay={5_000}>
      <OverlayStateProvider>
        <OverlayApp />
      </OverlayStateProvider>
    </OBSProvider>
  </StrictMode>,
);
