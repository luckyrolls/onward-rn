// Hard feature flags, read at bundle time (EXPO_PUBLIC_* is inlined by Expo, so restart
// the dev server with --clear after changing one).
//
// Games and Take a Moment default OFF: each is on only when its env var is the literal
// string 'true', so a build that does not set it can never reach the gated code.
//
// Free-text updates are the exception and default ON (decision: Mark, 2026-12-07) — this
// repo only ever builds onward, and the onward backend now accepts them. The env var is
// kept as a kill switch: the literal string 'false' turns the feature off without a code
// change. The backend still describes its distress and symptom wording as provisional;
// that wording is the backend's, and this flag is the app-side way to pull the feature.
export const featureFlags = {
  // Free-text updates (entry card → sheet → responses / acknowledgement).
  freeformUpdatesEnabled: process.env.EXPO_PUBLIC_FREEFORM_UPDATES_ENABLED !== 'false',
  // The Games tab (Sudoku from bundled puzzles; no Moosies until the backend serves games).
  dailyGamesEnabled: process.env.EXPO_PUBLIC_DAILY_GAMES_ENABLED === 'true',
  // The Take a Moment tab. Its breathing patterns and grounding script are pending clinician
  // review, so it stays OFF outside internal builds until they are signed off.
  takeAMomentEnabled: process.env.EXPO_PUBLIC_TAKE_A_MOMENT_ENABLED === 'true',
} as const;
