import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import OverlayApp from "./OverlayApp.tsx";
import "@fontsource-variable/saira";
import "@fontsource-variable/saira/wght.css";
import "@fontsource-variable/saira/wdth.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <OverlayApp />
  </StrictMode>,
);
