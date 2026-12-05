import { z } from 'zod';
import { defineParsers, nonEmptyString, objectFor, requiredOr, type Exact, type ParseMode, type ValidationOutcome } from '../schemaRules';
import {
  SUDOKU_COMPLETION_EVENT_SCHEMA_VERSION,
  SUDOKU_DIFFICULTIES,
  SUDOKU_EMPTY,
  SUDOKU_GAME_ID,
  SUDOKU_PUZZLE_SCHEMA_VERSION,
} from './constants';
import { findGridProblem, parseSudokuGrid } from './grid';
import { solveLogically } from './solver';
import type { SudokuCompletionEvent, SudokuCompletionEventV1, SudokuDifficulty, SudokuPuzzle, SudokuSize } from './types';
import { countSudokuSolutions } from './uniqueness';

/** True for a real calendar date written YYYY-MM-DD. */
export function isSudokuDate(text: string): boolean {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text);
  if (!m) return false;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const date = new Date(Date.UTC(y, mo - 1, d));
  return date.getUTCFullYear() === y && date.getUTCMonth() === mo - 1 && date.getUTCDate() === d;
}

export function sudokuPuzzleId(dailyDate: string, difficulty: SudokuDifficulty): string {
  return `sudoku-${dailyDate}-${difficulty}`;
}

/** gentle is always 6x6; medium and harder are always 9x9. */
export function sudokuSizeFor(difficulty: SudokuDifficulty): SudokuSize {
  return difficulty === 'gentle' ? 6 : 9;
}

const schema = (mode: ParseMode) =>
  objectFor(mode, {
    schema_version: z.literal(SUDOKU_PUZZLE_SCHEMA_VERSION, {
      error: `must be ${SUDOKU_PUZZLE_SCHEMA_VERSION}`,
    }),
    game: z.literal(SUDOKU_GAME_ID, { error: `must be "${SUDOKU_GAME_ID}"` }),
    puzzle_id: nonEmptyString,
    daily_date: z.string().refine(isSudokuDate, 'must be a real date written YYYY-MM-DD'),
    difficulty: z.enum(SUDOKU_DIFFICULTIES, {
      error: requiredOr(`must be one of ${SUDOKU_DIFFICULTIES.map((d) => `"${d}"`).join(', ')}`),
    }),
    size: z.union([z.literal(6), z.literal(9)], { error: 'must be 6 or 9' }),
    givens: z.string(),
    solution: z.string(),
  }).superRefine((p, ctx) => {
    const fail = (path: string, message: string) => ctx.addIssue({ code: 'custom', path: [path], message });

    const expectedId = sudokuPuzzleId(p.daily_date, p.difficulty);
    if (p.puzzle_id !== expectedId) fail('puzzle_id', `must be "${expectedId}"`);
    if (p.size !== sudokuSizeFor(p.difficulty)) {
      fail('size', `must be ${sudokuSizeFor(p.difficulty)} for ${p.difficulty} (gentle is 6; medium and harder are 9)`);
      return;
    }

    const cells = p.size * p.size;
    const digits = `1-${p.size}`;
    const givensOk = new RegExp(`^[${digits}${SUDOKU_EMPTY}]{${cells}}$`).test(p.givens);
    const solutionOk = new RegExp(`^[${digits}]{${cells}}$`).test(p.solution);
    if (!givensOk) fail('givens', `must be ${cells} characters: digits ${digits}, or "${SUDOKU_EMPTY}" for empty`);
    if (!solutionOk) fail('solution', `must be ${cells} characters: digits ${digits}`);
    if (!givensOk || !solutionOk) return;

    const solution = parseSudokuGrid(p.solution);
    const problem = findGridProblem(solution, p.size);
    if (problem) {
      fail('solution', `is not a valid grid: ${problem}`);
      return;
    }

    const givens = parseSudokuGrid(p.givens);
    const mismatch = givens.findIndex((d, i) => d !== 0 && d !== solution[i]);
    if (mismatch !== -1) {
      const where = `row ${Math.floor(mismatch / p.size) + 1} column ${(mismatch % p.size) + 1}`;
      fail('givens', `${where} does not match the solution`);
      return;
    }

    if (countSudokuSolutions(givens, p.size, 2) !== 1) {
      fail('givens', 'has more than one solution; a puzzle must have exactly one');
      return;
    }

    if (p.difficulty === 'harder') {
      const logical = solveLogically(givens, p.size);
      if (!logical.solved) fail('givens', 'needs guessing: pairs and pointing/claiming can\'t finish it');
      else if (logical.grade !== 'advanced') fail('givens', 'too easy for harder: singles alone solve it, and harder must need a pair or pointing/claiming step');
    } else if (!solveLogically(givens, p.size, { allowAdvanced: false }).solved) {
      fail('givens', `too hard for ${p.difficulty}: it must be solvable with singles alone, without guessing`);
    }
  });

