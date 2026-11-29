declare global {
  interface Window {
    /** Injected by OBS into every browser source. */
    obsstudio?: unknown;
  }
}

/** True when this page runs inside an OBS browser source. */
export function isRunningInOBS(): boolean {
  return typeof window !== "undefined" && window.obsstudio !== undefined;
}
