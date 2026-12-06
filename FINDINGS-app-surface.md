Inherited from moosii-rn; describes that app, not onward-rn.

# FINDINGS — the RN app's surface, for the `moosii-web` seat

Investigation only. No code, dependency, config or `CLAUDE.md` change.
Read against this repo at commit `e42607d` on 2026-09-23. Every claim carries a file path
and, where it points at a specific statement, a line number.

Per the brief I did **not** read `moosii-cms-backend` or `moosii-cms`. Anything that needs
their side is marked **needs backend/CMS confirmation**. Statements about database
constraints and RLS below describe what *this app assumes*, verified only from this app's
code — the schema itself is not in this repo.

Written for a reader building a **lesson reader** for a **financial** domain, so each
section ends with what changes on the web.

---

## 1. Auth

**Method: email OTP, two steps, no password, no OAuth, no magic link.**
All of it lives in one screen, `app/(onboarding)/verify.tsx`.

| step | call | file:line |
|---|---|---|
| Request a code | `supabase.auth.signInWithOtp({ email })` | `app/(onboarding)/verify.tsx:43` |
| Verify the code | `supabase.auth.verifyOtp({ email, token: code, type: 'email' })` | `app/(onboarding)/verify.tsx:56` |
| Resend | `signInWithOtp` again | `app/(onboarding)/verify.tsx:160` |

**No redirect URL and no email template dependency.** `emailRedirectTo` is passed nowhere
in the repo (grep for `emailRedirectTo`, `redirectTo`, `makeRedirectUri`: zero hits). The
only `Linking` use is opening distress resources, `src/components/updates/DistressView.tsx:56`.
The app therefore depends only on Supabase's default OTP email containing the 6-digit code.
The `scheme` (`moosii` / `moosii-financial`, `app.config.ts:28,31`) exists for future deep
linking and is not used by auth.

**Storage: Expo SecureStore, via a custom adapter.** `src/lib/supabase.ts:14-18` wires
`getItem`/`setItem`/`removeItem` to `SecureStore`, passed as `auth.storage` at
`src/lib/supabase.ts:22`. `persistSession: true` and `autoRefreshToken: true`
(`:23-24`) mean supabase-js owns refresh entirely; the app contains no refresh logic.
`detectSessionInUrl: false` (`:26`) is explicitly set because RN has no URL to read.

**Session observation.** Two independent `onAuthStateChange` subscriptions, one in the root
guard `app/_layout.tsx:44-45` and one in the authed layout `app/(app)/_layout.tsx:17-18`.
The user id is a separate cached query, `src/hooks/useUserId.ts:6-9`, keyed `['auth','userId']`
with `staleTime: Infinity`, resolved from `supabase.auth.getUser()`.

**Sign-out.** `app/(app)/settings.tsx:18-20`: `supabase.auth.signOut()`, then
`queryClient.clear()`, then `router.replace('/(onboarding)')`. Clearing the cache is
load-bearing — the cached `['auth','userId']` would otherwise outlive the session.
A second sign-out path exists in the duplicate-account branch of
`app/(onboarding)/verify.tsx:120`, which signs out and removes only the `['auth','userId']`
key.

**Profile row creation.** After a successful verify, the app reads its own `user` row by id
(`app/(onboarding)/verify.tsx:83-87`) and, if absent, inserts `user` (`:95`) and
`user_configurations` (`:136`). A `23505` on `user_email_key` is treated as a duplicate
account (`:20-21`, `:26-29`, `:104`). A `user_configurations` row is mandatory: without it the MLP
view returns zero rows (see §5).

**What differs for web**
- SecureStore does not exist. Use the supabase-js default (`localStorage`) or an explicit
  web storage adapter, and set `detectSessionInUrl` according to whether you use a link flow.
- OTP works unchanged in a browser. If the web reader instead wants magic links or a signed
  link, that is a **new** flow — nothing here supports it, and it would need redirect URLs
  configured in Supabase Auth. **Needs backend/CMS confirmation** whether the financial
  project's Auth settings allow it.
