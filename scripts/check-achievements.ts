/**
 * Checks the pure achievement functions (src/lib/achievements.ts). The repo has no test
 * runner, so this is a plain script that exits 1 on the first failed expectation set.
 *
 *   npx --yes tsx scripts/check-achievements.ts
 *
 * `tsx` is fetched for the run and is not a dependency. Every timestamp is built from
 * LOCAL date parts, so the checks hold in whatever time zone the script runs in.
 */
import { ACHIEVEMENTS, WELCOME_BACK } from '@/config/achievements';
import {
  completionLineText,
  computeAchievements,
  counterText,
  daysBetween,
  dayPointsReached,
  distinctLocalDays,
  localDayKey,
  newlyEarned,
  nextLineText,
  welcomeBackDay,
  type AchievementInput,
} from '@/lib/achievements';

let failed = 0;
let passed = 0;

function check(name: string, actual: unknown, expected: unknown): void {
  const a = JSON.stringify(actual);
  const e = JSON.stringify(expected);
  if (a === e) {
    passed++;
    return;
  }
  failed++;
  console.error(`FAIL ${name}\n  expected ${e}\n  actual   ${a}`);
}

/** A timestamp at a local date and time, as the database would return it (UTC ISO). */
const at = (y: number, m: number, d: number, h = 12, min = 0): string =>
  new Date(y, m - 1, d, h, min).toISOString();

const none: AchievementInput = {
  points: 0,
  pointEvents: [],
  guideCompletions: [],
  smallSteps: [],
  checkIns: [],
  activity: [],
};

const ids = (list: readonly { id: string }[]): string[] => list.map(a => a.id);

// --- local days -----------------------------------------------------------------------
check('local day: late evening stays on its own day', localDayKey(at(2026, 12, 8, 23, 30)), '2026-12-08');
check('local day: just after midnight is the next day', localDayKey(at(2026, 12, 9, 0, 5)), '2026-12-09');
check('local day: unreadable timestamp', localDayKey('not a date'), null);
check(
  'distinct days: three completions on two days',
  distinctLocalDays([at(2026, 12, 8, 23, 59), at(2026, 12, 8, 7), at(2026, 12, 9, 0, 1)]),
  ['2026-12-08', '2026-12-09']
);
check('distinct days: sorted oldest first', distinctLocalDays([at(2026, 12, 9), at(2026, 11, 30)]), [
  '2026-11-30',
  '2026-12-09',
]);
check('days between: across a month end', daysBetween('2026-11-28', '2026-12-05'), 7);
check('days between: across a clock change (US, 1 Nov 2026)', daysBetween('2026-10-30', '2026-11-06'), 7);
check('days between: across a year end', daysBetween('2026-12-30', '2027-01-02'), 3);

// --- welcome back -----------------------------------------------------------------------
check('welcome back: six days is not a gap', welcomeBackDay(['2026-12-01', '2026-12-07'], 7), null);
check('welcome back: seven days is', welcomeBackDay(['2026-12-01', '2026-12-08'], 7), '2026-12-08');
check(
  'welcome back: the FIRST return is the date, later ones change nothing',
  welcomeBackDay(['2026-09-01', '2026-09-20', '2026-09-21', '2026-12-08'], 7),
  '2026-09-20'
);
check('welcome back: one day of history', welcomeBackDay(['2026-12-08'], 7), null);
check('welcome back: no history', welcomeBackDay([], 7), null);

// --- thresholds ---------------------------------------------------------------------------
{
  const s = computeAchievements(none);
  check('new user: nothing earned', s.earned, []);
  check('new user: next up leads with the first guide', ids(s.nextUp), ['guides-1', 'days-3', 'points-10']);
  check('new user: counters', s.nextUp.map(n => n.counter), ['0 of 1 guide', '0 of 3 days', '10 more points']);
  check('new user: path line', s.nextUp[0] && nextLineText(s.nextUp[0]), 'Next: 1 more guide to First guide');
}
{
  // One guide short of "Five guides in", and one point short of "First steps".
  const guides = [1, 2, 3, 4].map(d => at(2026, 12, d));
  const s = computeAchievements({ ...none, points: 9, guideCompletions: guides, activity: guides });
  check('4 guides, 9 points: earned', ids(s.earned).sort(), ['days-3', 'guides-1']);
  check('4 guides: first guide dated by the 1st completion', s.earned.find(a => a.id === 'guides-1')?.earnedOn, '2026-12-01');
  check('4 guides: 3 days dated by the 3rd day', s.earned.find(a => a.id === 'days-3')?.earnedOn, '2026-12-03');
  check('4 guides: next up, closest first', ids(s.nextUp), ['points-10', 'guides-5', 'days-7']);
  check('4 guides: counters', s.nextUp.map(n => n.counter), ['1 more point', '4 of 5 guides', '4 of 7 days']);
  check('4 guides: path line', s.nextUp[0] && nextLineText(s.nextUp[0]), 'Next: 1 more point to First steps');
}
{
  // Exactly on the thresholds.
  const guides = [1, 2, 3, 4, 5].map(d => at(2026, 12, d));
  const s = computeAchievements({ ...none, points: 10, guideCompletions: guides, activity: guides });
  check('5 guides, 10 points: earned', ids(s.earned).sort(), ['days-3', 'guides-1', 'guides-5', 'points-10']);
  check('5 guides: fifth dated by the 5th completion', s.earned.find(a => a.id === 'guides-5')?.earnedOn, '2026-12-05');
  check('5 guides: next guide target is fifteen', s.nextUp.find(n => n.metric === 'guides')?.id, 'guides-15');
  check('5 guides: next points target is 30', s.nextUp.find(n => n.metric === 'points')?.counter, '20 more points');
}
{
  // Five guides on ONE day: five guides, one day shown up.
  const guides = [8, 9, 10, 11, 12].map(h => at(2026, 12, 8, h));
  const s = computeAchievements({ ...none, guideCompletions: guides, activity: guides });
  check('5 guides in a day: guides earned, days not', ids(s.earned).sort(), ['guides-1', 'guides-5']);
  check('5 guides in a day: 1 of 3 days', s.nextUp.find(n => n.metric === 'days')?.counter, '1 of 3 days');
}
{
  // Days are a total, not a run: three days spread over a month still count as three.
  const stamps = [at(2026, 11, 2), at(2026, 11, 5), at(2026, 11, 6)];
  const s = computeAchievements({ ...none, activity: stamps });
  check('3 scattered days: showed up 3 days', ids(s.earned), ['days-3']);
  check('3 scattered days: no welcome back (gaps under 7)', s.earned.some(a => a.id === WELCOME_BACK.id), false);
}
{
  // A return after a long gap: earned once, dated by the return, and never under Next up.
  const stamps = [at(2026, 10, 1), at(2026, 12, 8), at(2026, 12, 20)];
  const s = computeAchievements({ ...none, activity: stamps });
  check('return: welcome back earned on the return day', s.earned.find(a => a.id === WELCOME_BACK.id)?.earnedOn, '2026-12-08');
  check('return: listed once', s.earned.filter(a => a.id === WELCOME_BACK.id).length, 1);
  check('return: most recent first', ids(s.earned), ['days-3', 'welcome-back']);
  check('never under next up', computeAchievements(none).nextUp.some(n => n.id === WELCOME_BACK.id), false);
}
{
  // Small steps and check-ins.
  const s = computeAchievements({
    ...none,
    smallSteps: [at(2026, 12, 3)],
    checkIns: [at(2026, 12, 4)],
    activity: [at(2026, 12, 3), at(2026, 12, 4)],
  });
  check('step + check-in: earned', ids(s.earned), ['checkins-1', 'steps-1']);
  check('step: next up, closest first', ids(s.nextUp), ['days-3', 'steps-5', 'guides-1']);
  check('step: 1 of 5 small steps', s.nextUp.find(n => n.metric === 'smallSteps')?.counter, '1 of 5 small steps');
}

