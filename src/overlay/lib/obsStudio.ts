declare global {
  interface Window {
    obsstudio?: unknown;
  }
}

export function isRunningInOBS(): boolean {
  return typeof window !== "undefined" && window.obsstudio !== undefined;
}
