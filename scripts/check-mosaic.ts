/**
 * Checks the bundled Mosaic puzzles (src/content/mosaic-puzzles.json) against the vendored
 * engine and against this app's tile colours. Exits 1 if anything fails.
 *
 *   npx --yes tsx scripts/check-mosaic.ts
 *
 * `tsx` is fetched for the run and is not a dependency. Run it after regenerating the puzzles,
 * after syncing the games code, and after changing src/lib/mosaicColours.ts.
 */
import {
  MOSAIC_DIFFICULTIES,
  MOSAIC_MIN_TONE_GAP,
  mosaicTooCloseSlots,
  parseMosaicTolerant,
  type MosaicPuzzle,
} from '@/vendor/moosii-games/core';
import bundled from '@/content/mosaic-puzzles.json';
import { MOSAIC_SLOT_COLOURS, MOSAIC_SLOT_COLOUR_TONES } from '@/lib/mosaicColours';

const problems: string[] = [];

const puzzles: MosaicPuzzle[] = [];
for (const raw of bundled as unknown[]) {
  const parsed = parseMosaicTolerant(raw);
  if (parsed.ok) puzzles.push(parsed.puzzle);
  else problems.push(`rejected by the parser: ${String((raw as { puzzle_id?: unknown }).puzzle_id)}: ${parsed.errors.join('; ')}`);
}

// Three levels for every date, with no gap in the run of dates.
const dates = [...new Set(puzzles.map((p) => p.daily_date))].sort();
for (const date of dates) {
  for (const level of MOSAIC_DIFFICULTIES) {
    if (!puzzles.some((p) => p.puzzle_id === `mosaic-${date}-${level}`)) problems.push(`missing: ${date} ${level}`);
  }
}
const dayNumber = (date: string) => Date.parse(`${date}T00:00:00Z`) / 86_400_000;
for (let i = 1; i < dates.length; i++) {
  const [previous, date] = [dates[i - 1], dates[i]];
  if (previous && date && dayNumber(date) - dayNumber(previous) !== 1) problems.push(`gap in dates: ${previous} to ${date}`);
}

// No two slots that touch in any design may be closer in lightness than the engine allows,
// in the colours this app actually draws them in.
const closest = new Map<string, number>();
for (const puzzle of puzzles) {
  for (const [a, b] of mosaicTooCloseSlots(puzzle.design.cells, puzzle.cols, MOSAIC_SLOT_COLOUR_TONES)) {
    problems.push(`${puzzle.puzzle_id}: slots ${a} and ${b} touch and are too close in tone`);
  }
}
for (let a = 0; a < MOSAIC_SLOT_COLOUR_TONES.length; a++) {
  for (let b = a + 1; b < MOSAIC_SLOT_COLOUR_TONES.length; b++) {
    closest.set(`${a}-${b}`, Math.abs((MOSAIC_SLOT_COLOUR_TONES[a] ?? 0) - (MOSAIC_SLOT_COLOUR_TONES[b] ?? 0)));
  }
}
const smallest = [...closest.entries()].sort((x, y) => x[1] - y[1])[0];
if (smallest && smallest[1] < MOSAIC_MIN_TONE_GAP) {
  problems.push(`slots ${smallest[0]} are ${smallest[1].toFixed(1)} apart in tone; the least allowed is ${MOSAIC_MIN_TONE_GAP}`);
}

console.log(`puzzles: ${puzzles.length} accepted of ${(bundled as unknown[]).length}; ${dates.length} dates, ${dates[0]} to ${dates[dates.length - 1]}`);
console.log(`board sizes: ${MOSAIC_DIFFICULTIES.map((d) => `${d} ${[...new Set(puzzles.filter((p) => p.difficulty === d).map((p) => `${p.rows}x${p.cols}`))].join('/')}`).join(', ')}`);
console.log(`slot colours: ${MOSAIC_SLOT_COLOURS.map((colour, i) => `${i} ${colour} tone ${(MOSAIC_SLOT_COLOUR_TONES[i] ?? 0).toFixed(1)}`).join(' | ')}`);
console.log(`smallest tone gap between any two slots: ${smallest ? `${smallest[1].toFixed(1)} (slots ${smallest[0]})` : 'n/a'}; least allowed ${MOSAIC_MIN_TONE_GAP}`);
for (const problem of problems) console.error(`FAIL ${problem}`);
console.log(problems.length === 0 ? 'ok' : `${problems.length} problem(s)`);
process.exit(problems.length === 0 ? 0 : 1);
