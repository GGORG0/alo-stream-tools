import { useEffect } from "react";
import { useOBS } from "../lib/obs/context";
import { DEFAULT_OBS_URL } from "../lib/obs/useOBSWebSocket";
import { OVERLAY_PASSWORD_EVENT } from "../lib/obs/overlay";

/**
 * Applies the password the controller pushes through an obs-browser vendor
 * event. OBS dispatches it on this page as a CustomEvent with the payload in
 * `detail`.
 */
export function useOverlayPassword() {
  const { connect, credentials } = useOBS();

  useEffect(() => {
    const onPassword = (event: Event) => {
      const detail = (event as CustomEvent<{ password?: unknown }>).detail;
      const password = detail?.password;
      if (typeof password !== "string") return;
      // The controller repeats the event; reconnecting every time would drop
      // the socket, and the stored credentials are used on load anyway.
      if (
        credentials?.url === DEFAULT_OBS_URL &&
        credentials.password === password
      ) {
        return;
      }
      // Inside OBS the overlay always talks to the local websocket server.
      void connect({ url: DEFAULT_OBS_URL, password });
    };

    window.addEventListener(OVERLAY_PASSWORD_EVENT, onPassword);
    return () => window.removeEventListener(OVERLAY_PASSWORD_EVENT, onPassword);
  }, [connect, credentials]);
}
