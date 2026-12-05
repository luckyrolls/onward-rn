# FINDINGS — turning the `moosii-rn` fork into the onward app

Investigation only. The single change made alongside it is the header at the top of
`CLAUDE.md` (commit `99fa68b`). No code, dependency or config was touched.

Read against `main` at `99fa68b` on 2026-12-05, which is `upstream/main` (`e59b812`) plus
that one header commit. Every claim carries a file path and, where it points at a specific
statement, a line number.

**How to read the confidence here**

- "Verified" means I read it in this repo today.
- The onward backend was checked once: `GET https://moosii-cms-backend-1.onrender.com/version`
  returned `{"commit":"5a51ee4…","branch":"master","source":"render","domain":"onward"}`,
  HTTP 200, after a **22-second** cold start.
- I did **not** read the backend, the CMS, or the onward Supabase project
  (`kgidcpuvsktqwwrzyvne`). This checkout has no `.env.local` and no onward anon key, so
  nothing below about that database is verified. Every such statement is marked
  **needs backend confirmation**.
- `src/types/database.types.ts` was generated from **Moosii's** project. It says what
  Moosii's schema looks like, not onward's.

**The five things that change the plan**

1. **The games are not in this repo.** `main` has no games code. They live on an unmerged
   upstream branch, `upstream/games-and-moment` (12 commits on top of `e59b812`). "Keep
   games" therefore means "bring that branch over first" — see §3.7 and §7.
2. **Stripping the paywall removes the only call that finishes onboarding.**
   `useCompleteOnboarding` is called from exactly one place, `app/(onboarding)/paywall.tsx:22,27`.
   Delete the paywall without moving that call and nobody can ever leave onboarding.
3. **This repo can publish to the Moosii app today.** `app.json` still carries Moosii's EAS
   project id and update URL, and `eas.json` still carries Moosii's production profile and
   Supabase credentials. See §6.
4. **"Days played" is not a rewording of the streak.** The number the app shows comes from
   a view that reports a *consecutive* run and drops to nothing after a missed day. Changing
   the label would still punish a missed day. See §2.4.
5. **The distress screen is in the strip list, and it is the only crisis-resource surface
   in the app.** That is right for the parenting wording; whether onward should ship with
   *nothing* in its place is a product decision, not a cleanup. See Q4.

---

## 0. `FINDINGS-app-surface.md`, re-verified

That document was written at `e42607d` on 2026-09-23. Its shape still holds; these
specifics have moved.

| claim there | today |
|---|---|
| Exactly two backend HTTP calls, each with its own `fetch` and a duplicated 30 s timeout (§3, §8.12) | **Stale.** All backend calls go through `src/lib/backend.ts` (`backendGet` / `backendPost`, one `BACKEND_TIMEOUT_MS` at `:24`). There are now **six** routes — see §5.2. |
| `verify.tsx` inserts a `user_configurations` row (§1, §5) | **Stale.** Removed (F36). The row is created by the `create_new_user()` trigger; the app only notes this in a comment, `app/(onboarding)/verify.tsx:152-155`. |
| `useAwardMoosies.ts` reads and writes `user.moosies` (§2) | **Stale.** The file is gone. Awards are paid by a database trigger; the app only reads the balance. |
| Line numbers in `verify.tsx` | Shifted: request code `:49`, verify `:62`, resend `:166`, duplicate-account sign-out `:133`, own-row read `:89-93`, fallback insert `:100-107`. |
| Lesson screen: completion at `:72`, quiz hand-off `:109`, `GestureDetector` `:165` | Shifted to `:75-77`, `:114-115`, `:171`. An **activity** branch now exists (`:75`, `:179-184`). |
| `useLesson` selects seven lesson columns | Now also `kind` and `followup_after_days` (`src/hooks/useLesson.ts:25`). |
| `useUpcomingMlp` selects `track_name` | Now also `topic_label`, `topic_color` (`src/hooks/useUpcomingMlp.ts:34`), and batch-reads `lessons.kind` (`:52`). |
| No mention of activities, follow-ups or a To do tab — they did not exist | Home is now Upcoming / **To do** / Completed; Favorites is hidden by `SHOW_FAVORITES = false` (`src/components/mlp/MlpTabs.tsx:13`). See §3.5 and §3.6. |
| The check-in branch is at `useFinishQuestionnaire.ts:73` | Now `:62`. The other two sites are unchanged (`questionnaire/[id].tsx:45-46`, `useQuestionnaire.ts:77`). |
| `useCompletedItems` orders by `id` because no `created_at` was confirmed (§8.10) | The generated types show `completed_items.created_at` as a non-null string (`src/types/database.types.ts:492`). The hook still orders by `id` (`useCompletedItems.ts:22`). |
| Demographic tables are missing from the generated types | They are present (`database.types.ts:1103, 1144, 5145`). The `as any` casts and their comments (`useDemographicQuestions.ts:25-26,33`, `useSaveDemographicResponse.ts:20-21,30`) are now unnecessary. |

Still true, unchanged: the two `onAuthStateChange` subscriptions (`app/_layout.tsx:45`,
`app/(app)/_layout.tsx:18`); `useUserId` with `staleTime: Infinity` (`useUserId.ts:7`);
the children gate; `useQuiz` sorting nothing; `useLesson` using only the first complete
segment (`useLesson.ts:42`); the no-op `useRecordAnswer`; the hardcoded `UNREAD_COUNT`.

---

## 1. STRIP

Whole files are listed first in each group, because deleting a whole file never conflicts
with a later upstream cherry-pick, while editing one does (§7).

### 1.1 Children CRUD and the onboarding gate

| what | where |
|---|---|
| Onboarding children step — whole file | `app/(onboarding)/info/children.tsx` (343 lines) |
| **The gate itself:** Continue disabled while `children.length === 0` | `app/(onboarding)/info/children.tsx:206-213` (the `disabled` is `:210`) |
| Its route registration | `app/(onboarding)/_layout.tsx:12` |
| The two places that send the user to it | `app/(onboarding)/info/demographics.tsx:29` (no questions configured) and `:75` (after the last question) |
| Its exit to the paywall | `app/(onboarding)/info/children.tsx:85-87` |
| Settings children screen — whole file | `app/(app)/children.tsx` (265 lines) |
| The Settings row that opens it | `app/(app)/settings.tsx:44-50` |
| Hooks — whole files | `src/hooks/useUserChildren.ts`, `src/hooks/useAddChild.ts`, `src/hooks/useRemoveChild.ts` |
| Constants used only by the two children screens | `src/constants/onboarding.ts:28` (`CHILD_GENDER_OPTIONS`), `:30-33` (`MONTHS`), `:38-39` (their types) |

