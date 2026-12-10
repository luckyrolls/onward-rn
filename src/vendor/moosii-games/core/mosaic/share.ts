import { MOSAIC_DISPLAY_NAME } from './constants';
import { MOSAIC_DIFFICULTY_LABEL } from './levels';
import type { MosaicPuzzle } from './types';

/** Name, date and difficulty, then "Finished ✓" (or "Done" if revealed). No time, moves or hints. */
export function buildMosaicShareText(puzzle: MosaicPuzzle, outcome: 'solved' | 'revealed'): string {
  return `${MOSAIC_DISPLAY_NAME} ${puzzle.daily_date} ${MOSAIC_DIFFICULTY_LABEL[puzzle.difficulty]}\n${outcome === 'solved' ? 'Finished ✓' : 'Done'}`;
}
