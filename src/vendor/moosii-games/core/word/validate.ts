import { z } from 'zod';
import {
  blankFreeText,
  defineParsers,
  displayText,
  domainSchema,
  nonEmptyString,
  objectFor,
  type Exact,
  type ParseMode,
  type ValidationOutcome,
} from '../schemaRules';
import { WORD_GAME_ID, WORD_MAX_LENGTH, WORD_MIN_LENGTH, WORD_PUZZLE_SCHEMA_VERSION } from './constants';
import type { WordPuzzle } from './types';

const ANSWER_PATTERN = new RegExp(`^[A-Z]{${WORD_MIN_LENGTH},${WORD_MAX_LENGTH}}$`);

const wordPuzzleSchema = (mode: ParseMode) =>
  objectFor(mode, {
    schema_version: z.literal(WORD_PUZZLE_SCHEMA_VERSION, {
      error: `must be ${WORD_PUZZLE_SCHEMA_VERSION}`,
    }),
    game: z.literal(WORD_GAME_ID, { error: `must be "${WORD_GAME_ID}"` }),
    puzzle_id: nonEmptyString,
    domain: domainSchema,
    title: displayText,
    answer: z
      .string()
      .regex(ANSWER_PATTERN, `must be ${WORD_MIN_LENGTH}-${WORD_MAX_LENGTH} uppercase letters A-Z, nothing else`),
    hint: blankFreeText,
    takeaway: blankFreeText,
    source_lesson_id: nonEmptyString.optional(),
    source_activity_id: nonEmptyString.optional(),
    needs_specialist_review: z.boolean(),
  }).superRefine((puzzle, ctx) => {
    const hasLesson = puzzle.source_lesson_id !== undefined;
    const hasActivity = puzzle.source_activity_id !== undefined;
    if (hasLesson === hasActivity) {
      ctx.addIssue({
        code: 'custom',
        path: [],
        message: `must have exactly one of source_lesson_id or source_activity_id (${hasLesson ? 'both' : 'neither'} given)`,
      });
    }
  });

// Compile-time guard: the runtime schema and the documented types must describe the same shape.
const schemaMatchesTypes: Exact<z.infer<ReturnType<typeof wordPuzzleSchema>>, WordPuzzle> = true;
void schemaMatchesTypes;

export type WordValidationResult = ValidationOutcome<WordPuzzle>;

const parsers = defineParsers<WordPuzzle>({ build: wordPuzzleSchema, version: WORD_PUZZLE_SCHEMA_VERSION });

/** The word puzzle contract with unknown fields rejected. Hosts use parseWordStrict or parseWordTolerant. */
export const validateWordPuzzle = parsers.validate;

/** For authoring (CMS, backend). Unknown fields are rejected. */
export const parseWordStrict = parsers.parseStrict;

/** For reading (apps, playground). Unknown fields are stripped; a newer major version is refused. */
export const parseWordTolerant = parsers.parseTolerant;