Why the gate matters: a user with no child can never press Continue, so
`onboarding_complete` never becomes true and the guard at `app/_layout.tsx:74-82` sends
them back to `info/name` on every launch. Nothing else in the app refuses to proceed.

### 1.2 Parent updates and the distress UI

| what | where |
|---|---|
| Components — whole files | `src/components/updates/ParentUpdateCard.tsx` (80), `ParentUpdateSheet.tsx` (312), `DistressView.tsx` (112) |
| Hook — whole file | `src/hooks/useSubmitParentUpdate.ts` (calls `POST /classify-update` with `child_id`, `:40-43`) |
| The mount point | `src/components/mlp/UpcomingList.tsx:4` (import), `:5` (flag import), `:30` (`ListHeaderComponent`) |
| The flag | `src/config/featureFlags.ts:5-7` |
| The flag's env var | `eas.json:28, 38, 56, 66`; `README.md:45` |
| Types | `src/types/domain.ts:106-129` (`DistressTier`, `DistressResource`, `DistressResponse`, `ParentUpdateResult`) |
| Youngest-child selection | `src/components/updates/ParentUpdateCard.tsx:13-21`; "your little one" at `:24` and `ParentUpdateSheet.tsx:24` |

After this, `featureFlags.ts` has no flags left on `main`. Keep the file anyway: the games
branch adds two flags to it (§3.7), and an empty file costs nothing.

`DistressView.tsx` is also the only user of `Linking` in the app (`:56`) and holds the app's
only `accessibilityLabel` (`:39`).

### 1.3 Paywall

| what | where |
|---|---|
| Screen — whole file | `app/(onboarding)/paywall.tsx` (178 lines); price copy `:38-41`, `:53-57`, `:73-75`; the RevenueCat TODO `:8-10` |
| Route registration | `app/(onboarding)/_layout.tsx:13` |
| Entered from | `app/(onboarding)/info/children.tsx:86` |

**Do not delete this file without first moving `completeOnboarding`** (`paywall.tsx:22`,
`:25-31`). It is the only call site of `useCompleteOnboarding` in the repo. §4 says where
it goes.

### 1.4 The financial variant

| what | where |
|---|---|
| Variant machinery | `app.config.ts:14-21` (`VARIANTS`, `APP_VARIANT` parsing), `:27-32` (`IDENTITY`), `:39` (slug fallback and its comment), `:43` (`extra.appVariant`) |
| Financial build profiles | `eas.json:49-58` (`financial-dev`), `:59-68` (`financial`) |
| `APP_VARIANT` in the Moosii profiles | `eas.json:24, 34` |
| README sections | `README.md:48` (the default-variant line), `:50-63` ("App variants"), `:75-95` (profile table and the financial paragraph) |
| "Financial situation" picker | `app/(app)/profile.tsx:43, 54, 72, 203-211` |
| Its options | `src/constants/onboarding.ts:5-11, 35` |
| Its column, written and read | `src/hooks/useSaveUserProfile.ts:11, 30`; `src/hooks/useUserProfile.ts:13, 30, 45` |
| Comment naming the financial deployment | `src/lib/backend.ts:6-8` |

One catch. `extra.appVariant` looks dead on `main` — nothing reads it. On the games branch
it is read as the **puzzle domain** for Word of the Day (`src/lib/wordPuzzles.ts:12-16` on
that branch), defaulting to `'moosii'`. Removing it without replacing it would make the
onward app serve the Moosii baby-talk sample puzzles. See §3.7.

`FINDINGS-financial.md` at the repo root describes a variant this fork will not have. It is
history; whether to delete it is Q11.

### 1.5 Parenting copy and intro overlays

| what | where | disposition |
|---|---|---|
| Welcome tagline: "Your guide to the first three years." and the safety-guidance subtitle | `app/(onboarding)/index.tsx:18-23` | reword |
| "The problem" screen — every card and the heading are parenting | `app/(onboarding)/problem.tsx:6-22, 32` | strip the screen (Q6) |
| "The solution" screen — child's age, nap time, pediatric experts, milestones | `app/(onboarding)/solution.tsx:6-27` | strip the screen (Q6) |
| Their route registrations and the guard's pre-auth list | `app/(onboarding)/_layout.tsx:7-8`; `app/_layout.tsx:16`; entry at `app/(onboarding)/index.tsx:27` | follow the screens |
| Home intro, three slides: "parenting confidence", "Curated just for your child", "It grows with your baby" | `src/components/mlp/MlpIntroOverlay.tsx:16-32`; mounted `app/(app)/(tabs)/index.tsx:12-13, 20` | rewrite the slides or drop the overlay (Q6) |
| Questionnaire intro: "Quick milestone check-in … you and your baby" | `src/components/questionnaire/QuestionnaireIntroOverlay.tsx:16-20`; mounted from `app/(app)/questionnaire/[id].tsx:29` | reword |
| "Parenting situation" picker | `app/(app)/profile.tsx:44, 55, 73, 213-221` | strip |
| Its options | `src/constants/onboarding.ts:13-19, 36` | strip |
| Its column, written and read | `src/hooks/useSaveUserProfile.ts:10, 29`; `src/hooks/useUserProfile.ts:12, 30, 44` | strip |
| Header comment about `tracks.co_parenting_status[]` | `src/constants/onboarding.ts:1-3` | strip |
| Unused `GENDER_OPTIONS` (both screens define their own) | `src/constants/onboarding.ts:21-26, 37` | strip |
| Village tab ("it takes a village") | `app/(app)/(tabs)/village.tsx`; `app/(app)/(tabs)/_layout.tsx:22-28` | the games branch already deletes it, and Toolbox |

Once §1.1, §1.4 and §1.5 are done, `src/constants/onboarding.ts` is empty and can go.

The lesson intro (`src/components/lesson/LessonIntroOverlay.tsx:23-57`) has no parenting
wording. It stays.

