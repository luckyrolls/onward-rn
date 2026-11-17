import { z } from 'zod';
import { blankFreeText, defineParsers, objectFor, type Exact, type ParseMode } from '../schemaRules';
import { toMomentValidation, type MomentValidation } from './clock';

/** The 5-4-3-2-1 order. Steps must use these counts, in this order. */
export const GROUNDING_COUNTS = [5, 4, 3, 2, 1] as const;

export interface GroundingStep {
  count: number;
  /** Short heading, e.g. "Things you can see". */
  heading: string;
  /** One calm sentence or two. */
  prompt: string;
}

/** A grounding script config file (clinician-owned). */
export interface GroundingScript {
  schema_version: 1;
  kind: 'grounding_script';
  title: string;
  steps: GroundingStep[];
}

const stepSchema = (mode: ParseMode) =>
  objectFor(mode, {
    count: z.number().int(),
    heading: blankFreeText,
    prompt: blankFreeText,
  });

const scriptSchema = (mode: ParseMode) =>
  objectFor(mode, {
    schema_version: z.literal(1, { error: 'must be 1' }),
    kind: z.literal('grounding_script', { error: 'must be "grounding_script"' }),
    title: blankFreeText,
    steps: z.array(stepSchema(mode)).length(GROUNDING_COUNTS.length, `must contain exactly ${GROUNDING_COUNTS.length} steps`),
  }).superRefine((script, ctx) => {
    script.steps.forEach((step, i) => {
      const expected = GROUNDING_COUNTS[i];
      if (expected !== undefined && step.count !== expected) {
        ctx.addIssue({
          code: 'custom',
          path: ['steps', i, 'count'],
          message: `must be ${expected} (steps go ${GROUNDING_COUNTS.join('-')})`,
        });
      }
    });
  });

const scriptMatches: Exact<z.infer<ReturnType<typeof scriptSchema>>, GroundingScript> = true;
void scriptMatches;

const parsers = defineParsers<GroundingScript>({ build: scriptSchema, version: 1 });

/** The script contract with unknown fields rejected. Hosts use the strict or tolerant parser below. */
export function validateGroundingScript(input: unknown): MomentValidation<GroundingScript> {
  return toMomentValidation(parsers.validate(input));
}

/** For authoring (clinician config tools). Unknown fields are rejected. */
export function parseGroundingScriptStrict(input: unknown): MomentValidation<GroundingScript> {
  return toMomentValidation(parsers.parseStrict(input));
}

/** For reading (apps, playground). Unknown fields are stripped; a newer major version is refused. */
export function parseGroundingScriptTolerant(input: unknown): MomentValidation<GroundingScript> {
  return toMomentValidation(parsers.parseTolerant(input));
}

/** Which step is on screen. There is deliberately no "done" state: the last step just stays. */
export interface GroundingState {
  index: number;
  total: number;
}

export type GroundingAction = { type: 'next' } | { type: 'back' } | { type: 'restart' };

export function createGroundingState(script: GroundingScript): GroundingState {
  return { index: 0, total: script.steps.length };
}

export function groundingReducer(state: GroundingState, action: GroundingAction): GroundingState {
  switch (action.type) {
    case 'next':
      return state.index >= state.total - 1 ? state : { ...state, index: state.index + 1 };
    case 'back':
      return state.index === 0 ? state : { ...state, index: state.index - 1 };
    case 'restart':
      return state.index === 0 ? state : { ...state, index: 0 };
  }
}