- A reader-only web client may not need a `user` profile row at all. Everything in §2 that
  filters on `user_id` does.

---

## 2. Direct Supabase reads and writes

One client, anon key plus the user's JWT: `src/lib/supabase.ts:20`. There is no second
client and no service-role key anywhere in the app.

Every table and view the app touches:

| table / view | R/W | RLS assumption the query relies on | used by |
|---|---|---|---|
| `user` | R | own row; every read filters `id = userId` | `src/hooks/useUserProfile.ts:29-31`, `useFirstTimeFlag.ts:18-21`, `useMlpIntro.ts:17-20`, `useAwardMoosies.ts:15-18` |
| `user` | W | own row | `useSaveUserProfile.ts:24-33`, `useCompleteOnboarding.ts:16-19`, `useAwardMoosies.ts:21-23`, `useFirstTimeFlag.ts:34-36`, `useMlpIntro.ts:33-35`, `verify.tsx:95` |
| `user_configurations` | W | insert own row at signup | `app/(onboarding)/verify.tsx:136` |
| `user_mlp_not_completed` (view) | R | filters `user_id = userId`; view itself applies `mlp_limit` and ordering | `src/hooks/useUpcomingMlp.ts:32-36` |
| `lessons` | R | published content readable by any signed-in user; no user filter | `useLesson.ts:24-27`, `useUpcomingMlp.ts:49`, `useCompletedItems.ts:34` |
| `segments` | R | same; filtered `lesson_id` + `seg_status='complete'` | `useLesson.ts:34-38` |
| `sub_segments` | R | same; filtered `seg_id` | `useLesson.ts:48-51` |
| `quiz_questions` | R | same; filtered `segment_id` + `answer_status='approved'` | `useQuiz.ts:13-16` |
| `quiz_answers` | R | same; filtered `question_id` | `useQuiz.ts:25-27` |
| `questionnaire` | R | same | `useQuestionnaire.ts:15-18`, `useUpcomingMlp.ts:52`, `useCompletedItems.ts:37` |
| `questionnaire_questions` | R | same; `answer_status='approved'` | `useQuestionnaire.ts:25-29` |
| `questionnaire_answers` | R | same; `question_id in (...)` | `useQuestionnaire.ts:38-40` |
| `demographic_questions` + embedded `demographic_answers` | R | config readable by any signed-in user; `is_active` filters | `useDemographicQuestions.ts:34-44` |
| `user_demographic_responses` | W | own rows; upsert on `(user_id, question_id)` | `useSaveDemographicResponse.ts:31-35` |
| `children` | R | `parent_id = userId` | `useUserChildren.ts:24-27` |
| `children` | W | insert with `parent_id = userId`; delete filters `id` **and** `parent_id` | `useAddChild.ts:21-30`, `useRemoveChild.ts:14-17` |
| `completed_items` | R | `user_id = userId` | `useCompletedItems.ts:17-20`, `useCompleteLesson.ts:28-34` |
| `completed_items` | W | insert own row | `useCompleteLesson.ts:46-58`, `useFinishQuestionnaire.ts:82-95` |
| `user_lesson_progress` | W | upsert own row on `(user_id, lesson_id)` | `useCompleteLesson.ts:37-42` |
| `user_questionnaire_progress` | R/W | own row; upsert on `(user_id, questionnaire_id)` | `useQuestionnaireProgress.ts:23-27`, `useUpdateQuestionnaireProgress.ts:19-28`, `useFinishQuestionnaire.ts:25-29, 34-45` |
| `questionnaire_user_answers` | W | batch insert own rows | `useFinishQuestionnaire.ts:60-61` |
| `completed_items_streak` (view) | R | `user_id = userId` | `useStreak.ts:28-31` |
| `starred_items` | R | filters `"user id"` — **column name contains a literal space** | `useFavorites.ts:18-26` |

