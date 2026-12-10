import { z } from 'zod';
import { isCalendarDate } from '../date';
import { defineParsers, nonEmptyString, objectFor, requiredOr, type Exact, type ParseMode, type ValidationOutcome } from '../schemaRules';
import {
  MOSAIC_BOARD_SIZE,
  MOSAIC_COMPLETION_EVENT_SCHEMA_VERSION,
  MOSAIC_DIFFICULTIES,
  MOSAIC_GAME_ID,
  MOSAIC_MAX_PALETTE,
  MOSAIC_MAX_TILE_CELLS,
  MOSAIC_MIN_PALETTE,
  MOSAIC_MIN_TILE_CELLS,
  MOSAIC_PUZZLE_SCHEMA_VERSION,
} from './constants';
import { isMosaicShapeConnected, mosaicPlacedCells, mosaicReadingOrder, mosaicShapeKey } from './shape';
import type { MosaicCompletionEvent, MosaicDifficulty, MosaicPiece, MosaicPlacement, MosaicPuzzle } from './types';

export function mosaicPuzzleId(dailyDate: string, difficulty: MosaicDifficulty): string {
  return `mosaic-${dailyDate}-${difficulty}`;
}

/** Squares as written, in reading order, without shifting them. */
function cellsKey(cells: readonly [number, number][]): string {
  return mosaicReadingOrder(cells)
    .map(([r, c]) => `${r},${c}`)
    .join(';');
}

const date = z.string().refine(isCalendarDate, 'must be a real date written YYYY-MM-DD');
const difficulty = z.enum(MOSAIC_DIFFICULTIES, {
  error: requiredOr(`must be one of ${MOSAIC_DIFFICULTIES.map((d) => `"${d}"`).join(', ')}`),
});
const whole = z.number({ error: requiredOr('must be a whole number') }).int('must be a whole number');
const rotation = z.union([z.literal(0), z.literal(90), z.literal(180), z.literal(270)], { error: 'must be 0, 90, 180 or 270' });

const placement = (mode: ParseMode) =>
  objectFor(mode, {
    piece_id: nonEmptyString,
    row: whole,
    col: whole,
    rotation,
  });

/**
 * Checks a list of placements against the board: every tile known and used at most once, every
 * square on the board, no overlaps. Returns the covered squares (index → tile id) and the problems.
 */
function checkPlacements(
  list: readonly MosaicPlacement[],
  pieces: ReadonlyMap<string, MosaicPiece>,
  rows: number,
  cols: number,
): { cover: Map<number, string>; problems: { at: number; message: string }[] } {
  const cover = new Map<number, string>();
  const problems: { at: number; message: string }[] = [];
  const used = new Set<string>();
  list.forEach((p, at) => {
    const piece = pieces.get(p.piece_id);
    if (!piece) return problems.push({ at, message: `piece_id "${p.piece_id}" is not one of the pieces` });
    if (used.has(p.piece_id)) return problems.push({ at, message: `piece "${p.piece_id}" is placed more than once` });
    used.add(p.piece_id);
    const squares = mosaicPlacedCells(piece.cells, p);
    if (squares.some(([r, c]) => r < 0 || r >= rows || c < 0 || c >= cols)) return problems.push({ at, message: `piece "${p.piece_id}" goes off the board` });
    for (const [r, c] of squares) {
      const other = cover.get(r * cols + c);
      if (other !== undefined) return problems.push({ at, message: `piece "${p.piece_id}" overlaps piece "${other}" at row ${r + 1} column ${c + 1}` });
    }
    for (const [r, c] of squares) cover.set(r * cols + c, p.piece_id);
    return undefined;
  });
  return { cover, problems };
}