---

## 2. RENAME or reword

### 2.1 App identity

| what | where | note |
|---|---|---|
| Display name `Moosii` | `app.json:3`; `app.config.ts:28` | |
| Slug `moosii-rn` | `app.json:4`; `app.config.ts:39` | The slug is part of how EAS finds the project — §6. |
| Scheme `moosii` | `app.json:7`; `app.config.ts:28` | Auth does not use it. `README.md:30-37` documents the `moosii://` Expo Go trap. |
| iOS bundle id `com.moosii.app` | `app.json:14`; `app.config.ts:28` | |
| Android package `com.moosii.app` | `app.json:21`; `app.config.ts:28` | |
| Package name `moosii-rn` | `package.json:2`; `package-lock.json:2, 8` | |
| README title and intro | `README.md:1-5` | |
| Backend named in comments | `src/lib/backend.ts:4`; `src/lib/orchestration.ts:19` | The service keeps its name; only "Moosii or the financial deployment" (`backend.ts:8`) is wrong. |

### 2.2 Icons, splash, wordmark

All five files in `assets/` are Moosii artwork. I opened two: `wordmark.png` is the word
"moosii" under the two-colour mark; `icon.png` is the orange mark.

| asset | used at |
|---|---|
| `assets/icon.png` | `app.json:8` |
| `assets/adaptive-icon.png` | `app.json:23` (background `#000000`, `:24`) |
| `assets/splash.png` | `app.json:34` (background `#000000`, `:36`) |
| `assets/wordmark.png` | `app/(onboarding)/index.tsx:14`; `src/components/mlp/MlpHeader.tsx:14` |
| `assets/icon-cream.png` | `app/(app)/(tabs)/rewards.tsx:14`; `src/components/quiz/QuizCompletionOverlay.tsx:18` |

Recommendation: replace the files and **keep the filenames**. Five binary swaps, no code
change, no conflict surface.

The palette is brand too: `src/theme/colors.ts:2` (`moosiiPurple`), used at `:22, 28, 40`.
If onward gets its own colours, change the hex values and leave the token names alone, so
every component stays identical to upstream. Whether the colours change at all is Q2.

### 2.3 "Moosies"

The database column is `user.moosies` and the ledger table is `moosie_awards`. Those are
backend names and stay. What the user sees:

| string | where |
|---|---|
| "Your Moosies", "point(s) earned", "earns you Moosies", "your Moosies are accumulating" | `app/(app)/(tabs)/rewards.tsx:20, 23, 30, 32` |
| "Moosies earned for completing this lesson", "Moosies add up with every lesson", "Your Moosii total", "Moosie" / "Moosies" | `src/components/quiz/QuizCompletionOverlay.tsx:29, 34, 39, 41` |
| "+N Moosies" | `src/components/lesson/ActivityEndCard.tsx:107`; `src/components/mlp/ActivityChoiceSheet.tsx:111`; `src/components/mlp/FollowupsOverlay.tsx:107` |
| Prop and field names (not shown to the user) | `QuizCompletionOverlay.tsx:8, 12`; `app/(app)/quiz/[lessonId].tsx:172`; `src/hooks/useUserProfile.ts:15, 47` |

Eleven visible lines in five files. What onward calls its points — or whether it shows
points at all — is Q3. "Rewards are coming … redeem them for exclusive perks"
(`rewards.tsx:28-31`) is a promise worth a second look for this audience regardless.

### 2.4 Streak → "days played"

| what | where |
|---|---|
| 🔥 and "N day streak" | `src/components/mlp/StreakRow.tsx:35-37` |
| "Start your streak today" (shown at zero) | `src/components/mlp/StreakRow.tsx:40` |
| Seven-day row; a day with no completion renders as an empty circle | `src/components/mlp/StreakRow.tsx:42-58` |
| The number's source | `src/hooks/useStreak.ts:27-31` → view `completed_items_streak`, column `max_unique_weekday_streak` |

**The wording is the smaller half of this.** The number is a consecutive-day run. Upstream's
own note on the games branch (`useStreak.ts` there, citing a backend audit of 2026-11-25)
says the view returns a row only for users whose latest streak ended today or yesterday.
So after one missed day the count vanishes and the card says "Start your streak today".
Relabelled "days played", it would still reset — which is exactly what the onward rule
forbids.

What "days played" needs is a number that only goes up: the count of distinct days with a
completion. Two ways to get it, and neither is a wording change:

- **Client-side:** select `created_at` from `completed_items` for the user and count
  distinct local dates. The column exists in Moosii's types (`database.types.ts:492`);
  **needs backend confirmation** on onward. Cost grows with history.
- **Server-side:** a view or route that returns the count. A backend change.

Also open: the seven-day row shows missed days as visibly empty. Whether that reads as
"punishing" is Q5, along with what counts as playing — a lesson, an activity, a game? Games
write nothing anywhere today (§3.7), so a day spent only on Sudoku would not count.

Two bugs in the same component, noted in §9: an unguarded null dereference on `main`, and a
UTC date comparison.

### 2.5 Other "parent" / "child" strings

Everything containing these words is already in §1, with three exceptions that survive the
strip and need a decision rather than a deletion:

| string | where | issue |
|---|---|---|
| "learning path" (three times) | `app/(app)/questionnaire/[id].tsx:181, 187, 189` | Not parenting, but is this what onward calls the plan? (Q3) |
| "Master Learning Path", "MLP" | `src/components/mlp/MlpIntroOverlay.tsx:20, 30` | Internal jargon shown to users. |
| "lesson" throughout: "Lesson complete!", "Got it, let's learn", "New lessons coming soon", "Start your first lesson" | `src/components/lesson/CompletionCard.tsx:17`; `QuizCompletionOverlay.tsx:23`; `LessonIntroOverlay.tsx:57`; `src/components/mlp/UpcomingList.tsx:41`; `CompletedList.tsx:31` | Is onward content a "lesson"? (Q3) |

Component, hook and file names containing `Mlp` are internal. Leave them: renaming them
would make every future cherry-pick from upstream conflict for no user-visible gain.

### 2.6 Things that are wrong for this audience, though not parenting

Not in the brief's list; found on the way. Each is small.