**Not queried, contrary to the brief's expectation:** `tracks` and `user_active_tracks`.
The app never reads either. `track_name` arrives pre-joined on the MLP view
(`useUpcomingMlp.ts:34`) and is only rendered as a chip
(`src/components/mlp/ItemCard.tsx:48-50`). Track resolution happens entirely server-side.

Every per-user filter above is written explicitly in the query. Per `CLAUDE.md` §5.10 these
filters were load-bearing before per-user RLS existed; they are now redundant but harmless.

**What differs for web**
- A read-only reader needs only the content tables: `lessons`, `segments`, `sub_segments`,
  and, if it renders a quiz, `quiz_questions` and `quiz_answers`. Everything else is
  per-user state.
- If the web reader is unauthenticated or link-authenticated, none of the `user_id`-filtered
  queries work, because RLS returns zero rows to anon. That is the central design decision
  for the web seat and it is not solvable client-side.

---

## 3. Backend calls

**Confirmed: exactly two HTTP calls to `moosii-cms-backend`, and nothing else.** A grep for
`fetch(` across `app/` and `src/` returns two hits (plus `Image.prefetch`, which is image
caching, `app/(app)/lesson/[id].tsx:40`).

Both read the base URL from `process.env.EXPO_PUBLIC_BACKEND_URL` at call time and throw if
it is unset.

### 3.1 `POST /mlp/recompute` — `src/lib/orchestration.ts:34`

- **Auth:** `Authorization: Bearer <access_token>` from `supabase.auth.getSession()`
  (`:25-27`). The server derives the user from the token.
- **Payload:** `{}` — deliberately empty (`:40`), so a user can only recompute their own MLP.
- **Timeout:** `AbortController`, 30 s (`:29-30`); an abort is rethrown as
  `'MLP recompute timed out'` (`:58-59`).
- **Response:** `{ ok, user_id, items_written }` (`:5-9`). Used only for a log line (`:52`)
  and to stamp a local freshness timestamp (`:56`).
- **Fires from three places, all best-effort with catch-and-continue:**
  onboarding completion (`useCompleteOnboarding.ts:28`), questionnaire finish
  (`useFinishQuestionnaire.ts:118`), and cold start / foreground when the local stamp is
  older than 6 hours (`useMlpForegroundRecompute.ts:35`, threshold `src/lib/mlpFreshness.ts:8`).
- **Error envelope expected:** `{ error: { code, message } }` (`:45-48`).

### 3.2 `POST /classify-update` — `src/hooks/useSubmitParentUpdate.ts:44`

- **Auth:** same bearer token (`:36-39`).
- **Payload:** `{ raw_text, child_id }` — no `user_id`, self-scoped server-side (`:53`).
- **Timeout:** 30 s abort, same pattern (`:40-41`).
- **Response fields consumed:** `ack_message`, `distress.tier`, `distress.response`,
  and three change signals (`proposed_enrichments[].applied`, `milestones_recorded`,
  `redundant_questionnaires`) collapsed into a single `mlpChanged` boolean (`:71-73`).
  Classification internals are deliberately ignored (`:11-13`).
- **Gated off by default:** only reachable when `EXPO_PUBLIC_FREEFORM_UPDATES_ENABLED`
  is the literal `'true'` (`src/config/featureFlags.ts:7`), checked at
  `src/components/mlp/UpcomingList.tsx:30`.

**What differs for web**
- Neither call is needed by a reader. `/mlp/recompute` is queue maintenance;
  `/classify-update` is parenting-specific and requires a `child_id`.
- Both are same-origin-agnostic today because RN has no CORS. A browser client would need
  the web origin allowed server-side. **Needs backend confirmation.**

---

## 4. Lesson rendering

### 4.1 Fetch, in three sequential round-trips — `src/hooks/useLesson.ts`

