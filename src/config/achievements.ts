/**
 * Achievements: every name and threshold, in one place.
 *
 * PROVISIONAL (Mark, 2026-12-08). Edit the names and numbers here; nothing else in the app
 * spells them out. An `id` is only used inside the app (list keys, and telling "just
 * earned" from "already earned"), so it can be changed too: nothing is stored anywhere.
 *
 * The rules these follow, which matter more than any one threshold:
 *  - nothing ever resets or is taken away;
 *  - days are TOTAL days shown up, never days in a row;
 *  - no comparison with other people;
 *  - the wording is warm and never mentions what was missed.
 *
 * Achievements are worked out in the app from rows the signed-in person can already read.
 * The app awards no points for them and writes nothing.
 */

export type AchievementMetric = 'points' | 'guides' | 'smallSteps' | 'checkIns' | 'days';

export interface AchievementDef {
  id: string;
  metric: AchievementMetric;
  /** Earned once the metric's count reaches this. */
  threshold: number;
  name: string;
}

export const ACHIEVEMENTS: readonly AchievementDef[] = [
  // Point levels, on the points total.
  { id: 'points-10', metric: 'points', threshold: 10, name: 'First steps' },
  { id: 'points-30', metric: 'points', threshold: 30, name: 'Finding your footing' },
  { id: 'points-75', metric: 'points', threshold: 75, name: 'Steady ground' },
  { id: 'points-150', metric: 'points', threshold: 150, name: 'Well on your way' },
  { id: 'points-300', metric: 'points', threshold: 300, name: 'Going strong' },

  // Guides completed.
  { id: 'guides-1', metric: 'guides', threshold: 1, name: 'First guide' },
  { id: 'guides-5', metric: 'guides', threshold: 5, name: 'Five guides in' },
  { id: 'guides-15', metric: 'guides', threshold: 15, name: 'Fifteen guides' },

  // Small steps: activities marked done.
  { id: 'steps-1', metric: 'smallSteps', threshold: 1, name: 'Tried a small step' },
  { id: 'steps-5', metric: 'smallSteps', threshold: 5, name: 'Five small steps' },

  // Check-ins: questionnaires completed.
  { id: 'checkins-1', metric: 'checkIns', threshold: 1, name: 'Checked in' },

  // Days shown up: distinct local dates with at least one completion. A total, not a run.
  { id: 'days-3', metric: 'days', threshold: 3, name: 'Showed up 3 days' },
  { id: 'days-7', metric: 'days', threshold: 7, name: 'Showed up 7 days' },
  { id: 'days-14', metric: 'days', threshold: 14, name: 'Showed up 14 days' },
  { id: 'days-30', metric: 'days', threshold: 30, name: 'Showed up 30 days' },
];

/**
 * Earned once, by the first completion that comes `gapDays` or more days after the one
 * before it. It is never shown under "Next up": there is nothing to count towards, and a
 * counter would be a way of pointing at the time away.
 */
export const WELCOME_BACK = { id: 'welcome-back', name: 'Welcome back', gapDays: 7 } as const;

/** How "3 of 5 guides" and "2 more guides" name what is being counted. */
export const METRIC_UNITS: Record<AchievementMetric, { one: string; many: string }> = {
  points: { one: 'point', many: 'points' },
  guides: { one: 'guide', many: 'guides' },
  smallSteps: { one: 'small step', many: 'small steps' },
  checkIns: { one: 'check-in', many: 'check-ins' },
  days: { one: 'day', many: 'days' },
};

/** "Next up" shows at most this many, the ones closest to done. */
export const NEXT_UP_LIMIT = 3;

/**
 * Which comes first when two are equally close to done. Guides lead, so that someone new
 * sees "First guide" at the top, which is what the empty state promises.
 */
export const NEXT_UP_TIE_ORDER: readonly AchievementMetric[] = [
  'guides',
  'days',
  'points',
  'smallSteps',
  'checkIns',
];

export const ACHIEVEMENTS_EMPTY_TEXT = 'Your first achievement is one guide away.';
