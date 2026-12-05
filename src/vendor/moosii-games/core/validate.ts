import { z } from 'zod';
import { GAME_ID, GROUP_COUNT, GROUP_ITEM_MAX_LENGTH, ITEMS_PER_GROUP, PUZZLE_SCHEMA_VERSION } from './constants';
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
} from './schemaRules';
import type { GroupsPuzzle } from './types';

const groupSchema = (mode: ParseMode) =>
  objectFor(mode, {
    label: blankFreeText,
    items: z
      .array(displayText)
      .length(ITEMS_PER_GROUP, `must contain exactly ${ITEMS_PER_GROUP} items`),
    difficulty: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4)], {
      error: 'must be 1, 2, 3 or 4',
    }),
    source_lesson_ids: z.array(nonEmptyString),
    needs_specialist_review: z.boolean(),
  });

const puzzleSchema = (mode: ParseMode) =>
  objectFor(mode, {
    schema_version: z.literal(PUZZLE_SCHEMA_VERSION, {
      error: `must be ${PUZZLE_SCHEMA_VERSION}`,
    }),
    game: z.literal(GAME_ID, { error: `must be "${GAME_ID}"` }),
    puzzle_id: nonEmptyString,
    domain: domainSchema,
    title: displayText,
    groups: z.array(groupSchema(mode)).length(GROUP_COUNT, `must contain exactly ${GROUP_COUNT} groups`),
  }).superRefine((puzzle, ctx) => {
    const difficultySeenAt = new Map<number, number>();
    puzzle.groups.forEach((group, groupIndex) => {
      const previous = difficultySeenAt.get(group.difficulty);
      if (previous !== undefined) {
        ctx.addIssue({
          code: 'custom',
          path: ['groups', groupIndex, 'difficulty'],
          message: `difficulty ${group.difficulty} is already used by groups[${previous}]; each difficulty 1-4 must be used once`,
        });
      } else {
        difficultySeenAt.set(group.difficulty, groupIndex);
      }
    });

    // Compare case-insensitively: "Swing" and "swing" would read as the same tile.
    const itemSeenAt = new Map<string, string>();
    puzzle.groups.forEach((group, groupIndex) => {
      group.items.forEach((item, itemIndex) => {
        const key = item.toLowerCase();
        const where = `groups[${groupIndex}].items[${itemIndex}]`;
        const previous = itemSeenAt.get(key);
        if (previous !== undefined) {
          ctx.addIssue({
            code: 'custom',
            path: ['groups', groupIndex, 'items', itemIndex],
            message: `item "${item}" duplicates ${previous}; items must be unique across the whole puzzle`,
          });
        } else {
          itemSeenAt.set(key, where);
        }
      });
    });
  });

// Compile-time guard: the runtime schema and the documented types must describe the same shape.
type Inferred = z.infer<ReturnType<typeof puzzleSchema>>;
const schemaMatchesTypes: Exact<Inferred, GroupsPuzzle> = true;
void schemaMatchesTypes;

export type ValidationResult = ValidationOutcome<GroupsPuzzle>;

/**
 * Rules for new content, as `path: message` lines. They stay out of the shape schema so that
 * tightening one can never stop an installed app from reading a puzzle.
 */
export function groupsAuthoringIssues(puzzle: GroupsPuzzle): string[] {
  return puzzle.groups.flatMap((group, groupIndex) => [
    ...group.items.flatMap((item, itemIndex) => {
      const length = [...item].length;
      return length > GROUP_ITEM_MAX_LENGTH
        ? [`groups[${groupIndex}].items[${itemIndex}]: "${item}" has ${length} characters; a tile holds at most ${GROUP_ITEM_MAX_LENGTH}`]
        : [];
    }),
    ...(group.source_lesson_ids.length === 0
      ? [`groups[${groupIndex}].source_lesson_ids: must name at least one lesson`]
      : []),
  ]);
}

const parsers = defineParsers<GroupsPuzzle>({
  build: puzzleSchema,
  version: PUZZLE_SCHEMA_VERSION,
  authoringIssues: groupsAuthoringIssues,
});

/** The shape rules with unknown fields rejected, without authoring checks. Hosts use parseGroupsStrict or parseGroupsTolerant. */
export const validatePuzzle = parsers.validate;

/** For authoring (CMS, backend). Unknown fields are rejected, and the authoring checks apply. */
export const parseGroupsStrict = parsers.parseStrict;

/** For reading (apps, playground). Unknown fields are stripped; a newer major version is refused. */
export const parseGroupsTolerant = parsers.parseTolerant;

/** Like validatePuzzle, but throws an Error listing every problem. */
export function parsePuzzle(input: unknown): GroupsPuzzle {
  const result = validatePuzzle(input);
  if (!result.ok) throw new Error(`Invalid puzzle:\n- ${result.errors.join('\n- ')}`);
  return result.puzzle;
}
