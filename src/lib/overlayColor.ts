/**
 * Colour that identifies an overlay, derived from its id so every client shows
 * the same colour for the same overlay. Names work as Mantine colour props,
 * hex values for anything else.
 */
const PALETTE = [
  { name: "blue", hex: "#4c6ef5" },
  { name: "teal", hex: "#12b886" },
  { name: "grape", hex: "#be4bdb" },
  { name: "orange", hex: "#fd7e14" },
  { name: "pink", hex: "#e64980" },
  { name: "cyan", hex: "#15aabf" },
  { name: "lime", hex: "#74b816" },
  { name: "violet", hex: "#7048e8" },
  { name: "indigo", hex: "#4263eb" },
  { name: "yellow", hex: "#fab005" },
];

function hash(id: string): number {
  let value = 0;
  for (let index = 0; index < id.length; index++) {
    value = (value * 31 + id.charCodeAt(index)) >>> 0;
  }
  return value;
}

export function overlayColor(id: string): { name: string; hex: string } {
  return PALETTE[hash(id) % PALETTE.length];
}

/** Four characters are enough to tell overlays apart in a dense list. */
export function shortOverlayId(id: string): string {
  return id.slice(0, 4).toUpperCase();
}
