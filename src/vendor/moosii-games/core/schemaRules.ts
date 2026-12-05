import { z } from 'zod';
import { DOMAINS } from './constants';

/** Shared field rules for every game's puzzle validator. */

export const nonEmptyString = z.string().refine((s) => s.trim().length > 0, 'must be a non-empty string');

/**
 * Text shown to players. Rejected (never trimmed) if it starts or ends with whitespace, so the
 * file always holds exactly what appears on screen. Blank strings get only the non-empty error.
 */
export const displayText = nonEmptyString.refine(
  (s) => s.trim().length === 0 || s === s.trim(),
  'must not start or end with whitespace',
);

const BLANK_RUN = /_{2,}/;

/** Display text that also must not contain a "___" style blank. */
export const blankFreeText = displayText.refine(
  (s) => !BLANK_RUN.test(s),
  'use a word instead of a blank — screen readers read underscores aloud',
);

/** A schema-level message for a bad value; a missing value still reads "is required". */
export function requiredOr(message: string) {
  return (issue: { input?: unknown }): string => (issue.input === undefined ? 'is required' : message);
}

export const domainSchema = z.enum(DOMAINS, {
  error: requiredOr(`must be one of ${DOMAINS.map((d) => `"${d}"`).join(', ')}`),
});

/** true only when A and B are mutually assignable. Used to pin zod schemas to documented types. */
export type Exact<A, B> = [A] extends [B] ? ([B] extends [A] ? true : false) : false;

export type ValidationOutcome<T> =
  | { ok: true; puzzle: T }
  | {
      ok: false;
      errors: string[];
      /** Set when the file's major schema_version is newer than this renderer supports. */
      needsAppUpdate?: true;
    };

/** strict: authoring (CMS, backend), unknown fields rejected. tolerant: reading (apps), unknown fields stripped. */
export type ParseMode = 'strict' | 'tolerant';

/** An object schema with the unknown-field behaviour of the mode. Use for every level of a puzzle. */
export function objectFor<S extends z.ZodRawShape>(mode: ParseMode, shape: S): z.ZodObject<S> {
  return (mode === 'strict' ? z.strictObject(shape) : z.object(shape)) as unknown as z.ZodObject<S>;
}

function formatPath(path: PropertyKey[]): string {
  if (path.length === 0) return 'puzzle';
  return path.reduce<string>(
    (out, part) => (typeof part === 'number' ? `${out}[${part}]` : out ? `${out}.${String(part)}` : String(part)),
    '',
  );
}

/** safeParse with our wording for a missing field. Schema-level messages take precedence over this. */
export function safeParseWithMessages<S extends z.ZodType>(schema: S, input: unknown) {
  return schema.safeParse(input, {
    error: (issue) => (issue.code === 'invalid_type' && issue.input === undefined ? 'is required' : undefined),
  });
}

/** The major number of a schema_version: 2, 2.1 and "2.1" are all major 2. Null if it isn't a version. */
function majorVersion(version: unknown): number | null {
  if (typeof version === 'number') return Number.isFinite(version) && version >= 0 ? Math.trunc(version) : null;
  if (typeof version === 'string' && /^\d+(\.\d+)*$/.test(version)) return Number(version.split('.')[0]);
  return null;
}

function isRecord(input: unknown): input is Record<string, unknown> {
  return typeof input === 'object' && input !== null && !Array.isArray(input);
}

export interface SchemaParsers<T> {
  /** The shape rules with unknown fields rejected. No authoring checks. */
  validate: (input: unknown) => ValidationOutcome<T>;
  /** For authoring (CMS, backend): `validate` plus the authoring checks. */
  parseStrict: (input: unknown) => ValidationOutcome<T>;
  /** For reading (apps): unknown fields stripped, known rules enforced, newer majors refused. */
  parseTolerant: (input: unknown) => ValidationOutcome<T>;
}

/** Build one game's parsers from its schema builder, so the two modes can't drift apart. */
export function defineParsers<T>(options: {
  build: (mode: ParseMode) => z.ZodType<T>;
  /** The major schema_version this code supports. */
  version: number;
  /** Rules for new content only, so a stricter rule never breaks an installed app. */
  authoringIssues?: (value: T) => string[];
}): SchemaParsers<T> {
  const strict = options.build('strict');
  const tolerant = options.build('tolerant');

  const validate = (input: unknown): ValidationOutcome<T> => {
    const result = safeParseWithMessages(strict, input);
    if (result.success) return { ok: true, puzzle: result.data };
    // zod 4 skips cross-field rules after an unknown field; the tolerant pass still reports them.
    const errors = formatIssues(result.error);
    const others = safeParseWithMessages(tolerant, input);
    if (!others.success) errors.push(...formatIssues(others.error).filter((line) => !errors.includes(line)));
    return { ok: false, errors };
  };

  return {
    validate,
    parseStrict: (input) => {
      const result = validate(input);
      if (!result.ok) return result;
      const errors = options.authoringIssues?.(result.puzzle) ?? [];
      return errors.length > 0 ? { ok: false, errors } : result;
    },
    parseTolerant: (input) => {
      let candidate = input;
      if (isRecord(input)) {
        const major = majorVersion(input.schema_version);
        if (major !== null && major > options.version) {
          return {
            ok: false,
            needsAppUpdate: true,
            errors: [
              `schema_version: this file is version ${String(input.schema_version)}, but this app only supports version ${options.version}. Update the app to open it.`,
            ],
          };
        }
        // A newer minor of the same major only adds fields, and those get stripped.
        if (major === options.version) candidate = { ...input, schema_version: options.version };
      }
      const result = safeParseWithMessages(tolerant, candidate);
      return result.success ? { ok: true, puzzle: result.data } : { ok: false, errors: formatIssues(result.error) };
    },
  };
}

/** Turn zod issues into readable `path: message` lines. */
export function formatIssues(error: z.ZodError): string[] {
  return error.issues.map((issue) => {
    if (issue.code === 'unrecognized_keys') {
      return `${formatPath(issue.path)}: unknown field(s) ${issue.keys.map((k) => `"${k}"`).join(', ')}`;
    }
    return `${formatPath(issue.path)}: ${issue.message}`;
  });
}
