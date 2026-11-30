import { useEffect } from "react";
import { useOBS } from "../../lib/obs/context.ts";
import { DEFAULT_OBS_URL } from "../../lib/obs/useOBSWebSocket.ts";
import { OVERLAY_PASSWORD_EVENT } from "../../lib/overlay.ts";

export function useOverlayPassword(): void {
  const { connect, credentials } = useOBS();

  useEffect(() => {
    const onPassword = (event: Event) => {
      const detail = (event as CustomEvent<{ password?: unknown }>).detail;
      const password = detail?.password;
      if (typeof password !== "string") return;
      if (
        credentials?.url === DEFAULT_OBS_URL &&
        credentials.password === password
      ) {
        return;
      }
      void connect({ url: DEFAULT_OBS_URL, password });
    };

    window.addEventListener(OVERLAY_PASSWORD_EVENT, onPassword);
    return () => window.removeEventListener(OVERLAY_PASSWORD_EVENT, onPassword);
  }, [connect, credentials]);
}