| what | where | why it matters for onward |
|---|---|---|
| Birthday picker opens at 1990 and cannot go before 1940 | `app/(onboarding)/info/name.tsx:125, 129, 137, 141`; `app/(app)/profile.tsx:160, 164, 172, 176` | A 70-year-old starts 34 years away on a spinner. Anyone born before 1940 — 87 and over — cannot enter a birthday at all. |
| "This is the name other members will see." / "How you'll appear to others" | `app/(onboarding)/info/name.tsx:72, 79`; `app/(app)/profile.tsx:118, 124` | There is no social feature. In a health app this sentence suggests other people can see you. |
| Step counters hardcode "of 5" | `verify.tsx:226` ("Step 1 of 2"); `info/name.tsx:58`; `info/demographics.tsx:83`; `info/children.tsx:97`; `paywall.tsx:37` | Wrong the moment two steps are removed. |
| The same screen serves sign-up and sign-in and says "Create your account" to both | `app/(onboarding)/verify.tsx:227`; reached from "Already have an account? Sign in" at `index.tsx:30` | Confusing for a returning user. |
| Tab titles Village / Rewards / Chat / Toolbox | `app/(app)/(tabs)/_layout.tsx:25, 32, 39, 46` | Three are `ComingSoon` placeholders. |
| Smallest text is 13 pt | `src/theme/typography.ts:6` (`caption`) | The games branch holds itself to 18 pt minimum text and 44 pt tap targets; the rest of the app does not. Q8. |
| Lesson navigation is an invisible tap on the outer 20 % of the screen | `app/(app)/lesson/[id].tsx:98-106` | No visible button. Q8. |

---

## 3. KEEP as is

"Assumes a child" below means the code, not the content. Content is the backend's.

### 3.1 Sign-in — `app/(onboarding)/verify.tsx`

Email OTP, two steps. **Nothing here assumes a child.** What it does assume is server-side:

- A `user` row and a `user_configurations` row made by the `create_new_user()` trigger on
  `auth.users` (comments at `:21-24`, `:152-155`). **Needs backend confirmation** that the
  trigger exists on the onward project.
- If the trigger is missing, the fallback insert at `:100-107` writes `id`, `email`,
  `daily_reminder_time`, `onboarding_complete`. If that also fails, the user is signed in
  with no profile row, `useUserProfile` errors (`.single()`, `useUserProfile.ts:32`), and
  the guard holds its splash forever (`app/_layout.tsx:34, 41`). This is the most likely
  way "signs in" fails in slice 1.

### 3.2 Lesson reader — `useLesson.ts`, `app/(app)/lesson/[id].tsx`, `src/components/lesson/*`

**No child assumption.** Keyed on the lesson id alone. The intro overlay's copy is neutral.

### 3.3 Quiz — `useQuiz.ts`, `app/(app)/quiz/[lessonId].tsx`

**No child assumption.** Only the "Moosies" wording in the completion overlay (§2.3).

### 3.4 Questionnaires — `useQuestionnaire.ts`, `useFinishQuestionnaire.ts`, `app/(app)/questionnaire/[id].tsx`

**The engine assumes no child.** Two things lean that way:

- The `kind === 'checkin'` branch (`questionnaire/[id].tsx:45-46`, `useQuestionnaire.ts:77`,
  `useFinishQuestionnaire.ts:62`). In Moosii a check-in is a child-milestone check. The code
  only knows "recurring: do not resume, write score 0", which is neutral and is inert
  unless onward authors check-ins.
- The first-run overlay's wording (§1.5).

### 3.5 Activities and follow-ups

`ActivityEndCard.tsx`, `ActivityChoiceSheet.tsx`, `FollowupsOverlay.tsx`, `useFollowups.ts`,
`useActivityFollowup.ts`, `useFinishActivity.ts`, `useAnswerFollowup.ts`.
**No child assumption.** Only "+N Moosies" (§2.3).

These depend on four backend routes (§5.2), and `useFollowups` runs on every home load
(`staleTime: 0`, `retry: 0`, `useFollowups.ts:54-55`) because `ItemCard` calls it
(`ItemCard.tsx:18`). If the onward deployment does not have those routes, the To do tab
shows its error state. **Needs backend confirmation.**

### 3.6 To do tab — `src/components/mlp/ToDoList.tsx`

**No child assumption.** Empty state "Nothing to do right now." (`:69`) is fine as is.

### 3.7 Games — not on `main`

The games exist only on `upstream/games-and-moment` (`5fd7cc3..bb0ef9b`, 12 commits, head
confirmed live on the remote today). What that branch contains:

- Two tabs, **Games** and **Take a Moment**, replacing Village and Toolbox, each hidden
  unless its flag is on: `EXPO_PUBLIC_DAILY_GAMES_ENABLED`, `EXPO_PUBLIC_TAKE_A_MOMENT_ENABLED`.
- Game logic vendored into `src/vendor/moosii-games/` (61 files) from a third repo,
  `moosii-games`, by that repo's `scripts/sync-to.mjs`.
- Sudoku from bundled puzzles dated 2026-11-17 to 2027-02-14; Word of the Day as a trial;
  Breathing Garden, Ripple Pond and Grounding under Take a Moment.
- Nothing is sent anywhere: no Supabase call, no backend call, no points. Progress is in
  memory.
- Also three fixes outside games: `useStreak` hardened, the `onboarding_complete ?? true`
  fallback dropped, accessibility props on `Button` and `OptionPicker`.

A dry-run merge of that branch into today's `main` is clean — no conflicts.

**What in it still assumes a child, or Moosii:**

| what | where (on that branch) |
|---|---|
| The sample Word puzzles are baby-themed: "Baby talk", "Calming your baby", `lullaby`, `cuddle` | `src/content/word-puzzles.json` |
| The puzzle domain is the app variant, defaulting to `'moosii'` | `src/lib/wordPuzzles.ts:12-16` |
| The vendored list of valid domains is `['moosii', 'financial']` — there is no `onward` | `src/vendor/moosii-games/core/constants.ts:21` |
| Take a Moment content is marked pending clinician review | `src/content/moment/*.json`; that branch's `CLAUDE.md` §5.13 |

So Sudoku carries over untouched, and Word of the Day cannot be switched on for onward
until `moosii-games` knows an `onward` domain and has onward puzzles. That work is in
another repo.

