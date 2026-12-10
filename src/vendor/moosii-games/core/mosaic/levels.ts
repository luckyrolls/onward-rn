import { MOSAIC_DIFFICULTIES } from './constants';
import type { MosaicDifficulty } from './types';

/**
 * The level a host opens on. Hosts open straight on this level, with no picker screen;
 * an app that wants a different default passes its own value instead of this one.
 */
export const MOSAIC_DEFAULT_DIFFICULTY: MosaicDifficulty = 'medium';

/** Player-facing level names. */
export const MOSAIC_DIFFICULTY_LABEL: Record<MosaicDifficulty, string> = { gentle: 'Gentle', medium: 'Medium', harder: 'Harder' };

/** Wording for the level options. Renderers use these, never their own. */
export const MOSAIC_OPTIONS_LABEL = 'Options';
export const MOSAIC_MAKE_HARDER = 'Make it harder';
export const MOSAIC_MAKE_EASIER = 'Make it easier';

export interface MosaicLevelChoices {
  /** The level "Make it harder" loads, or null when there is none. */
  harder: MosaicDifficulty | null;
  /** The level "Make it easier" loads, or null when there is none. */
  easier: MosaicDifficulty | null;
}

/**
 * What the options offer from a level: one step each way, among the levels that have a puzzle today.
 * From medium that is harder and gentle; from either end, the way back.
 */
export function mosaicLevelChoices(current: MosaicDifficulty, available: readonly MosaicDifficulty[] = MOSAIC_DIFFICULTIES): MosaicLevelChoices {
  const at = MOSAIC_DIFFICULTIES.indexOf(current);
  const has = (d: MosaicDifficulty) => available.includes(d);
  return {
    harder: MOSAIC_DIFFICULTIES.slice(at + 1).find(has) ?? null,
    easier: MOSAIC_DIFFICULTIES.slice(0, at).reverse().find(has) ?? null,
  };
}