1. `lessons` by id, `maybeSingle()` (`:24-27`). Selects `id, lesson_name, description,
   with_quiz, quiz_onboarding_text, quiz_onboarding_image, points`.
   Throws `Lesson not found` when null (`:31`).
2. `segments` where `lesson_id` matches **and `seg_status = 'complete'`**, ordered by
   `segment_order` ascending (`:34-38`). Then **only the first row is used**
   (`:43`, `const segData = segsData?.[0]`), and a missing one throws
   `No complete segment found` (`:44`).
3. `sub_segments` where `seg_id` matches, ordered by `sequence` ascending (`:48-51`).

**Ordering:** `sequence` is applied server-side in the query, not re-sorted in JS. Card order
is therefore whatever `sequence` says. Note this contradicts `CLAUDE.md` §5.2, which
specifies concatenating sub-segments across *all* complete segments; the code uses one
segment. Today every lesson is single-segment, so the two agree in practice.

The result is flattened to `LessonDetail` (`src/types/domain.ts:24-34`) with `cards:
SubSegment[]` (`:17-22`).

### 4.2 Image resolution — there is none, and none is needed

`sub_segments.image` is passed **straight** to `<Image source={{ uri: card.image }}>`
(`src/components/lesson/SubSegmentCard.tsx:44`). There is no `image_assets` join, no
`supabase.storage`, no `getPublicUrl`, no signed URL anywhere in the app — grep for
`storage.`, `getPublicUrl`, `image_assets`, `signedUrl` returns zero hits.

So the app assumes the column already holds a directly loadable absolute URL. The same
assumption applies to `user_mlp.task_image` (`src/components/mlp/ItemCard.tsx:39`),
`questionnaire.onboarding_image` (`src/components/questionnaire/IntroOutroCard.tsx:33`)
and `questionnaire_questions.image_url` (`src/components/questionnaire/QuestionCard.tsx:39`).

**CONFIRMED — the assumption is correct, and a web reader can rely on it.** The backend's
`api-contract.md` states that `sub_segments.image` is a foreign key to `image_assets.url`,
and that `approve_content_image` writes the **public** URL into that column. So the value is
already a resolved public URL by the time any client reads it: there is nothing for the app
or a web reader to resolve, and no storage call is required. (`CLAUDE.md` §10 still lists
this as an open question — that entry is now stale.)

All card images are prefetched up front to avoid a stale-image flash on advance
(`app/(app)/lesson/[id].tsx:37-41`).

### 4.3 Render tree

`app/(app)/lesson/[id].tsx` → header, `ProgressDots`, a single `GestureDetector`
(`:165`) wrapping either `SubSegmentCard` (`:176`) or `CompletionCard` (`:169`), then
`ProgressBar` (`:181`), with a first-run `LessonIntroOverlay`.

Navigation is tap zones by x-coordinate, not overlaid views: left 20 % previous, right 20 %
next, centre passes through to the scroll view (`:94-104`), composed
`Gesture.Simultaneous(tap, Gesture.Native())`. Transitions are a 150 ms opacity fade driven
by a Reanimated shared value (`:44-60`).

`SubSegmentCard` consumes exactly three fields: `image`, `title`, `content`
(`src/components/lesson/SubSegmentCard.tsx:41-59`). `content` is rendered as Markdown
through `react-native-markdown-display` with an explicit style map (`:14-33`).

**Content fields fetched but never rendered:** `sub_segments.sequence` and `seg_id` (used
only for ordering and the query), `lessons.description` (fetched at `useLesson.ts:25`, used
only in the completion write), `lessons.quiz_onboarding_text` and `quiz_onboarding_image`
(fetched `:25`, mapped `:73-74`, rendered nowhere — the interstitial in `CLAUDE.md` §9.4 was
never built), and `SubSegment.layoutTop`, which is hardcoded to `'text'` at
`useLesson.ts:63` and never read.

**Never fetched at all:** every legacy `segments` field — `title`, `content`, `image_url`,
`video_url`, `takeaway`, `anchor_text`, `ref_link`. The segment query selects `id` only
(`useLesson.ts:35`).