### 3.8 Also staying, not in the brief's list

Home list and Completed tab (`UpcomingList.tsx`, `CompletedList.tsx`, `useUpcomingMlp.ts`,
`useCompletedItems.ts`); the foreground recompute (`useMlpForegroundRecompute.ts`), which
sends an empty body and is child-agnostic on the client; the demographics pager (§4);
`src/lib/*`; `src/theme/*`; the Favorites code, hidden.

---

## 4. Onboarding without children

### Today

```
index → problem → solution → verify → info/name → info/demographics → info/children → paywall → (app)
                                                                       └ gate: needs ≥ 1 child    └ only caller of completeOnboarding
```

### Proposed

```
index → verify → info/name → info/demographics → (app)
                              └ on the last answer: completeOnboarding, then replace to /(app)
```

The demographics pager (`app/(onboarding)/info/demographics.tsx`) is already the right
shape. It reads every active `demographic_questions` row in `sort_order`
(`useDemographicQuestions.ts:33-44`), shows one question per page, and upserts each answer
to `user_demographic_responses` (`useSaveDemographicResponse.ts:30-35`). It never names a
question. Onward's intake is therefore **a seeding job on the onward database, not app
code** — provided the questions fit what the pager can ask.

### The four edits this needs

1. **Last question** — `demographics.tsx:74-75` pushes to `info/children`. Call
   `completeOnboarding` there instead, then `router.replace('/(app)')`, with the same error
   handling the paywall has (`paywall.tsx:25-31`).
2. **No questions configured** — `demographics.tsx:27-31` replaces to `info/children`.
   Same change. Until onward's questions are seeded, this is the path every user takes, so
   it is what slice 1 actually exercises.
3. **Routes** — drop `info/children` and `paywall` from `app/(onboarding)/_layout.tsx:12-13`;
   if `problem` / `solution` go too, drop `:7-8`, repoint `index.tsx:27` at `verify`, and
   trim `PRE_AUTH_SCREENS` at `app/_layout.tsx:16`.
4. **Step labels** — §2.6.

### What the pager cannot do

- **Single choice only.** One `OptionPicker`, one answer per question
  (`demographics.tsx:90-94`). No multi-select, no free text, no date. "Which treatments did
  you have?" is not askable as one question.
- **Every question is mandatory.** Continue is disabled until something is picked (`:87`).
  "Prefer not to say" has to exist as an answer row in the database.
- **No going back.** The index only increases (`:77`).

### Weak points that matter more once this is the last step

- **A load failure is a dead end.** The error state (`demographics.tsx:41-49`) has no retry
  and no way forward. Today that blocks one step of five; after this change it blocks
  finishing onboarding.
- **A save failure is silent.** `handleNext` awaits `saveResponse` with no `try`/`catch`
  (`:71-79`). On a failed upsert the promise rejects, the screen does not advance, and the
  user is told nothing.
- **Leaving mid-way restarts at the name screen.** The guard sends any signed-in,
  not-yet-onboarded user to `info/name` (`app/_layout.tsx:80`), and selections live in
  component state (`demographics.tsx:24`). Answers already saved are safe — the upsert
  replaces them — but the user is asked again.
- **A null `onboarding_complete` skips onboarding entirely.** `useUserProfile.ts:46` reads
  `data.onboarding_complete ?? true`. The games branch removes this fallback on the grounds
  that the column is NOT NULL in Moosii. **Needs backend confirmation** for onward.

### After onboarding, for a user with no plan yet

`completeOnboarding` fires one best-effort recompute (`useCompleteOnboarding.ts:26-31`),
then home loads. With zero rows the user sees, in order: the three-slide parenting intro
(§1.5), then "You're all caught up! New lessons coming soon." (`UpcomingList.tsx:41`), under
a card reading "Start your streak today". "Shows an empty path cleanly" in slice 1 means
fixing all three — and "all caught up" is the wrong message for someone who has not
started.

---

## 5. Every table, view and route the app calls

Marked for one question: **does it behave for a user with no child?** The client side is
verified. The server side is not, and that is what the last column is for.

### 5.1 Supabase