// --- point levels ---------------------------------------------------------------------------
{
  const events = [
    { at: at(2026, 12, 1), amount: 5 },
    { at: at(2026, 12, 2), amount: 0 },
    { at: at(2026, 12, 3), amount: 5 },
    { at: at(2026, 12, 6), amount: 20 },
  ];
  check('points reached 10 on the day the total got there', dayPointsReached(events, 10), '2026-12-03');
  check('points reached 30', dayPointsReached(events, 30), '2026-12-06');
  check('points never reached 75', dayPointsReached(events, 75), null);
  check('ledger order does not matter', dayPointsReached([...events].reverse(), 10), '2026-12-03');

  const s = computeAchievements({ ...none, points: 30, pointEvents: events });
  check('30 points: two levels', ids(s.earned), ['points-30', 'points-10']);
  check('30 points: dates', s.earned.map(a => a.earnedOn), ['2026-12-06', '2026-12-03']);

  const undated = computeAchievements({ ...none, points: 30, pointEvents: null });
  check('30 points, ledger unreadable: still earned, no date', undated.earned.map(a => [a.id, a.earnedOn]), [
    ['points-10', null],
    ['points-30', null],
  ]);

  // The total decides, not the ledger: a total above what the ledger adds up to is still earned.
  const short = computeAchievements({ ...none, points: 80, pointEvents: events });
  check('total ahead of the ledger: level earned, undated', short.earned.find(a => a.id === 'points-75')?.earnedOn, null);
}
{
  const s = computeAchievements({ ...none, points: 300 });
  check('all point levels earned: none under next up', s.nextUp.some(n => n.metric === 'points'), false);
}

// --- everything earned --------------------------------------------------------------------------
{
  const days = Array.from({ length: 30 }, (_, i) => at(2026, 11, 1 + i));
  const s = computeAchievements({
    points: 300,
    pointEvents: null,
    guideCompletions: days.slice(0, 15),
    smallSteps: days.slice(0, 5),
    checkIns: days.slice(0, 1),
    activity: days,
  });
  check('everything earned: nothing next', s.nextUp, []);
  check('everything earned: every definition listed', s.earned.length, ACHIEVEMENTS.length);
}

// --- wording ---------------------------------------------------------------------------------------
check('counter: singular target', counterText('guides', 0, 1), '0 of 1 guide');
check('counter: points', counterText('points', 18, 30), '12 more points');
check('completion line: none', completionLineText([]), null);
check('completion line: one', completionLineText(['First guide']), 'Achievement: First guide');
check('completion line: two', completionLineText(['First guide', 'First steps']), 'Achievements: First guide and First steps');
check('completion line: three', completionLineText(['A', 'B', 'C']), 'Achievements: A, B and C');
{
  // Before and after a completion: the 5th guide, which also brings the total to 30.
  const four = [1, 2, 3, 4].map(d => at(2026, 12, d));
  const five = [...four, at(2026, 12, 4, 18)];
  const before = computeAchievements({ ...none, points: 25, pointEvents: null, guideCompletions: four, activity: four });
  const after = computeAchievements({ ...none, points: 30, pointEvents: null, guideCompletions: five, activity: five });
  const fresh = newlyEarned(new Set(ids(before.earned)), after.earned);
  check('just earned: only what crossed a threshold', ids(fresh).sort(), ['guides-5', 'points-30']);
  check('retake: nothing new', newlyEarned(new Set(ids(after.earned)), after.earned), []);
}

console.log(`${passed} passed, ${failed} failed`);
process.exit(failed === 0 ? 0 : 1);