### 4.4 Quiz — `src/hooks/useQuiz.ts`, `app/(app)/quiz/[lessonId].tsx`

Fetched **by segment, not by lesson**: `quiz_questions` filtered `segment_id` plus
`answer_status='approved'` (`useQuiz.ts:13-16`), then one query per question for its answers
(`:25-27`, an N+1 inside `Promise.all`). The segment id is handed over in the URL from the
lesson screen (`app/(app)/lesson/[id].tsx:109`). Note `CLAUDE.md` §5.3 documents this query
as filtering `lesson_id`; the code uses `segment_id`, and the code matches what the backend
writes.

**No ordering on either query** — neither questions nor answers are sorted, and neither table
has a sequence column.

Scoring is entirely client-side: the selected answer's `is_correct` decides correctness
(`quiz/[lessonId].tsx:67-68`), answer states are derived for colouring (`:70-75`), and
per-answer `response` text is shown as feedback (`:150-151`). Nothing is written back —
`quiz_user_progress` is untouched, per `CLAUDE.md` §5.3. `question_explanation` is fetched
(`useQuiz.ts:14`) and never rendered.

### 4.5 Completion — `src/hooks/useCompleteLesson.ts`

Fires at the end of the last card when `with_quiz` is false (`app/(app)/lesson/[id].tsx:72`),
or at the last quiz question's Finish when true (`app/(app)/quiz/[lessonId].tsx:45`).

1. Read `completed_items` for `(user_id, item_id, item_type='lesson')` to detect a retake
   (`:28-35`). This, not `user_lesson_progress`, is the source of truth (`:24-27`).
2. Upsert `user_lesson_progress` `{is_completed: true}` on `(user_id, lesson_id)` (`:37-42`).
3. On first completion only, insert `completed_items` with `item_type:'lesson'`,
   `lesson_id`, `questionnaire_id: null`, `item_name`, `item_description`, `with_quiz`, and
   **`score: 0`** (`:46-58`). Score is always 0 for lessons; the quiz result is never
   persisted.
4. Invalidate `['mlp','upcoming']`, `['completed']`, `['streak']` (`:65-67`), then award
   Moosies on first completion if `points > 0` (`:69-71`).

Disappearance from the queue is a consequence of the `completed_items` insert, since the
MLP view anti-joins on it. The client never deletes from `user_mlp`.

**What differs for web**
- The fetch shape and `LessonDetail`/`SubSegment` types port directly and are the natural
  JSON contract.
- `SubSegmentCard` is the visual spec but not portable code: it depends on a Reanimated
  shared value (`:9-12`) and `useWindowDimensions` (`:38`). The Markdown style map is the
  reusable part; `react-native-markdown-display` is markdown-it underneath, so plain
  markdown-it plus the same element mapping reproduces it.
- Tap zones, fades and image prefetch are all native-shell concerns. A web reader wants its
  own paging.
- Completion writes are per-user and should probably not exist in a read-only reader.

---

## 5. Gating — what decides which lessons a user sees

**The app decides nothing. It renders a pre-computed queue.**

The entire gate is one query: `user_mlp_not_completed`, filtered only by `user_id`
(`src/hooks/useUpcomingMlp.ts:32-36`), with no `.limit()` and no `.order()` because the view
supplies both. Per `CLAUDE.md` §5.6 the view anti-joins `completed_items` and applies
`mlp_limit` from `user_configurations` — which is why a missing `user_configurations` row
yields an empty home screen, and why `verify.tsx:136` inserts one at signup.

Everything upstream of that view is server-side: track resolution, age gating, priority and
weighting. The app reads neither `tracks` nor `user_active_tracks` (§2).

**Where child-age assumptions leak into the app — the complete list**

1. `children` table CRUD, the only place ages are captured: `birth_month` / `birth_year` at
   `src/hooks/useAddChild.ts:25-26`, read back at `src/hooks/useUserChildren.ts:25,34-35`.