const schema = (mode: ParseMode) =>
  objectFor(mode, {
    schema_version: z.literal(MOSAIC_PUZZLE_SCHEMA_VERSION, { error: `must be ${MOSAIC_PUZZLE_SCHEMA_VERSION}` }),
    game: z.literal(MOSAIC_GAME_ID, { error: `must be "${MOSAIC_GAME_ID}"` }),
    puzzle_id: nonEmptyString,
    daily_date: date,
    difficulty,
    rows: whole,
    cols: whole,
    design: objectFor(mode, {
      palette_size: whole
        .min(MOSAIC_MIN_PALETTE, `must be ${MOSAIC_MIN_PALETTE} to ${MOSAIC_MAX_PALETTE}`)
        .max(MOSAIC_MAX_PALETTE, `must be ${MOSAIC_MIN_PALETTE} to ${MOSAIC_MAX_PALETTE}`),
      cells: z.string(),
    }),
    pieces: z
      .array(
        objectFor(mode, {
          id: nonEmptyString,
          cells: z.array(z.tuple([whole, whole])),
        }),
      )
      .min(1, 'must list at least one piece'),
    clues: z.array(placement(mode)),
    solution: z.array(placement(mode)),
  }).superRefine((p, ctx) => {
    const fail = (path: (string | number)[], message: string) => ctx.addIssue({ code: 'custom', path, message });

    const expectedId = mosaicPuzzleId(p.daily_date, p.difficulty);
    if (p.puzzle_id !== expectedId) fail(['puzzle_id'], `must be "${expectedId}"`);
    const size = MOSAIC_BOARD_SIZE[p.difficulty];
    if (p.rows !== size || p.cols !== size) {
      fail(['rows'], `rows and cols must both be ${size} for ${p.difficulty} (gentle 5, medium 6, harder 7)`);
      return;
    }
    const area = p.rows * p.cols;

    const slots = `0-${p.design.palette_size - 1}`;
    if (!new RegExp(`^[${slots}]{${area}}$`).test(p.design.cells)) {
      fail(['design', 'cells'], `must be ${area} characters (rows x cols), each a palette slot ${slots}`);
    }

    // Pieces: unique ids, 3–5 squares, normalised, connected.
    let piecesOk = true;
    const byId = new Map<string, MosaicPiece>();
    p.pieces.forEach((piece, i) => {
      const bad = (message: string) => {
        piecesOk = false;
        fail(['pieces', i, 'cells'], message);
      };
      if (byId.has(piece.id)) {
        piecesOk = false;
        fail(['pieces', i, 'id'], `"${piece.id}" is used by more than one piece`);
      }
      byId.set(piece.id, piece);
      const n = piece.cells.length;
      if (n < MOSAIC_MIN_TILE_CELLS || n > MOSAIC_MAX_TILE_CELLS) return bad(`must have ${MOSAIC_MIN_TILE_CELLS} to ${MOSAIC_MAX_TILE_CELLS} squares, not ${n}`);
      if (new Set(piece.cells.map(([r, c]) => `${r},${c}`)).size !== n) return bad('lists a square more than once');
      if (mosaicShapeKey(piece.cells) !== piece.cells.map(([r, c]) => `${r},${c}`).join(';')) {
        return bad('must be normalised: top row 0, left column 0, squares in reading order');
      }
      if (!isMosaicShapeConnected(piece.cells)) return bad('must be one connected shape (squares joined by their sides)');
      return undefined;
    });
    if (!piecesOk) return;

    const total = p.pieces.reduce((sum, piece) => sum + piece.cells.length, 0);
    if (total !== area) {
      fail(['pieces'], `cover ${total} squares, but the board has ${area} (${p.rows} x ${p.cols})`);
      return;
    }

    // Solution: every piece exactly once, together covering the board.
    const solved = checkPlacements(p.solution, byId, p.rows, p.cols);
    for (const problem of solved.problems) fail(['solution', problem.at], problem.message);
    if (solved.problems.length) return;
    const missing = p.pieces.filter((piece) => !p.solution.some((s) => s.piece_id === piece.id));
    if (missing.length) {
      fail(['solution'], `must place every piece; missing ${missing.map((m) => `"${m.id}"`).join(', ')}`);
      return;
    }

    // Clues: a subset of the solution, leaving at least one tile to place.
    const clued = checkPlacements(p.clues, byId, p.rows, p.cols);
    for (const problem of clued.problems) fail(['clues', problem.at], problem.message);
    if (clued.problems.length) return;
    p.clues.forEach((clue, i) => {
      const piece = byId.get(clue.piece_id) as MosaicPiece;
      const answer = p.solution.find((s) => s.piece_id === clue.piece_id) as MosaicPlacement;
      if (cellsKey(mosaicPlacedCells(piece.cells, clue)) !== cellsKey(mosaicPlacedCells(piece.cells, answer))) {
        fail(['clues', i], `piece "${clue.piece_id}" must sit where the solution puts it`);
      }
    });
    if (p.clues.length >= p.pieces.length) fail(['clues'], 'must leave at least one piece for the player to place');
  });

