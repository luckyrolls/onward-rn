/** Stable game identifier used in puzzle files and completion events. Never shown to players. */
export const MOSAIC_GAME_ID = 'mosaic' as const;

/** The only place the player-facing name is defined. Placeholder until product picks a name. */
export const MOSAIC_DISPLAY_NAME = 'Mosaic';

export const MOSAIC_PUZZLE_SCHEMA_VERSION = 1 as const;
export const MOSAIC_COMPLETION_EVENT_SCHEMA_VERSION = 1 as const;

export const MOSAIC_DIFFICULTIES = ['gentle', 'medium', 'harder'] as const;

/** Clockwise quarter turns, in degrees. Tiles turn; they never flip. */
export const MOSAIC_ROTATIONS = [0, 90, 180, 270] as const;

/** Board size per difficulty. Square in v1, and never more than 7 columns. */
export const MOSAIC_BOARD_SIZE = { gentle: 5, medium: 6, harder: 7 } as const;

/** Squares per tile. */
export const MOSAIC_MIN_TILE_CELLS = 3;
export const MOSAIC_MAX_TILE_CELLS = 5;

/** Palette slots a design may use. Renderers map each slot to a theme colour. */
export const MOSAIC_MIN_PALETTE = 3;
export const MOSAIC_MAX_PALETTE = 5;
