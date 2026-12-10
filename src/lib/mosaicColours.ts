import { mosaicColourTone } from '@/vendor/moosii-games/core';
import { colors, palette } from '@/theme';

/**
 * The five colours a Mosaic design is drawn in, all taken or blended from the app palette.
 *
 * A design names its squares by palette slot (0 to 4), and the engine's rule is that two slots
 * must never read as the same colour: slots that touch have to differ in lightness by at least
 * MOSAIC_MIN_TONE_GAP (11), so they are told apart by tone and not by hue alone. These are
 * therefore a ladder of lightness, each step 11.3 or more, alternating between the coral and teal
 * families so neighbours on the ladder also differ in hue:
 *
 *   slot 0  white            100
 *   slot 3  pale coral        89
 *   slot 2  light teal        77
 *   slot 1  coral             65
 *   slot 4  secondary (teal)  54
 *
 * The darkest is the secondary teal and no darker, because a tile's outline is ink and has to
 * stay visible on it (3.6:1). Coral here is a fill with nothing written on it, which is the
 * decorative use the palette allows. `scripts/check-mosaic.ts` checks every bundled design
 * against these, so a change here that brings two slots too close fails the check.
 */

/** `colour` laid over `onto` at `share` (0 to 1), as "#RRGGBB". */
function mix(colour: string, onto: string, share: number): string {
  const channel = (hex: string, at: number) => parseInt(hex.slice(at, at + 2), 16);
  const blended = [1, 3, 5].map((at) => Math.round(channel(colour, at) * share + channel(onto, at) * (1 - share)));
  return `#${blended.map((v) => v.toString(16).padStart(2, '0')).join('')}`;
}

const coral = palette.buddhaGold;
const teal = palette.lightBuddha;
const white = colors.surface;

/** Index = palette slot. */
export const MOSAIC_SLOT_COLOURS: readonly string[] = [
  white,
  mix(coral, white, 0.89),
  mix(teal, white, 0.49),
  mix(coral, white, 0.28),
  teal,
];

/** CIE lightness of each slot colour, for the engine's "too close" check. */
export const MOSAIC_SLOT_COLOUR_TONES: readonly number[] = MOSAIC_SLOT_COLOURS.map(mosaicColourTone);
