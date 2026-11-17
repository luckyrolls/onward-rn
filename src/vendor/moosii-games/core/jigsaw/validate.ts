import { z } from 'zod';
import {
  defineParsers,
  displayText,
  domainSchema,
  nonEmptyString,
  objectFor,
  requiredOr,
  type Exact,
  type ParseMode,
  type ValidationOutcome,
} from '../schemaRules';
import {
  JIGSAW_GAME_ID,
  JIGSAW_MAX_ASPECT,
  JIGSAW_MIN_ASPECT,
  JIGSAW_MIN_LONG_EDGE_PX,
  JIGSAW_PUZZLE_SCHEMA_VERSION,
} from './constants';
import type { JigsawPuzzle } from './types';

const pixels = z
  .number({ error: requiredOr('must be a whole number of pixels') })
  .int('must be a whole number of pixels')
  .positive('must be greater than 0');

const imageSchema = (mode: ParseMode) =>
  objectFor(mode, {
    src: displayText,
    width: pixels,
    height: pixels,
    alt: displayText,
  }).superRefine((image, ctx) => {
    const aspect = image.width / image.height;
    if (aspect < JIGSAW_MIN_ASPECT || aspect > JIGSAW_MAX_ASPECT) {
      ctx.addIssue({
        code: 'custom',
        message: `aspect ratio (width / height) must be between ${JIGSAW_MIN_ASPECT} and ${JIGSAW_MAX_ASPECT}, got ${aspect.toFixed(2)}`,
      });
    }
    const longEdge = Math.max(image.width, image.height);
    if (longEdge < JIGSAW_MIN_LONG_EDGE_PX) {
      ctx.addIssue({
        code: 'custom',
        message: `the long edge must be at least ${JIGSAW_MIN_LONG_EDGE_PX} px, got ${longEdge}`,
      });
    }
  });

const jigsawPuzzleSchema = (mode: ParseMode) =>
  objectFor(mode, {
    schema_version: z.literal(JIGSAW_PUZZLE_SCHEMA_VERSION, {
      error: `must be ${JIGSAW_PUZZLE_SCHEMA_VERSION}`,
    }),
    game: z.literal(JIGSAW_GAME_ID, { error: `must be "${JIGSAW_GAME_ID}"` }),
    puzzle_id: nonEmptyString,
    domain: domainSchema,
    title: displayText,
    image: imageSchema(mode),
    source_lesson_id: nonEmptyString,
  });

// Compile-time guard: the runtime schema and the documented types must describe the same shape.
const schemaMatchesTypes: Exact<z.infer<ReturnType<typeof jigsawPuzzleSchema>>, JigsawPuzzle> = true;
void schemaMatchesTypes;

export type JigsawValidationResult = ValidationOutcome<JigsawPuzzle>;

const parsers = defineParsers<JigsawPuzzle>({ build: jigsawPuzzleSchema, version: JIGSAW_PUZZLE_SCHEMA_VERSION });

/** The jigsaw puzzle contract with unknown fields rejected. Hosts use parseJigsawStrict or parseJigsawTolerant. */
export const validateJigsawPuzzle = parsers.validate;

/** For authoring (CMS, backend). Unknown fields are rejected. */
export const parseJigsawStrict = parsers.parseStrict;

/** For reading (apps, playground). Unknown fields are stripped; a newer major version is refused. */
export const parseJigsawTolerant = parsers.parseTolerant;