// Compile-time guard: the runtime schema and the documented types must describe the same shape.
const schemaMatchesTypes: Exact<z.infer<ReturnType<typeof schema>>, SudokuPuzzle> = true;
void schemaMatchesTypes;

export type SudokuValidationResult = ValidationOutcome<SudokuPuzzle>;

const parsers = defineParsers<SudokuPuzzle>({ build: schema, version: SUDOKU_PUZZLE_SCHEMA_VERSION });

/** The contract, including uniqueness and grade, with unknown fields rejected. Hosts use parseSudokuStrict or parseSudokuTolerant. */
export const validateSudokuPuzzle = parsers.validate;

/** For authoring (CMS, backend). Unknown fields are rejected. */
export const parseSudokuStrict = parsers.parseStrict;

/** For reading (apps, playground). Unknown fields are stripped; a newer major version is refused. */
export const parseSudokuTolerant = parsers.parseTolerant;

// ---------- Completion event ----------

const count = z
  .number({ error: requiredOr('must be a whole number, 0 or more') })
  .int('must be a whole number, 0 or more')
  .min(0, 'must be a whole number, 0 or more');

const date = z.string().refine(isSudokuDate, 'must be a real date written YYYY-MM-DD');

const eventFields = {
  game: z.literal(SUDOKU_GAME_ID, { error: `must be "${SUDOKU_GAME_ID}"` }),
  puzzle_id: nonEmptyString,
  daily_date: date,
  difficulty: z.enum(SUDOKU_DIFFICULTIES, {
    error: requiredOr(`must be one of ${SUDOKU_DIFFICULTIES.map((d) => `"${d}"`).join(', ')}`),
  }),
  size: z.union([z.literal(6), z.literal(9)], { error: 'must be 6 or 9' }),
  outcome: z.enum(['solved', 'revealed'], { error: requiredOr('must be "solved" or "revealed"') }),
  hints_used: count,
  used_notes: z.boolean(),
  completed_local_date: date,
};

const eventV2 = (mode: ParseMode) =>
  objectFor(mode, {
    schema_version: z.literal(SUDOKU_COMPLETION_EVENT_SCHEMA_VERSION, { error: `must be ${SUDOKU_COMPLETION_EVENT_SCHEMA_VERSION}` }),
    ...eventFields,
    hint_steps_viewed: count,
  });

const eventV1 = (mode: ParseMode) => objectFor(mode, { schema_version: z.literal(1, { error: 'must be 1' }), ...eventFields });

const eventMatchesTypes: Exact<z.infer<ReturnType<typeof eventV2>>, SudokuCompletionEvent> = true;
const eventV1MatchesTypes: Exact<z.infer<ReturnType<typeof eventV1>>, SudokuCompletionEventV1> = true;
void eventMatchesTypes;
void eventV1MatchesTypes;

/** Either event version; a reader can tell them apart by `schema_version`. */
export type AnySudokuCompletionEvent = SudokuCompletionEvent | SudokuCompletionEventV1;

const eventParsers = defineParsers<AnySudokuCompletionEvent>({
  // Strict is what this app emits now. Tolerant also reads version 1, from apps not yet updated.
  build: (mode) =>
    (mode === 'strict' ? eventV2(mode) : z.discriminatedUnion('schema_version', [eventV2(mode), eventV1(mode)])) as z.ZodType<AnySudokuCompletionEvent>,
  version: SUDOKU_COMPLETION_EVENT_SCHEMA_VERSION,
});

/** The current event (version 2) only, unknown fields rejected. */
export const parseSudokuCompletionEventStrict = eventParsers.parseStrict;

/**
 * For whoever receives events (the backend): reads version 2 and the older version 1 (which has no
 * hint_steps_viewed), strips unknown fields, and refuses a newer major version.
 */
export const parseSudokuCompletionEventTolerant = eventParsers.parseTolerant;