2. The two child screens that write them: `app/(onboarding)/info/children.tsx:63,72-73` and
   `app/(app)/children.tsx:58,67-68`, both rendering month/year pickers.
3. **A hard onboarding gate:** Continue is disabled until at least one child exists,
   `app/(onboarding)/info/children.tsx:208-210`. A childless user cannot finish onboarding,
   so `onboarding_complete` never flips and the auth guard loops them back
   (`app/_layout.tsx:74-81`).
4. Youngest-child selection for parent updates:
   `src/components/updates/ParentUpdateCard.tsx:13-21`, feeding `child_id` to
   `/classify-update`.
5. Copy only: "your child's age" in `src/components/mlp/MlpIntroOverlay.tsx:22` and
   `app/(onboarding)/solution.tsx:10`; "Ages 0–3" in `app/(onboarding)/problem.tsx:15`.

**Nothing in the reader path itself reads child age.** `useLesson`, `useQuiz` and
`useCompleteLesson` are all keyed on ids alone. The age dependency is entirely upstream, in
the queue.

**What differs for web**
- Replacing the queue with a domain-configured input means replacing exactly one query, not
  unpicking logic spread through the app.
- The reader path needs no age concept at all.

---

## 6. Config

| value | where read | source |
|---|---|---|
| `EXPO_PUBLIC_SUPABASE_URL` | `src/lib/supabase.ts:5` | `.env.local` locally, `eas.json` per profile |
| `EXPO_PUBLIC_SUPABASE_ANON_KEY` | `src/lib/supabase.ts:6` | same |
| `EXPO_PUBLIC_BACKEND_URL` | `src/lib/orchestration.ts:22`, `src/hooks/useSubmitParentUpdate.ts:33` | same |
| `EXPO_PUBLIC_FREEFORM_UPDATES_ENABLED` | `src/config/featureFlags.ts:7` | same |
| `APP_VARIANT` | `app.config.ts:17` | `eas.json` per profile; defaults to `moosii` |

`src/lib/supabase.ts:8-12` throws at module load when URL or key are missing, so a
misconfigured build fails immediately rather than at first query.

Identity comes from `app.config.ts` layered over the static `app.json`: `name`, `scheme`,
`ios.bundleIdentifier`, `android.package` per variant (`app.config.ts:27-32`), with
`com.moosii.app` and `com.moosii.app.financial`. `app.json` holds the EAS project id
`c55619fb-c470-4ae5-9ea5-a4f6156d43bd` and owner `luckyrolls` (`app.json:41-47`), the plugin
list (`:24-37`) and `typedRoutes` (`:38-40`).

**Hardcoded values, and whether that is a problem**

- **Supabase URL and anon key are literal strings in `eas.json`** (lines 25-26, 35-36 for
  `moosii`; 46-47, 56-57 are the financial placeholders). This is deliberate and documented:
  `.env.local` is gitignored and never reaches EAS Build, and the anon key is public by
  design. Not a leak. The service-role key appears nowhere.
- **Backend URL `https://moosii-cms-backend.onrender.com`** is likewise literal in
  `eas.json:27,37`. Same reasoning.
- **The Supabase URL is also hardcoded in prose** in `CLAUDE.md` §3. Documentation only.
- **`STALE_THRESHOLD_MS`, 6 hours**, `src/lib/mlpFreshness.ts:8` — a tuning constant with a
  comment explaining it. Fine as a constant, but it is the kind of thing that ought to be
  configurable if the web reader adopts the same freshness idea.
- **The 30-second HTTP timeout** is duplicated as a literal in two files,
  `src/lib/orchestration.ts:30` and `src/hooks/useSubmitParentUpdate.ts:40`. Should be one
  shared constant. Listed in §8.

Nothing is hardcoded that should be an env var. The genuine smell is duplication, not
placement.

---

## 7. Parenting-specific vs domain-neutral

