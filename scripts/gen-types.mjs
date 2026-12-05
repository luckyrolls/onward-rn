import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, mkdtempSync, rmSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

// npm run gen:types
//
// Regenerates src/types/database.types.ts from the MOOSII schema. Mirrors
// moosii-cms-backend's scripts/genTypes.ts deliberately: both repos generate from the same
// database, so the two files should only ever differ where the repos genuinely differ. Four
// things this does that a one-line pipeline cannot, each one a trap already hit for real:
//
//  1. NEVER REDIRECTS ONTO THE REAL FILE. `cmd > src/types/database.types.ts` truncates the
//     file BEFORE the command runs, so a failed generation leaves nothing behind. Everything
//     happens in a temp dir; the target is replaced only after the output passes the checks.
//  2. FORMATS. The Supabase CLI stopped formatting its own output — it emits one enormous
//     line per block and prints "format it with oxfmt". Unformatted, the file is unreviewable
//     and every future schema change is an unreadable diff. oxfmt is pinned EXACTLY in
//     devDependencies, and to the same version the backend pins, because a formatter bump
//     would silently reformat all 7k lines and bury the schema change inside the noise.
//  3. WRITES CRLF. The committed file is CRLF (core.autocrlf=true, index LF / worktree CRLF);
//     the CLI and oxfmt both emit LF.
//  4. KEEPS THE CREDENTIAL OUT OF THE REPO AND OUT OF THE LOG. MOOSII_DB_URL carries the
//     database password, so it is never echoed and never written anywhere.
//
// The Supabase CLI is pinned too: `gen types` output is schema-derived, but the surrounding
// helper types have changed shape between versions, and an unpinned `@latest` turns an
// unrelated release into a 4000-line diff on someone else's branch.
//
// MOOSII_DB_URL comes from the environment or from .env.local (gitignored). Read-only:
// `gen types` only queries catalogs. The --project-id path would need a SUPABASE_ACCESS_TOKEN,
// which this repo deliberately does not store either.

const SUPABASE_CLI = 'supabase@3.1.0';
const TARGET = 'src/types/database.types.ts';

// The output must contain these, or something went wrong in a way a diff would not make
// obvious (an error page, an empty schema, the wrong database).
const MUST_CONTAIN = ['export type Database', 'public: {', 'lessons: {', 'user: {'];
const MIN_BYTES = 200_000;

function fail(msg) {
  console.error(`gen:types: ${msg}`);
  process.exit(1);
}

/** Minimal .env.local reader — this repo has no dotenv, and one formatter is dependency enough. */
function fromEnvLocal(key) {
  if (!existsSync('.env.local')) return undefined;
  for (const line of readFileSync('.env.local', 'utf8').split(/\r?\n/)) {
    const m = /^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/.exec(line);
    if (m && m[1] === key) return m[2].trim().replace(/^(['"])(.*)\1$/, '$2');
  }
  return undefined;
}

const dbUrl = process.env.MOOSII_DB_URL || fromEnvLocal('MOOSII_DB_URL');
if (!dbUrl) fail('MOOSII_DB_URL is not set (environment or .env.local)');

const work = mkdtempSync(join(tmpdir(), 'gen-types-'));
const raw = join(work, 'database.types.ts');

try {
  console.log(`gen:types: generating with ${SUPABASE_CLI} (read-only) ...`);
  const generated = execFileSync(
    'npx',
    ['--yes', SUPABASE_CLI, 'gen', 'types', 'typescript', '--db-url', dbUrl],
    { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, stdio: ['ignore', 'pipe', 'inherit'], shell: true }
  );

  for (const needle of MUST_CONTAIN) {
    if (!generated.includes(needle)) {
      fail(`generated output is missing ${JSON.stringify(needle)} — not written`);
    }
  }
  writeFileSync(raw, generated, 'utf8');

  console.log('gen:types: formatting with oxfmt ...');
  execFileSync('npx', ['oxfmt', raw], { stdio: 'inherit', shell: true });

  const formatted = readFileSync(raw, 'utf8');
  const bytes = Buffer.byteLength(formatted);
  if (bytes < MIN_BYTES) {
    fail(`formatted output is only ${bytes} bytes — refusing to replace ${TARGET}`);
  }
  for (const needle of MUST_CONTAIN) {
    if (!formatted.includes(needle)) {
      fail(`formatted output is missing ${JSON.stringify(needle)} — not written`);
    }
  }

  // CRLF, to match the committed file.
  writeFileSync(TARGET, formatted.replace(/\r?\n/g, '\r\n'), 'utf8');
  console.log(`gen:types: wrote ${TARGET} (${bytes} bytes, CRLF)`);
  console.log('gen:types: now run `npx tsc --noEmit` and read the diff.');
} finally {
  rmSync(work, { recursive: true, force: true });
}