| table / view | R/W | where | no-child user |
|---|---|---|---|
| `user` | R | `useUserProfile.ts:28-32`; `useFirstTimeFlag.ts:17-21`; `useMlpIntro.ts:16-20`; `verify.tsx:89-93, 112-116` | **Needs backend confirmation:** the row is created by trigger; columns `has_seen_mlp_intro`, `has_seen_lesson_intro`, `has_seen_questionnaire_intro`, `moosies`, `parenting_status`, `financials`, `daily_reminder_time` all exist on onward. Selecting a column that does not exist fails the whole read. |
| `user` | W | `verify.tsx:100-107`; `useSaveUserProfile.ts:23-34`; `useCompleteOnboarding.ts:15-19`; `useFirstTimeFlag.ts:33-36`; `useMlpIntro.ts:32-35` | Same. Both updates throw if they match no row (`useSaveUserProfile.ts:39-41`, `useCompleteOnboarding.ts:22-24`). |
| `user_configurations` | — | **Not touched by the app.** Trigger-created (`verify.tsx:152-155`). | **Needs backend confirmation.** No row means `user_mlp_not_completed` returns nothing, silently. |
| `user_mlp_not_completed` (view) | R | `useUpcomingMlp.ts:31-36` | **Needs backend confirmation:** (a) the view exists on onward with `topic_label` and `topic_color`; (b) it still inner-joins `user_configurations`; (c) a user with no child and no tracks gets zero rows rather than an error. |
| `lessons` | R | `useLesson.ts:23-27`; `useUpcomingMlp.ts:52`; `useCompletedItems.ts:36`; embedded at `useFavorites.ts:23` | Client is child-agnostic. Needs `kind` and `followup_after_days` on onward. |
| `segments` | R | `useLesson.ts:33-38` | Child-agnostic. |
| `sub_segments` | R | `useLesson.ts:47-51` | Child-agnostic. |
| `quiz_questions` | R | `useQuiz.ts:12-16` | Child-agnostic. |
| `quiz_answers` | R | `useQuiz.ts:24-27` | Child-agnostic. |
| `questionnaire` | R | `useQuestionnaire.ts:14-18`; `useUpcomingMlp.ts:55`; `useCompletedItems.ts:39` | Child-agnostic. Needs `kind` and `points`. |
| `questionnaire_questions` | R | `useQuestionnaire.ts:24-29` | Child-agnostic. |
| `questionnaire_answers` | R | `useQuestionnaire.ts:37-40` | Child-agnostic. |
| `demographic_questions` + `demographic_answers` | R | `useDemographicQuestions.ts:33-44` | **Needs backend confirmation:** tables exist; whether onward questions are seeded. Empty is handled (§4). |
| `user_demographic_responses` | W | `useSaveDemographicResponse.ts:30-35` | **Needs backend confirmation:** unique on `(user_id, question_id)`; onward has `demographic_track_rules` that turn answers into tracks. |
| `completed_items` | R | `useCompletedItems.ts:18-23`; `useCompleteLesson.ts:32-38` | Child-agnostic. |
| `completed_items` | W | `useCompleteLesson.ts:53-65`; `useFinishQuestionnaire.ts:77-89` | **Needs backend confirmation:** the award trigger and the partial unique index exist on onward. The client relies on `23505` meaning "already completed" (`useCompleteLesson.ts:67-72`). |
| `user_lesson_progress` | W | `useCompleteLesson.ts:41-46` | Child-agnostic. |
| `user_questionnaire_progress` | R/W | `useQuestionnaireProgress.ts:22-27`; `useUpdateQuestionnaireProgress.ts:18-28`; `useFinishQuestionnaire.ts:24-34` | Child-agnostic. |
| `questionnaire_user_answers` | W | `useFinishQuestionnaire.ts:50-52` | Child-agnostic. A failure here aborts the completion on purpose. |
| `completed_items_streak` (view) | R | `useStreak.ts:27-31` | Child-agnostic, but the wrong number for onward (§2.4). |
| `starred_items` | R | `useFavorites.ts:17-26` | Unreachable: the tab is hidden (`MlpTabs.tsx:13`). |
| `children` | R/W | `useUserChildren.ts:23-27`; `useAddChild.ts:20-30`; `useRemoveChild.ts:13-17` | **Stripped** (§1.1). After that the app never mentions the table. |

Not read by the app at all: `tracks`, `user_active_tracks`, `user_mlp`, `user_mlp_data`,
`app_settings`.

### 5.2 Backend — all through `src/lib/backend.ts`

Every call sends the user's Supabase JWT as a bearer token and times out at 30 s
(`backend.ts:24, 86-91`).

| route | where | no-child user |
|---|---|---|
| `POST /mlp/recompute` | `src/lib/orchestration.ts:30`; called from `useCompleteOnboarding.ts:28`, `useFinishQuestionnaire.ts:95`, `useMlpForegroundRecompute.ts:35` | **Needs backend confirmation — the important one.** The client sends `{}` and swallows every failure, so a server problem shows up only as an empty home screen. `FINDINGS-financial.md` §B.2 records the backend seat reporting a *reproduced hang* for a user with no children when any active track has `track_type='Age'` or `weight=0`, and missing default tracks for users with no `user_mlp_data` row. I cannot verify either from here. If it still holds, onward must author no age tracks, or the backend must handle it. |
| `GET /activity-followups/recent` | `useFollowups.ts:59`; `useActivityFollowup.ts:32-34` | **Needs backend confirmation** that the route is deployed on onward. Called on every home load. |
| `GET /activity-followups/due` | `useFollowups.ts:60` | Same. |
| `POST /activity-followups/:id/answer` | `useAnswerFollowup.ts:30` | Same. |
| `POST /activities/:lessonId/finish` | `useFinishActivity.ts:33` | Same; also migration 120 and R15, which `CLAUDE.md` §5.12 lists as pending. |
| `POST /classify-update` | `useSubmitParentUpdate.ts:40` | **Stripped** (§1.2). Requires a `child_id`. |

**One measurement worth knowing.** `/version` took 22 s from cold. The client gives every
call 30 s. A recompute that arrives at a sleeping instance has about 8 s left to do its
work. When it misses, nothing is reported to the user, the freshness stamp is not advanced
(`orchestration.ts:35` only runs on success), and the next foreground tries again. One
sample, but it is the path every first-time user takes right after onboarding.

### 5.3 The generated types

`src/types/database.types.ts` (7,788 lines) describes Moosii's schema. Regenerate it from
project `kgidcpuvsktqwwrzyvne` once access exists; do not carry upstream's regenerations
across (§7).

---

## 6. Build identity

### 6.1 What this repo can do to the Moosii app right now

| in the repo | where | consequence |
|---|---|---|
| Moosii's EAS project id | `app.json:47` (`c55619fb-c470-4ae5-9ea5-a4f6156d43bd`) | Every `eas` command here acts on the Moosii project. |
| Moosii's update URL | `app.json:55` | `eas update` publishes to the endpoint installed Moosii apps poll. |
| The slug and owner EAS matches on | `app.json:4, 50`; `app.config.ts:39` | |
| `moosii-production` on channel `production` | `eas.json:42-47` | `eas update --channel production` from this repo would reach installed Moosii apps directly, with no review. `CLAUDE.md` already calls that a release action. |
| `moosii` / `moosii-dev` on `preview` / `development` | `eas.json:21-40` | Same, for testers. |
| Moosii's bundle id as the default identity | `app.json:14, 21`; `app.config.ts:17, 28` | A build here is, to Apple and Google, a new build of Moosii. |
| `appVersionSource: remote` with `autoIncrement` | `eas.json:4, 17, 45` | A production build here would consume Moosii's next build number. |
| Moosii's Supabase URL, anon key and backend URL | `eas.json:25-27, 35-37` | Not a secret, but it means an onward-rn build can be pointed at Moosii's production data by picking the wrong profile. |

I found no sign that anything has been built or published from this fork — `origin/main`
was identical to `upstream/main` before today's one commit — but git cannot show an EAS
build or update, so that is absence of evidence only. The EAS dashboard is the authority.

### 6.2 What must be removed so it never can

1. `app.json:44-49` — `extra.eas.projectId`.
2. `app.json:54-56` — `updates.url`. With no URL, `expo-updates` has nowhere to fetch from.
3. `app.json:4` and `app.config.ts:39` — the `moosii-rn` slug.
4. `app.json:14, 21` and `app.config.ts:27-32` — both Moosii bundle ids and the whole
   `IDENTITY` table.
