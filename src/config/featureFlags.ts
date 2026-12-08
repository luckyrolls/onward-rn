// Hard feature flags, read at bundle time (EXPO_PUBLIC_* is inlined by Expo, so restart
// the dev server with --clear after changing one).
//
// All three default ON in this repo, which only ever builds onward. Each env var is kept
// as a kill switch: the literal string 'false' turns that feature off without a code
// change; anything else, or nothing, leaves it on.
//
//  - Free-text updates: on since 2026-12-07 (Mark). The backend still describes its
//    distress and symptom wording as provisional; that wording is the backend's, and this
//    flag is the app-side way to pull the feature.
//  - Take a Moment: on since 2026-12-08 (Mark), for the demo. Its breathing patterns and
//    grounding script are still marked pending clinician review in src/content/moment/.
//  - Games: on since 2026-12-08, with Take a Moment, so the demo shows them without a
//    line in .env.local. Word of the Day's seven words are provisional and not reviewed.
export const featureFlags = {
  // Free-text updates (entry card → sheet → responses / acknowledgement).
  freeformUpdatesEnabled: process.env.EXPO_PUBLIC_FREEFORM_UPDATES_ENABLED !== 'false',
  // The Games tab (Sudoku and Word of the Day from bundled puzzles; no points yet).
  dailyGamesEnabled: process.env.EXPO_PUBLIC_DAILY_GAMES_ENABLED !== 'false',
  // The Moment tab (Take a Moment: breathing, pond, grounding).
  takeAMomentEnabled: process.env.EXPO_PUBLIC_TAKE_A_MOMENT_ENABLED !== 'false',
} as const;