// Compile-time guard: the runtime schema and the documented types must describe the same shape.
const schemaMatchesTypes: Exact<z.infer<ReturnType<typeof schema>>, MosaicPuzzle> = true;
void schemaMatchesTypes;

export type MosaicValidationResult = ValidationOutcome<MosaicPuzzle>;

/** For new content only: every palette slot the design declares is used. */
function authoringIssues(p: MosaicPuzzle): string[] {
  const unused = Array.from({ length: p.design.palette_size }, (_, slot) => slot).filter((slot) => !p.design.cells.includes(String(slot)));
  return unused.length ? [`design.cells: palette slot ${unused.join(', ')} is never used; lower palette_size or use it`] : [];
}

const parsers = defineParsers<MosaicPuzzle>({ build: schema, version: MOSAIC_PUZZLE_SCHEMA_VERSION, authoringIssues });

/** The shape rules with unknown fields rejected. Hosts use parseMosaicStrict or parseMosaicTolerant. */
export const validateMosaicPuzzle = parsers.validate;

/** For authoring (CMS, backend, the generator). Unknown fields are rejected. */
export const parseMosaicStrict = parsers.parseStrict;

/** For reading (apps, playground). Unknown fields are stripped; a newer major version is refused. */
export const parseMosaicTolerant = parsers.parseTolerant;

// ---------- Completion event ----------

const count = z
  .number({ error: requiredOr('must be a whole number, 0 or more') })
  .int('must be a whole number, 0 or more')
  .min(0, 'must be a whole number, 0 or more');

const event = (mode: ParseMode) =>
  objectFor(mode, {
    schema_version: z.literal(MOSAIC_COMPLETION_EVENT_SCHEMA_VERSION, { error: `must be ${MOSAIC_COMPLETION_EVENT_SCHEMA_VERSION}` }),
    game: z.literal(MOSAIC_GAME_ID, { error: `must be "${MOSAIC_GAME_ID}"` }),
    puzzle_id: nonEmptyString,
    daily_date: date,
    difficulty,
    outcome: z.enum(['solved', 'revealed'], { error: requiredOr('must be "solved" or "revealed"') }),
    hints_used: count,
    hint_steps_viewed: count,
    completed_local_date: date,
  });

const eventMatchesTypes: Exact<z.infer<ReturnType<typeof event>>, MosaicCompletionEvent> = true;
void eventMatchesTypes;

const eventParsers = defineParsers<MosaicCompletionEvent>({ build: event, version: MOSAIC_COMPLETION_EVENT_SCHEMA_VERSION });

/** The event as this app emits it, unknown fields rejected. */
export const parseMosaicCompletionEventStrict = eventParsers.parseStrict;

/** For whoever receives events (the backend): unknown fields stripped, a newer major refused. */
export const parseMosaicCompletionEventTolerant = eventParsers.parseTolerant;
