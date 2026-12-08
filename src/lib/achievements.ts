import {
  ACHIEVEMENTS,
  METRIC_UNITS,
  NEXT_UP_LIMIT,
  NEXT_UP_TIE_ORDER,
  WELCOME_BACK,
  type AchievementDef,
  type AchievementMetric,
} from '@/config/achievements';

/**
 * Achievements, worked out from the person's own history. Pure functions only: no React,
 * no network, no clock. `scripts/check-achievements.ts` exercises them.
 *
 * Dates are LOCAL dates. A timestamp becomes the calendar day it fell on where the phone
 * is, as 'YYYY-MM-DD', so a guide finished at 11pm counts for that evening and not for
 * the next (UTC) day the way the server's streak view counts it.
 */

/** A point in time as the database returns it (ISO 8601). */
type Timestamp = string;
/** A local calendar day, 'YYYY-MM-DD'. Sorts correctly as a string. */
export type DayKey = string;

export interface AchievementInput {
  /** The points total (`user.moosies`). The only thing that decides a point level. */
  points: number;
  /**
   * The points ledger, used ONLY to put a date on a point level. Null when it could not be
   * read: the levels are still earned, they just carry no date.
   */
  pointEvents: readonly { at: Timestamp; amount: number }[] | null;
  /** When each guide was completed. Activities are not guides and are not in here. */
  guideCompletions: readonly Timestamp[];
  /** When each activity was marked done. */
  smallSteps: readonly Timestamp[];
  /** When each questionnaire was completed. */
  checkIns: readonly Timestamp[];
  /** Every moment that counts as showing up. Reduced to distinct local days. */
  activity: readonly Timestamp[];
}

export interface EarnedAchievement {
  id: string;
  name: string;
  /** The local day it was earned. Null only for a point level whose date is unknown. */
  earnedOn: DayKey | null;
}

export interface NextAchievement {
  id: string;
  name: string;
  metric: AchievementMetric;
  current: number;
  threshold: number;
  remaining: number;
  /** 0 to 1, for the progress bar. */
  fraction: number;
  /** "3 of 5 guides", or "12 more points" for a point level. */
  counter: string;
}

export interface AchievementSummary {
  /** Most recent first; a point level with no date goes last. */
  earned: EarnedAchievement[];
  /** The unearned ones closest to done, at most NEXT_UP_LIMIT. */
  nextUp: NextAchievement[];
}

const MS_PER_DAY = 86_400_000;

function pad(n: number): string {
  return n < 10 ? `0${n}` : String(n);
}

/** The local calendar day a timestamp fell on, or null if it cannot be read as a date. */
export function localDayKey(at: Timestamp): DayKey | null {
  const d = new Date(at);
  if (Number.isNaN(d.getTime())) return null;
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Distinct local days, oldest first. */
export function distinctLocalDays(stamps: readonly Timestamp[]): DayKey[] {
  const days = new Set<DayKey>();
  for (const at of stamps) {
    const key = localDayKey(at);
    if (key !== null) days.add(key);
  }
  return [...days].sort();
}

/** Whole calendar days from `a` to `b`. Counted on the calendar, so a clock change cannot shift it. */
export function daysBetween(a: DayKey, b: DayKey): number {
  return Math.round((dayToUtc(b) - dayToUtc(a)) / MS_PER_DAY);
}

function dayToUtc(key: DayKey): number {
  const [y, m, d] = key.split('-').map(Number);
  return Date.UTC(y ?? 1970, (m ?? 1) - 1, d ?? 1);
}

/** A DayKey as a Date at local midnight, for display. */
export function dayKeyToDate(key: DayKey): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y ?? 1970, (m ?? 1) - 1, d ?? 1);
}

/**
 * The day "Welcome back" was earned: the first day that came `gapDays` or more days after
 * the day before it in the list. Null if there has been no such return.
 */
export function welcomeBackDay(days: readonly DayKey[], gapDays: number): DayKey | null {
  for (let i = 1; i < days.length; i++) {
    const previous = days[i - 1];
    const day = days[i];
    if (previous !== undefined && day !== undefined && daysBetween(previous, day) >= gapDays) {
      return day;
    }
  }
  return null;
}

/** The local day the running points total first reached `threshold`, if the ledger shows it. */
export function dayPointsReached(
  events: readonly { at: Timestamp; amount: number }[],
  threshold: number
): DayKey | null {
  const ordered = [...events].sort((a, b) => Date.parse(a.at) - Date.parse(b.at));
  let total = 0;
  for (const event of ordered) {
    total += event.amount;
    if (total >= threshold) return localDayKey(event.at);
  }
  return null;
}