5. `eas.json:21-68` — all five `moosii*` and `financial*` profiles, credentials included.
6. `README.md:108-110` — the "already linked" paragraph naming the Moosii project id.

Belt and braces, as code for slice 1: have `app.config.ts` throw when the resolved project
id is Moosii's or the bundle id starts with `com.moosii`. A cherry-pick from upstream that
reintroduces either then fails at config time instead of at publish time.

Removing items 1–2 is what makes the repo safe. It also means no EAS build works until
§6.3 is done — acceptable, since slice 1 only needs `expo start`.

### 6.3 What a new, separate EAS project needs

| item | note |
|---|---|
| A new slug | e.g. `onward-rn`. |
| A new project id | Created by `eas init`, which writes `extra.eas.projectId`. It cannot write into `app.config.ts` — the README's move-aside trick at `:112-118` still applies. |
| A new update URL | `https://u.expo.dev/<new id>`, written by `eas update:configure`. |
| A new bundle id and Android package | Mark's decision (Q1). Needs a new App Store Connect app record and a new provisioning profile; the Android keystore is created per project. |
| A new scheme | e.g. `onward`. |
| Channels | Channels are scoped to a project, so `development` / `preview` / `production` can be reused as names. The separation is the project id and URL, not the channel name — which is the opposite of the Moosii / financial situation `CLAUDE.md` warns about. |
| Profiles | Three are enough: dev client, internal preview, store. Each with `EXPO_PUBLIC_SUPABASE_URL=https://kgidcpuvsktqwwrzyvne.supabase.co`, the onward anon key, and `EXPO_PUBLIC_BACKEND_URL=https://moosii-cms-backend-1.onrender.com`. |
| The onward anon key | Not in this repo. Needed for `.env.local` before slice 1 can boot at all: `src/lib/supabase.ts:8-12` throws at load without it. |
| `runtimeVersion` | `appVersion` policy and `1.0.0` can stay (`app.json:5, 51-53`); a new project has its own history. |

`eas init` creates a project on the Expo account. That is an account action and needs
Mark's go.

---

## 7. Bringing fixes over from `upstream`

### 7.1 The convention

- **Fetch only.** `upstream`'s push URL is `DISABLED`; leave it.
- **Cherry-pick, never merge**, once the strip has landed. After it, a merge of
  `upstream/main` would try to resurrect every deleted file.
- **One upstream commit, one onward commit:** `git cherry-pick -x <sha>`. The `-x` appends
  "(cherry picked from commit …)" to the message, which is the audit trail.
- **A ledger.** A short `docs/UPSTREAM.md` recording the last upstream commit reviewed and,
  for each commit since, *taken* or *skipped, because …*. `git log <last-reviewed>..upstream/main`
  is then the to-do list. Without the ledger, a commit skipped on purpose looks identical
  to one nobody has looked at. (`git cherry -v main upstream/main` helps, but only
  recognises commits that applied without change.)
- **Review a batch on a branch**, not on `main`, so a bad pick is one branch deletion.
- **Check after every batch:** `npx tsc --noEmit`, `npx expo-doctor`, and the guard from
  §6.2.

### 7.2 Keep the conflict surface small

The strip decides how painful this is for the life of the fork.

- **Delete whole files; avoid editing shared ones.** §1 is ordered that way.
- **Do not rename internals** (`Mlp*`, `moosies` field names, colour token names). A rename
  conflicts with every later upstream change to that file and the user never sees it.
- **Concentrate onward's wording.** Today user-facing strings are spread through about
  fifteen shared files. Each one onward rewords is a file that will conflict later. Moving
  strings into one copy module would shrink that to a single file — but only if upstream
  does it first, so both repos share the indirection. That is a change to `moosii-rn`,
  which is out of scope here; raised as Q10.

### 7.3 Folders that are synced or generated, never edited here

| path | owner | how to update |
|---|---|---|
| `src/vendor/moosii-games/` (arrives with the games branch) | the `moosii-games` repo | Run its `scripts/sync-to.mjs` against this repo. Never edit; never cherry-pick upstream's re-vendor commits — re-run the sync. `VENDORED.md` records the source commit; `--check` reports drift. |
| `src/content/sudoku-puzzles.json` | generated by `moosii-games` (`make:sudoku`) | Regenerate. Domain-neutral. Runs out on 2027-02-14. |
| `src/content/word-puzzles.json`, `src/content/moment/*.json` | copied from `moosii-games` fixtures | **Onward needs its own**, authored and reviewed there. Do not take upstream's. |
| `src/types/database.types.ts` | the Supabase project | Regenerate from the onward project. Never cherry-pick upstream's: it describes another database, and the games branch reformats all of it (12.5k changed lines). |
| `package-lock.json` | npm | Regenerate after a dependency pick; do not hand-merge. |

Everything else falls into two groups:

- **Shared engine — change only by cherry-pick from upstream:** `src/lib/*`; the lesson,
  quiz, questionnaire and activity hooks and components; `src/components/ui/*`;
  `src/theme/spacing.ts`, `typography.ts`. A bug found here should be fixed in `moosii-rn`
  and picked across, or the two copies drift.
- **Onward-owned — edit freely:** `app/(onboarding)/*`, `app.json`, `app.config.ts`,
  `eas.json`, `assets/*`, `CLAUDE.md`, `README.md`, `docs/*`.

### 7.4 The first pick is the games branch, and its timing matters

`upstream/games-and-moment` touches the tab layout, `StreakRow`, `useStreak`,
`useUserProfile`, `Button`, `OptionPicker` and `featureFlags`, and deletes Village and
Toolbox — the same files the strip touches. Today it merges cleanly. After the strip it
will not.

**Recommendation: take it before the strip.** The catch is that it is not on
`upstream/main` yet, so it may still change before upstream merges it. That is Q7.

---

## 8. Slice plan

S is about half a day, M one to two days, L more. Sizes assume the backend answers in §5
come back "yes".

