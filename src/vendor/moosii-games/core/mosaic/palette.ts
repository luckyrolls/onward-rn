/**
 * Palette slots are abstract, but they must never read as the same colour. Each slot has a
 * reference tone (CIE lightness, 0 black to 100 white) that renderers follow when they map slots
 * to their own theme, so two slots differ in lightness as well as hue.
 */
export const MOSAIC_SLOT_TONES = [96, 61, 73, 84, 50] as const;

/** The least lightness difference between two slots that sit next to each other in a design. */
export const MOSAIC_MIN_TONE_GAP = 11;

/** CIE lightness (0–100) of a "#rrggbb" colour. */
export function mosaicColourTone(hex: string): number {
  const channel = (at: number) => {
    const v = parseInt(hex.slice(at, at + 2), 16) / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  };
  const y = 0.2126 * channel(1) + 0.7152 * channel(3) + 0.0722 * channel(5);
  return y > 0.008856 ? 116 * Math.cbrt(y) - 16 : 903.3 * y;
}

/** Every pair of different slots that touch side by side in a design, as [lower, higher]. */
export function mosaicNeighbourSlots(cells: string, cols: number): [number, number][] {
  const seen = new Set<string>();
  const add = (a: string | undefined, b: string | undefined) => {
    if (a === undefined || b === undefined || a === b) return;
    seen.add(a < b ? `${a}${b}` : `${b}${a}`);
  };
  for (let i = 0; i < cells.length; i++) {
    if ((i + 1) % cols !== 0) add(cells[i], cells[i + 1]);
    add(cells[i], cells[i + cols]);
  }
  return [...seen].sort().map((pair) => [Number(pair[0]), Number(pair[1])]);
}

/**
 * The neighbouring slot pairs whose tones are too close to tell apart, given one tone per slot
 * (the reference tones by default, or a renderer's own colours run through mosaicColourTone).
 */
export function mosaicTooCloseSlots(cells: string, cols: number, tones: readonly number[] = MOSAIC_SLOT_TONES): [number, number][] {
  return mosaicNeighbourSlots(cells, cols).filter(([a, b]) => Math.abs((tones[a] ?? 0) - (tones[b] ?? 0)) < MOSAIC_MIN_TONE_GAP);
}