Honest split. "Neutral" here means the module contains no parenting concept, not that it is
free of React Native.

| Parenting-specific | Domain-neutral |
|---|---|
| **MLP queue** — `useUpcomingMlp.ts`, `UpcomingList.tsx`, `MlpTabs.tsx`, `MlpHeader.tsx`. The *mechanism* is neutral; the concept of a pre-computed per-parent path is not. | **Auth** — `src/lib/supabase.ts`, `verify.tsx`. Email OTP has nothing parenting-specific. Only the storage adapter is RN-specific. |
| **Children** — `useUserChildren.ts`, `useAddChild.ts`, `useRemoveChild.ts`, both children screens. Pure parenting. | **Lesson reader** — `useLesson.ts`, `SubSegmentCard.tsx`, `ProgressDots.tsx`, `ProgressBar.tsx`, `CompletionCard.tsx`. Lessons, segments, cards, markdown. No parenting concept anywhere. |
| **Demographics** — `useDemographicQuestions.ts`, `useSaveDemographicResponse.ts`, `info/demographics.tsx`. The pager is fully data-driven and neutral in *code*; the question content and the track rules behind it are domain-specific. This one is genuinely config, not fork. | **Quiz** — `useQuiz.ts`, `quiz/[lessonId].tsx`, `AnswerOption.tsx`. Multiple choice, client-side grading. Neutral. |
| **Parent updates / distress** — `useSubmitParentUpdate.ts`, `ParentUpdateCard.tsx`, `ParentUpdateSheet.tsx`, `DistressView.tsx`. Requires `child_id`; distress tiers are a clinical-safety concept. | **Completion** — `useCompleteLesson.ts`, `completed_items` / `user_lesson_progress` writes. Item ids and a score column. Neutral. |
| **Milestones / check-ins** — the `kind === 'checkin'` branch at `questionnaire/[id].tsx:45-46`, `useQuestionnaire.ts:77`, `useFinishQuestionnaire.ts:73`. Inert without check-in content, but the concept is parenting. | **Questionnaire engine** — `useQuestionnaire.ts`, `useQuestionnaireProgress.ts`, `useFinishQuestionnaire.ts` minus the check-in branch. Scored multiple choice driving track actions. Neutral. |
| **Copy and intros** — `MlpIntroOverlay.tsx:17-27`, `QuestionnaireIntroOverlay.tsx:16-19`, `problem.tsx`, `solution.tsx`, `paywall.tsx:16`. | **Infrastructure** — `queryClient.ts`, `errors.ts`, `logger.ts`, `src/theme/*`. Entirely neutral. |
| **Moosies / streak** — `useAwardMoosies.ts`, `useStreak.ts`, `rewards.tsx`, `StreakRow.tsx`. Not parenting as such, but a consumer-engagement layer a financial reader probably does not want. | |

**HealthKit: none found.** No HealthKit code, entitlement or config exists in this repo
(grep for `healthkit`, `entitlements`, `infoPlist`: zero hits). It appears in earlier
planning notes only.

**The honest read.** The reader path — auth, lesson fetch, card render, quiz, completion —
is genuinely domain-neutral and would carry over. But it is a minority of the app by volume,
and it is neutral mainly because it is *thin*: it does ids and content, and everything
opinionated lives server-side in the queue. The parenting-specific column is where most of
the screen count and most of the product sits. A web reader that only reads lessons should
reuse the *shapes* (§4) rather than port modules, because the modules' value is mostly in
their RN shell, which does not travel.

---

## 8. Noticed, not fixed

Nothing below was touched.

1. **`useQuiz` sorts neither questions nor answers** (`src/hooks/useQuiz.ts:13-16, 25-27`).
   With one question this is invisible. Raising the question count makes order
   nondeterministic across loads. Already flagged to Mark separately.
