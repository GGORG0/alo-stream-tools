import { useEffect } from "react";
import {
  DEFAULT_OBS_URL,
  type UseOBSWebSocketResult,
} from "./useOBSWebSocket.ts";

declare global {
  interface Window {
    obslogin?: (url?: string, password?: string) => void;
    obslogout?: () => void;
  }
}

export function useDevLoginApi({
  connect,
  forgetCredentials,
}: Pick<UseOBSWebSocketResult, "connect" | "forgetCredentials">) {
  useEffect(() => {
    window.obslogin = (url = DEFAULT_OBS_URL, password = "") => {
      void connect({ url, password });
    };
    window.obslogout = () => {
      void forgetCredentials();
    };
    return () => {
      delete window.obslogin;
      delete window.obslogout;
    };
  }, [connect, forgetCredentials]);
}