function unit(metric: AchievementMetric, n: number): string {
  const words = METRIC_UNITS[metric];
  return n === 1 ? words.one : words.many;
}

/** "3 of 5 guides", "0 of 1 guide", or for points "12 more points". */
export function counterText(metric: AchievementMetric, current: number, threshold: number): string {
  if (metric === 'points') {
    const remaining = Math.max(threshold - current, 0);
    return `${remaining.toLocaleString()} more ${unit(metric, remaining)}`;
  }
  return `${current} of ${threshold} ${unit(metric, threshold)}`;
}

/** The quiet line on the path screen: "Next: 2 more guides to Five guides in". */
export function nextLineText(next: NextAchievement): string {
  return `Next: ${next.remaining.toLocaleString()} more ${unit(next.metric, next.remaining)} to ${next.name}`;
}

/** The line on a completion screen, or null when nothing was just earned. */
export function completionLineText(names: readonly string[]): string | null {
  if (names.length === 0) return null;
  if (names.length === 1) return `Achievement: ${names[0]}`;
  return `Achievements: ${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
}

/** What is earned in `after` and was not in `before`, in the order `after` lists it. */
export function newlyEarned(
  before: ReadonlySet<string>,
  after: readonly EarnedAchievement[]
): EarnedAchievement[] {
  return after.filter(a => !before.has(a.id));
}

export function computeAchievements(
  input: AchievementInput,
  defs: readonly AchievementDef[] = ACHIEVEMENTS
): AchievementSummary {
  const days = distinctLocalDays(input.activity);

  // For the counted metrics, the nth entry (oldest first) is the one that reached n.
  const dated: Record<Exclude<AchievementMetric, 'points'>, DayKey[]> = {
    guides: sortedDays(input.guideCompletions),
    smallSteps: sortedDays(input.smallSteps),
    checkIns: sortedDays(input.checkIns),
    days,
  };

  const count = (metric: AchievementMetric): number =>
    metric === 'points' ? Math.max(input.points, 0) : dated[metric].length;

  const earned: (EarnedAchievement & { order: number })[] = [];
  const nextByMetric = new Map<AchievementMetric, NextAchievement>();

  defs.forEach((def, order) => {
    const current = count(def.metric);

    if (current >= def.threshold) {
      const earnedOn =
        def.metric === 'points'
          ? input.pointEvents === null
            ? null
            : dayPointsReached(input.pointEvents, def.threshold)
          : (dated[def.metric][def.threshold - 1] ?? null);
      earned.push({ id: def.id, name: def.name, earnedOn, order });
      return;
    }

    // Only the nearest unearned one of each kind: "Fifteen guides" waits its turn behind
    // "Five guides in".
    const existing = nextByMetric.get(def.metric);
    if (existing && existing.threshold <= def.threshold) return;
    nextByMetric.set(def.metric, {
      id: def.id,
      name: def.name,
      metric: def.metric,
      current,
      threshold: def.threshold,
      remaining: def.threshold - current,
      fraction: def.threshold > 0 ? current / def.threshold : 0,
      counter: counterText(def.metric, current, def.threshold),
    });
  });

  const returned = welcomeBackDay(days, WELCOME_BACK.gapDays);
  if (returned !== null) {
    earned.push({ id: WELCOME_BACK.id, name: WELCOME_BACK.name, earnedOn: returned, order: defs.length });
  }

  earned.sort((a, b) => {
    if (a.earnedOn !== b.earnedOn) {
      if (a.earnedOn === null) return 1;
      if (b.earnedOn === null) return -1;
      return a.earnedOn < b.earnedOn ? 1 : -1;
    }
    return a.order - b.order;
  });

  const tieRank = (metric: AchievementMetric): number => {
    const i = NEXT_UP_TIE_ORDER.indexOf(metric);
    return i === -1 ? NEXT_UP_TIE_ORDER.length : i;
  };

  const nextUp = [...nextByMetric.values()]
    .sort((a, b) => b.fraction - a.fraction || tieRank(a.metric) - tieRank(b.metric))
    .slice(0, NEXT_UP_LIMIT);

  return {
    earned: earned.map(({ id, name, earnedOn }) => ({ id, name, earnedOn })),
    nextUp,
  };
}

/** Local days, oldest first, one per timestamp (repeats kept: two guides in a day are two guides). */
function sortedDays(stamps: readonly Timestamp[]): DayKey[] {
  const keys: DayKey[] = [];
  for (const at of [...stamps].sort((a, b) => Date.parse(a) - Date.parse(b))) {
    const key = localDayKey(at);
    if (key !== null) keys.push(key);
  }
  return keys;
}