2. **A quiz question with no answers traps the user.** The Next button only renders once an
   answer is selected (`app/(app)/quiz/[lessonId].tsx:157`), so an answerless question can
   never be advanced past and the lesson never completes. `useQuestionnaire.ts:67` filters
   such rows out; `useQuiz` does not.
3. **`useLesson` uses only the first complete segment** (`src/hooks/useLesson.ts:43`) while
   `CLAUDE.md` §5.2 specifies concatenating across all of them. Latent until a lesson gets a
   second segment, at which point cards silently go missing.
4. **One quiz empty-state for four causes** — not approved, none authored, wrong segment, or
   a disabled query all render "No questions available"
   (`app/(app)/quiz/[lessonId].tsx:94-107`). Accepted as backlog by Mark on 2026-09-10.
5. **N+1 on quiz answers** (`src/hooks/useQuiz.ts:22-46`): one round-trip per question. A
   PostgREST embed would make it one.
6. **`useUserId` caches with `staleTime: Infinity`** (`src/hooks/useUserId.ts:7`) and is only
   cleared on explicit sign-out. If a session expires without sign-out, the id survives and
   queries go out with a user filter but no valid JWT.
7. **`useSaveUserProfile` still writes `financials` and `parenting_status`**
   (`src/hooks/useSaveUserProfile.ts:29-30`), and `useUserProfile` still reads them
   (`:30`), although both columns were superseded by the demographic tables. This is the
   pending Slice C cleanup.
8. **A debug log survives in a write path** — `logger.debug('[useSaveUserProfile] update
   result', …)` at `src/hooks/useSaveUserProfile.ts:38`, including the auth uid.
9. **`starred_items` has a column named with a literal space**, `"user id"`
   (`src/hooks/useFavorites.ts:26`). Works, but it is a schema wart every client must know.
10. **`useCompletedItems` orders by `id DESC`** as a recency proxy
    (`src/hooks/useCompletedItems.ts:20`) because no `created_at` was confirmed. Already in
    `CLAUDE.md` §10.
11. **`useRecordAnswer` is a deliberate no-op** (`src/hooks/useRecordAnswer.ts:22-24`) that
    is still called per answer tap (`app/(app)/questionnaire/[id].tsx:30`). Documented, but a
    live call site that does nothing invites confusion.
12. **The 30-second timeout is duplicated** across `src/lib/orchestration.ts:30` and
    `src/hooks/useSubmitParentUpdate.ts:40`.
13. **`quiz_onboarding_text` / `quiz_onboarding_image` are fetched and never rendered**
    (`src/hooks/useLesson.ts:25`, mapped `:73-74`). The interstitial they exist for was never
    built.
14. **`question_explanation` is fetched and never rendered** (`src/hooks/useQuiz.ts:14`),
    though `CLAUDE.md` §5.3 says it should appear after answering.
15. **`SubSegment.layoutTop` is hardcoded** to `'text'` (`src/hooks/useLesson.ts:63`) and
    read nowhere. Dead field on a live type.
16. **Two separate `onAuthStateChange` subscriptions** (`app/_layout.tsx:45`,
    `app/(app)/_layout.tsx:18`) maintain duplicate session state.
17. **`MlpHeader` has a hardcoded `UNREAD_COUNT = 0`** (`src/components/mlp/MlpHeader.tsx:6`)
    behind a non-functional bell. Already in `CLAUDE.md` §10.

---

## Open questions for the backend/CMS seats

- ~~Is `sub_segments.image` always an absolute URL, or sometimes a storage path?~~
  **Closed.** `api-contract.md`: the column FKs to `image_assets.url`, and
  `approve_content_image` writes the public URL there. The app's assumption holds and a web
  reader needs no resolution step. See §4.2.
- Can the financial Supabase project's Auth issue whatever the web reader needs, and would a
  browser origin be allowed against the backend endpoints? **Needs backend confirmation.**
- If the web reader is link-authenticated rather than signed in, every per-user query in §2
  returns nothing under RLS. That is a server-side design question, not an app one.