| # | slice | size | done when |
|---|---|---|---|
| 0 | **Unblock.** Onward anon key into `.env.local`; answers to Q1–Q4; backend confirmations from §5. | S | `expo start` can load `src/lib/supabase.ts` without throwing. |
| 0b | **Take the games branch** (§7.4), both flags off. | S | `tsc` clean; the tab bar is Home / Rewards / Chat. Skip if Q7 says wait. |
| **1** | **Strip and rebrand.** §1 in full; §6.2 removals and the guard; §2.1 identity and §2.2 assets; the four onboarding edits in §4; neutral home intro and empty state; birthday picker range and the "other members" line (§2.6). | **M** | A new email signs in against onward, passes name and (empty) demographics, and lands on a home screen with no parenting or Moosii wording and a sensible empty state. Nothing in the repo names the Moosii EAS project. |
| 2 | **Build identity.** New EAS project, three profiles, first dev-client build. | S | An installable build whose bundle id is not `com.moosii.*`. Needs Mark's go for `eas init`. |
| 3 | **Onboarding content.** Seed onward demographic questions (backend); retry on load failure; surface save failures; optional welcome screen. | M | A new user answers onward's questions and gets a non-empty plan. |
| 4 | **Days played and points wording.** Replace the streak number (§2.4); apply Q3 and Q5. | S client-side, M if it needs a backend view | Missing a day changes nothing the user can see. |
| 5 | **Games for onward.** `onward` domain and puzzles in `moosii-games`; re-sync; replace the `appVariant` lookup; clinician sign-off for Take a Moment; flags on. | M, mostly outside this repo | Sudoku and Take a Moment on; Word of the Day on only with onward puzzles. |
| 6 | **Readability pass.** Type scale, tap targets, visible lesson navigation, accessibility labels, Dynamic Type. | M | Meets the games' own rule everywhere: 18 pt text, 44 pt targets, nothing by colour alone. |
| 7 | **Docs and types.** Rewrite `CLAUDE.md` below the header; rewrite `README.md`; regenerate types; start `docs/UPSTREAM.md`. | S | No inherited section left describing the parenting app. |
| 8 | **Release readiness.** Crash reporting, reviewer demo account, the remaining `ComingSoon` tabs, store listing. | L | Inherited from `CLAUDE.md` §10; none of it is new. |

Slice 1 is deliberately free of anything needing a backend change. Its one external
dependency is the anon key.

---

## 9. Noticed, not fixed

1. **`full_codebase.txt` is tracked** — 19 MB, UTF-16, at the repo root. It is a generated
   dump and would have to be regenerated after every slice to stay true. I did not audit
   its contents.
2. **`useStreak` can throw on `main`.** `row.streak_dates.map(...)` (`useStreak.ts:40`) with
   a column the types call nullable. Fixed on the games branch.
3. **`StreakRow` compares UTC dates to local days.** `toDateString` uses `toISOString()`
   on a local-midnight date (`StreakRow.tsx:17-19`). East of UTC that is the previous day,
   so a completed day is marked on the wrong circle.
4. **A debug log with the auth uid in a write path** — `useSaveUserProfile.ts:36-37`. It
   also costs an extra `auth.getUser()` round-trip on every profile save.
5. **`profile` and `children` are not registered in the authed stack**
   (`app/(app)/_layout.tsx:28-34`), so they get the default header treatment.
6. **Two root-level findings docs describe work this fork will not do:**
   `FINDINGS-financial.md` and `FINDINGS-app-surface.md` (written for a web reader).
7. **`.claude/settings.json` pre-approves `git commit *` and `git checkout *`.** Harmless
   here; noted because it came across with the fork.
8. Everything in `FINDINGS-app-surface.md` §8 not listed as fixed in §0 above still stands.

---

## Open questions for Mark

**Blocking slice 1**

1. **Identity.** App display name, bundle id / Android package, and scheme?
2. **Brand.** Are there onward icon, splash and wordmark files? Does the purple-and-orange
   palette stay? If the art is not ready, should slice 1 ship a plain text wordmark so the
   Moosii mark is gone on day one?
3. **Vocabulary.** What does onward call a lesson, the learning path, and points? Does it
   show points at all?
4. **Distress resources.** Stripping the parent-update flow removes the only screen that
   shows crisis resources. Is shipping with none acceptable for this audience, or does
   onward need its own — and who reviews its wording?
5. **Anon key.** Can I have the onward anon key for `.env.local`? It is public by design,
   but it is not in the repo and nothing boots without it.

**Shaping later slices**

6. **Pre-sign-in screens.** Drop "The problem" and "The solution" outright (my
   recommendation: go straight from welcome to sign-in), or rewrite them? Same for the
   three-slide home intro.
7. **Games timing.** Take `upstream/games-and-moment` now, before the strip (my
   recommendation: it merges cleanly today and will not afterwards), or wait until upstream
   merges it to `main`?
8. **Days played.** What counts as playing — a lesson, an activity, a game? Should the
   seven-day row of circles stay, given that it shows missed days as empty?
9. **Readability.** Is the games' rule (18 pt text, 44 pt targets) the standard for the
   whole onward app? Are invisible tap zones acceptable for lesson navigation?
10. **Shared wording.** Would you accept one upstream change to `moosii-rn` that moves
    user-facing strings into a single module, so the two apps differ in one file rather
    than fifteen?
11. **Housekeeping.** Delete `FINDINGS-financial.md`, `FINDINGS-app-surface.md` and
    `full_codebase.txt` from this fork, or keep them as history?
12. **Is onward free?** The paywall is being stripped. If onward will charge later, where
    in the flow does that go?

**For the backend seat**

13. Does `create_new_user()` exist on the onward project and create both `user` and
    `user_configurations`?
14. Does `POST /mlp/recompute` return promptly for a user with no children? Is the
    age-track / zero-weight hang recorded in `FINDINGS-financial.md` §B.2 still real?
15. Does the onward schema have `user_mlp_not_completed` with `topic_label` /
    `topic_color`, the `completed_items` award trigger and unique index, the `has_seen_*`
    and `daily_reminder_time` columns on `user`, and `lessons.kind` /
    `followup_after_days`?
16. Are the four activity routes deployed on the onward backend?
17. Are onward's demographic questions and track rules seeded — and do any of them need
    multi-select, free text or a date, which the pager cannot ask?
18. Is a 22-second cold start expected on that Render instance? The app allows 30.
