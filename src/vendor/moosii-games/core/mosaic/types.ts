import type {
  MOSAIC_COMPLETION_EVENT_SCHEMA_VERSION,
  MOSAIC_DIFFICULTIES,
  MOSAIC_GAME_ID,
  MOSAIC_PUZZLE_SCHEMA_VERSION,
  MOSAIC_ROTATIONS,
} from './constants';

export type MosaicDifficulty = (typeof MOSAIC_DIFFICULTIES)[number];
export type MosaicRotation = (typeof MOSAIC_ROTATIONS)[number];

/** A [row, column] pair, 0-based. */
export type MosaicCellPair = [number, number];

/** A tile's shape as authored: normalised (top row 0, left column 0), in reading order, 3–5 squares. */
export interface MosaicPiece {
  id: string;
  cells: MosaicCellPair[];
}

/**
 * Where a tile sits. The tile is turned clockwise by `rotation`, then its anchor (the leftmost
 * square of its top row) goes on `row`, `col`.
 */
export interface MosaicPlacement {
  piece_id: string;
  row: number;
  col: number;
  rotation: MosaicRotation;
}

export interface MosaicDesign {
  /** How many palette slots the design uses (3–5). */
  palette_size: number;
  /** Row by row, rows x cols digits, each a palette slot 0..palette_size-1. */
  cells: string;
}

/**
 * A "mosaic" puzzle file: the contract documented in docs/puzzle-schema.md. Shared by everyone in
 * every domain, one per difficulty per date, generated ahead of time and never at runtime.
 */
export interface MosaicPuzzle {
  schema_version: typeof MOSAIC_PUZZLE_SCHEMA_VERSION;
  game: typeof MOSAIC_GAME_ID;
  /** Always "mosaic-<daily_date>-<difficulty>". */
  puzzle_id: string;
  /** YYYY-MM-DD. */
  daily_date: string;
  difficulty: MosaicDifficulty;
  /** gentle 5, medium 6, harder 7; rows always equals cols in v1. */
  rows: number;
  cols: number;
  design: MosaicDesign;
  pieces: MosaicPiece[];
  /** Tiles already in place and locked. Each matches its placement in `solution`. */
  clues: MosaicPlacement[];
  /** One full tiling that uses every tile once. Any other full tiling also counts as solved. */
  solution: MosaicPlacement[];
}

/** Emitted once when a game ends. No points, no time, no move count. */
export interface MosaicCompletionEvent {
  schema_version: typeof MOSAIC_COMPLETION_EVENT_SCHEMA_VERSION;
  game: typeof MOSAIC_GAME_ID;
  puzzle_id: string;
  daily_date: string;
  difficulty: MosaicDifficulty;
  outcome: 'solved' | 'revealed';
  /** Tiles placed by "Show me" (hint level 3). */
  hints_used: number;
  /** "Look here" and "Here's why" views (hint levels 1 and 2). */
  hint_steps_viewed: number;
  completed_local_date: string;
}
