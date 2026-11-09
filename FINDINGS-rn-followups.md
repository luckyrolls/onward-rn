# FINDINGS — activity follow-ups in the RN app

Originally written against this repo at commit `b744b4f` on 2026-10-19 and the then-current
`moosii-cms-backend/docs/api-contract.md` §5 and §10 (migration 113). Every claim carries a
file path.

**Revised 2026-11-09** against the contract re-read at migration 115, and for slice 1 having
landed. §2.4 is rewritten: the repeat-`/finish` trap it described is fixed server-side, so
slice 3 is no longer blocked on a decision. Slice 1's shared backend helper
(`src/lib/backend.ts`) is now built, as are the F36 and F45 items from §6 — see the slice
list in §8 for what remains.

Scope note: the backend and CMS were read, not modified. Nothing here proposes reader, CMS
or backend work.

---

## Bottom line

The app is in better shape for this than it looks. Three reasons.

1. **The backend call pattern already exists** and is proven in production for two
   endpoints. The three activity routes need no new infrastructure, only a shared helper to
   stop a third copy of the same twenty lines (§1).
2. **Nothing in the app violates the 112/113 locks.** Every column it writes to `"user"` is
   on the permitted list, it never deletes `completed_items`, and it no longer touches
   `moosies`. I checked each one (§6).
3. **The two hardest-looking integration points are one-line reads.** `lessons.kind` has a
   natural home in a batch query the plan already runs (§3), and the real award is readable
   from `moosie_awards` under the user's own RLS (§5).

The genuine work is new UI: a three-choice end card, a follow-ups card on home, and an
honest points display. The risks are in §8. **Nothing is blocked on a decision any more** —
migration 115 settled the repeat-`/finish` semantics that used to gate slice 3 (§2.4).

---

## 1. Does the app call the backend today?

**Yes — two endpoints, same pattern, no shared helper.**

| endpoint | call site | fires when |
|---|---|---|
| `POST /mlp/recompute` | `src/lib/orchestration.ts:34` | onboarding completion (`useCompleteOnboarding.ts:28`), questionnaire finish (`useFinishQuestionnaire.ts:95`), and cold start / foreground past a 6-hour staleness stamp (`useMlpForegroundRecompute.ts:35`) |
| `POST /classify-update` | `src/hooks/useSubmitParentUpdate.ts:44` | parent-update sheet submit, behind a feature flag (`src/config/featureFlags.ts:7`) |

Both share the same shape, and it is exactly the shape the three activity routes need:

- **Base URL:** `process.env.EXPO_PUBLIC_BACKEND_URL`, read at call time, no trailing slash
  (`orchestration.ts:22`, `useSubmitParentUpdate.ts:33`). Both throw if unset. Supplied per
  build by the EAS profile `env` block, already split Moosii vs financial in `eas.json`, so
  **the per-domain config question is already solved** — nothing to add.
- **Auth:** `Authorization: Bearer <access_token>` from `supabase.auth.getSession()`
  (`orchestration.ts:25-27`, `useSubmitParentUpdate.ts:36-39`). The user is derived from the
  token server-side; no id in the body. This matches §10's requirement exactly.
- **Timeout:** an `AbortController` at 30 s, with `AbortError` mapped to a human message
  (`orchestration.ts:29-30, 58-59`).
- **Errors:** both expect the `{ error: { code, message } }` envelope and surface
  `error.code` (`orchestration.ts:45-48`, `useSubmitParentUpdate.ts:56-59`).

**What adding the activity routes needs:** not much, but do this first.

The 30-second timeout is already duplicated as a literal in two files, and the bearer-token
dance is copied verbatim. A third and fourth copy is the wrong move. **Extract a
`src/lib/backend.ts`** — something like `backendPost<T>(path, body)` returning parsed JSON
and throwing a typed error carrying `code` — and move the two existing callers onto it in
the same slice. That is a refactor of proven code with no behaviour change, and it makes
each activity route a three-line hook.

Two details the helper must get right, because the activity routes care about error codes in
a way the existing two do not: `/finish` can return `400 no_followup_configured` (a "later"
tap on an activity with no `followup_after_days`) and `/answer` can return
`409 followup_lapsed`. Both are **expected user-facing states, not failures**, so the error
type must carry the code to the caller rather than collapsing to a generic message the way
`src/lib/errors.ts` does.

---

## 2. Lesson completion flow, end to end, and where an activity branches

### 2.1 The path today

```
lesson/[id].tsx                       the card pager + tap zones
  goNext() at the last card  :65-76   fires completion when withQuiz === false  (:72)
                                      then fades to the end card               (:74)
  CompletionCard             :169      "Lesson complete!" / "Ready for the quiz?"
  handleContinue()           :106-112  withQuiz → replace() to the quiz; else router.back()
quiz/[lessonId].tsx
  handleNext() on the last question :39-65   fires completion when withQuiz === true (:45)
  QuizCompletionOverlay      :169-174  points + balance, then router.back()
useCompleteLesson.ts                   the single write path for both
```

`useCompleteLesson` reads `completed_items` for an existing row (`:33-38`), upserts
`user_lesson_progress` (`:42-46`), inserts `completed_items` on first completion
(`:54-72`) treating `23505` as already-completed, and invalidates four query keys
(`:78-83`).

### 2.2 Where the activity branch goes

**In `useCompleteLesson`, not in the screens.** The screens already call one function for
both the quiz and no-quiz cases, and §10 says every choice writes the ordinary completion,
so the branch belongs where the write lives. Two shapes work:

- **Preferred — a sibling hook, `useFinishActivity(lessonId, choice)`**, that POSTs
  `/activities/:lessonId/finish` and leaves `useCompleteLesson` untouched. §10 states
  `/finish` "ensures the `completed_items` row exists (inserts it, or accepts one RN already
  wrote; never fails on 23505)", so the server does the completion write and the client does
  not need to. Cleanest separation: a lesson completes locally, an activity completes
  server-side.
- **Alternative — a `kind` parameter on `useCompleteLesson`** that calls the route instead
  of inserting. Fewer files, but it mixes two transport styles in one hook and the
  invalidation set then has to differ by branch anyway.

Either way the hook needs `lessons.kind`, which `useLesson` does not currently select
(`useLesson.ts:25`). Adding `kind` there is a one-word change and gives
`LessonDetail.kind` (`src/types/domain.ts:24-34`) for the screens to branch on.

### 2.3 What the end card needs

`CompletionCard` today takes three props and renders one button
(`src/components/lesson/CompletionCard.tsx:4-8` and mounted at `lesson/[id].tsx:169`): `lessonName`, `withQuiz`, `onContinue`.
For an activity it needs **three choices** mapping to the `choice` body values:

| button | `choice` | what §10 does |
|---|---|---|
| "I did it" | `did_it` | status `done`/`self`, pays `lessons.points` as `activity_did_it` |
| "I'll do it later" | `later` | status `committed`, `due_at = now + followup_after_days` |
| "Not for me" | `not_for_me` | status `skipped`, pays nothing |

Constraints that shape the UI, both from §10:

- **"I'll do it later" must be hidden when `followup_after_days` is NULL.** Otherwise the
  tap returns `400 no_followup_configured`. So the card needs that field too, which means
  adding `followup_after_days` to the `useLesson` select alongside `kind`.
- **The award is not `lessons.points` at completion time.** An activity's completion pays
  **0**; the points arrive with the `did_it` choice. So a card that shows "+N Moosies" on
  anything other than the `did_it` branch is lying. See §5.
- This collides with CLAUDE.md §4.1 if done carelessly: three buttons plus conditional
  rendering invites wrapper nesting. One `<View>` with `gap` holding three `Pressable`s is
  the shape to keep.

### 2.4 Repeat `/finish` calls — RESOLVED by migration 115

**This section previously described a trap that no longer exists.** It was written against
the pre-115 contract, where a repeat `/finish` was a no-op *whatever choice was sent*, so a
user who tapped "later" and later tapped "I did it" on the end card was paid nothing. That
was the blocking product question (old Q1). Migration 115 (F44) closed it server-side.

Current behaviour, per `api-contract.md` §10:

| repeat call | result |
|---|---|
| `did_it` on a **`committed`** row | resolves it exactly like `answer(did_it)`: `done` / `self`, `resolved_at` now, `activity_did_it` **paid once**. The updated row comes back with `awarded` = the payment. |
| `later` or `not_for_me` on any row | no-op, existing row returned unchanged, `awarded: 0` |
| anything on a `done` or `skipped` row | no-op, same. **`skipped` is final in v1.** |

Migration 115 also gave `/finish` parity with the app's own completion (F42): the first call
upserts `user_lesson_progress {is_completed: true}` as well as ensuring the `completed_items`
row, all in one transaction.

**What this means for the client.** The response *always* carries the row, including
`followup.status` and `due_at`. So a reopened activity does not need the app to guess or to
suppress re-entry: read the status and render the matching state. The end card's three
choices are for an activity with no follow-up row yet; anything else shows where it already
stands. "I did it" is safe to offer on a `committed` row, because `/finish` now resolves and
pays it.

**F49, minor and benign.** A row resolved more than 14 days ago can reopen showing the three
choices again. Every tap in that state is a no-op returning the existing row with
`awarded: 0`, so nothing is double-paid and nothing is corrupted — it is a cosmetic
inconsistency, not a correctness problem, and not worth special-casing in v1.

---

## 3. The plan rows, and where a "Do" badge reads `kind`

`kind` is deliberately **not** on `user_mlp` (contract invariants 1 and 8), so it has to be
read from `lessons` by id. The app already does exactly that:

`useUpcomingMlp.ts:47-55` batch-fetches `lessons` by the plan's lesson ids, purely to get
live `description` values, then maps them in at `:62-80`. **Adding `kind` to that select
costs one word and no extra round-trip** — the ideal insertion point. `MlpItem`
(`src/types/domain.ts:1-12`) gains `kind: 'lesson' | 'activity'`.

The badge itself renders in `src/components/mlp/ItemCard.tsx`, which already has the
pattern: `TopicChip` at `:30` for the `chip` variant and a track chip at `:48-51` for the
default. A "Do" badge sits beside those. Note `ItemCard` has two layout variants and the
plan list uses `variant="chip"` (`UpcomingList.tsx:28`), so the badge needs placing in both
or deliberately only in the one the plan uses.

`useCompletedItems.ts` and `useFavorites.ts` also build `MlpItem` values and would need a
`kind` default; neither batch-fetches `lessons` the same way, so they would show no badge
unless extended. Low priority — neither is the plan.

---

## 4. Home screen and the follow-ups card

Current layout, `app/(app)/(tabs)/index.tsx:13-21`: `MlpHeader`, `StreakRow`, `MlpTabs`, plus
a first-run overlay. `MlpTabs` owns the Upcoming / Completed / Favorites switch and renders
`UpcomingList` for the first tab.

**Two placements, and they differ in an important way.**

- **Above `MlpTabs`, in `index.tsx`** — a peer of `StreakRow`. Follow-ups are "never part of
  the plan" (§10), so a surface outside the tabbed plan matches the model, and it stays
  visible whichever tab is selected. This is my recommendation.
- **As `ListHeaderComponent` on `UpcomingList`** (`UpcomingList.tsx:30`, where
  `ParentUpdateCard` already sits behind its flag). Cheaper, scrolls with the plan, but
  places follow-ups *inside* the plan list, which is precisely the conflation §10 warns
  against. It also competes with `ParentUpdateCard` for the one header slot.

The data comes from `GET /activity-followups/due`, which returns the user's due rows soonest
first, already filtered for asks-exhausted and grace (`user_activity_followups_due` does the
lapse maths server-side). So the hook is a plain `useQuery` with no client-side date logic —
and it must **not** try to recompute "lapsed", which §10 says is derived and never stored.

**Invalidations after an answer.** `POST /activity-followups/:id/answer` can pay
`activity_did_it`, so the answer mutation must invalidate:

| key | why |
|---|---|
| the new follow-ups key | the row leaves `due` on `did_it`, or gets a new `due_at` on `not_yet` |
| `['userProfile', userId]` | the balance moved; this is the same key `useCompleteLesson.ts:84` already invalidates |
| `['completed', userId]` | only if the completion row is newly written, which for the follow-up path it is not — the completion landed at end-card time. Safe but redundant. |
| `['mlp','upcoming', userId]` | **not needed.** Follow-ups never enter `user_mlp`, and the activity already left the plan when it was completed. Invalidating it anyway is harmless but signals a wrong mental model. |

A `not_yet` answer pays nothing, so strictly only the follow-ups key needs invalidating
there. Invalidating the profile unconditionally is simpler and costs one cheap query.

---

## 5. Points display — every optimistic site (F34)

Three places show a points or balance number. Two are honest, one is not.

| site | what it shows | status |
|---|---|---|
| `app/(app)/quiz/[lessonId].tsx:27, 42-44, 171` (reset attempt at `:54`) | `pointsEarned`, seeded optimistically from `lesson.points` before the server has paid | **Wrong for activities.** An activity pays 0 at completion, so this would claim points never awarded. |
| `src/components/quiz/QuizCompletionOverlay.tsx:25-29` | "+N Moosies earned for completing this lesson" | Same optimism, inherited via the prop. |
| `app/(app)/(tabs)/rewards.tsx:8, 21` and `QuizCompletionOverlay.tsx:40-41` | the balance from `useUserProfile` | **Correct already.** `user.moosies` is the server's ledger balance, and both completion hooks now invalidate it. |

The optimistic path also carries a comment admitting it (`quiz/[lessonId].tsx:42-43`) and a
correction step that sets it to 0 on a retake. That correction no longer has a signal to work
from, because `useCompleteLesson` returns `wasAlreadyCompleted` but the award amount is now
decided server-side.

**How to show the server's award instead.** The ledger is readable: §5 of the contract states
"a signed-in user reads **their own** ledger rows". So `moosie_awards` filtered to the user,
`reason = 'completion'` (or `'activity_did_it'`), gives the actual amount. Two options:

- **Read the response.** `POST /activities/:lessonId/finish` returns `awarded: number`
  directly, and so does `/answer`. For activities this is free and exact — no extra query,
  no race. **Use this wherever an activity is involved.**
- **Read the ledger.** For ordinary lessons and questionnaires there is no response to read,
  because the award is a trigger side effect. A short `moosie_awards` query after the
  completion, or simply showing the *balance delta* rather than a claimed award, closes it.
  Simplest honest version: drop the "+N" entirely and show only the new balance, which is
  already correct.

My recommendation: stop predicting. Show the balance, and show "+N" only where a route
handed back a real `awarded` value.

---

## 6. Other writes, checked against the 112/113 locks

I checked every client write against the contract. **Nothing is currently broken.**

**`"user"` — permitted (migration 112).** The contract's UPDATE list is `display_name`,
`name`, `gender`, `parenting_status`, `financials`, `birth_date`, `onboarding_complete`,
`has_seen_mlp_intro`, `has_seen_lesson_intro`, `has_seen_questionnaire_intro`. What the app
writes:

| columns | call site | permitted? |
|---|---|---|
| `display_name`, `name`, `gender`, `parenting_status`, `financials`, `birth_date` | `useSaveUserProfile.ts:24-33` | yes |
| `onboarding_complete` | `useCompleteOnboarding.ts:16-19` | yes |
| `has_seen_mlp_intro` | `useMlpIntro.ts:33-35` | yes |
| `has_seen_lesson_intro`, `has_seen_questionnaire_intro` | `useFirstTimeFlag.ts:34-36` | yes |

Two latent hazards rather than live bugs. **`useFirstTimeFlag` writes a dynamic column**
(`{ [column]: true }`), so the next `has_seen_*` flag anyone adds fails with 42501 at
runtime, inside a best-effort mutation that swallows errors — a silent no-op. And
`parenting_status` / `financials` are dead columns still being written; they are on the grant
list today, so if a future migration trims them, `useSaveUserProfile` starts failing.

**`"user"` INSERT — permitted but near-dead.** `verify.tsx:95-100` inserts `id`, `email`,
`daily_reminder_time`, `onboarding_complete` — exactly the permitted INSERT set, own uid
only. But the contract notes `new_user_trigger` on `auth.users` normally creates the row
already, so "RN's insert is the fallback". In practice it usually hits the duplicate path,
which `b744b4f` now handles as the duplicate-account case. Worth re-reading that branch in
light of the trigger: a 23505 there may mean "the trigger beat me", not "a second auth
account exists", and those deserve different messages. **This is the sharpest finding in
this section.** Open question Q3.

**`user_configurations` INSERT — dead (F36).** `verify.tsx:135-145` inserts a config row with
hardcoded defaults. Backend migration 088 records that the trigger already creates this row
and "on Moosii the trigger's row wins (the app's later insert hits the primary key and is
only logged)". So this is a guaranteed-failing insert whose error is swallowed at `:147-149`.
It should go, and CLAUDE.md §5.7's "must be inserted at signup" instruction is now stale and
actively misleading. Removing it is a small, safe slice.

**`completed_items` — compliant with F37.** The app inserts only
(`useCompleteLesson.ts:49-72`, `useFinishQuestionnaire.ts:78`). It never deletes; the only
`delete` match in the codebase is the word inside a comment
(`useCompleteLesson.ts:30`). No change needed.

**`moosies` — no client write.** Removed in `b744b4f`. Confirmed by grep: no update, insert
or upsert touches it anywhere.

---

## 7. Push notifications

**Nothing exists.** `expo-notifications` is not a dependency, is not in `app.json` plugins,
and no permission request, token registration or notification handler appears anywhere in
`app/` or `src/` — grep for `expo-notifications`, `Notifications.`, `push_token`, `fcm`
returns zero hits in source.

The database carries FCM-era leftovers nothing writes: `user.fcm_token`, roughly fifteen
`*_push_notifications` / `*_in_app_notifications` preference booleans, and the
`notification_log` / `notifications` tables. The app sets only `daily_reminder_time` at
signup and reads none of the rest. There is no server-side sender in the backend either.

**Could a "follow-up due" push reuse it later?** There is nothing to reuse — it would be
greenfield. What it would take: add `expo-notifications` and its plugin, request permission,
obtain and persist an Expo push token, and build a sender. Two notes specific to this
feature. Persisting the token needs a **new column grant**, because `fcm_token` is explicitly
on the 112 deny list, so it is a backend migration, not an app change. And §10 says
follow-ups are evaluated on read, with "nothing runs on a schedule" — so a push would need a
scheduler the backend does not have. Also note `CLAUDE.md` §2 lists push notifications as
out of scope for v1.

Reporting only, as asked. The practical near-term substitute is the home-screen card in §4,
which needs none of this.

---

## 8. Proposed build order

Five slices, ordered so each is independently shippable and the riskiest UI decision comes
after the plumbing is proven.

**Slice 1 — `src/lib/backend.ts`, and move the two existing callers onto it. ✅ DONE
(2026-11-09).** A typed `backendPost` carrying the error `code` through, one
`BACKEND_TIMEOUT_MS`, one bearer-token path, and `BackendError` /
`BackendTimeoutError` / `BackendNoSessionError`. Both existing callers moved with no
behaviour change; error wording stayed with them. No new routes called.

**Slice 2 — `kind` on the plan, plus a "Do" badge.**
`useUpcomingMlp` gains `kind` in the existing batch select, `MlpItem` gains the field,
`ItemCard` renders the badge. Read-only, no new endpoint, immediately visible. Also add
`kind` and `followup_after_days` to `useLesson` here so slice 3 has them.

**Slice 3 — the activity end card and `/finish`.**
`useFinishActivity`, the three-choice `CompletionCard` branch, hiding "later" when
`followup_after_days` is NULL, and routing activities away from the local `completed_items`
insert. **No longer blocked** — migration 115 settled the repeat-call semantics (§2.4), so
render from the `followup.status` the response returns: three choices when there is no row
yet, the existing state otherwise, and "I did it" stays live on a `committed` row because
`/finish` now resolves and pays it.

**Slice 4 — the follow-ups card on home.**
`GET /activity-followups/due` as a query, the card above `MlpTabs`, and
`/activity-followups/:id/answer` with the invalidations in §4. Depends on slice 1 only, so
it could run in parallel with slice 3 if two people were on it.

**Slice 5 — honest points (F34).**
Drop the optimistic `+N`, show `awarded` where a route returns it, show the balance
otherwise. Small, and best done after slice 3 exists to supply a real `awarded`.

**Unordered, independent: ✅ DONE (2026-11-09).** The dead `user_configurations` insert is
removed and CLAUDE.md §5.7 now says the row is created server-side by `create_new_user()`,
with an explicit "do not add a client insert back" (F36). The onboarding 23505 branch is
fixed too (F45, and Q3 below): a conflict on our own id means the sign-up trigger already
made the row and is success; only `user_email_key` is a real duplicate. CLAUDE.md and
README are on SDK 58.

### Risks

1. **Rendering the end card without reading `followup.status`** (§2.4). The old trap here —
   a repeat "I did it" paying nothing — was fixed by migration 115, so the remaining risk is
   milder: show the three choices for an activity that already has a row and the user sees
   taps that silently do nothing. The response carries the status; use it.
2. **No device baseline.** This project has still never produced a native build; verification
   has been Expo Go throughout. Four new server round-trips arrive with no established way to
   test them beyond manual taps.
3. **Error codes as UI states.** `no_followup_configured` and `followup_lapsed` are normal
   outcomes. `src/lib/errors.ts` flattens everything to three generic strings, so the helper
   in slice 1 must preserve codes or slice 3 and 4 will show "Something went wrong" for
   expected states.
4. **Three card variants in one component.** `CompletionCard` would serve lesson, quiz-intro
   and activity. Against CLAUDE.md §4.1 that is where wrapper nesting creeps in; a separate
   `ActivityCompletionCard` may be the flatter answer.
5. **`useFirstTimeFlag`'s dynamic column** will silently no-op on any new flag added after
   112. Not this feature's problem, but this feature may well want a new `has_seen_*` flag
   for a follow-ups intro — and it would fail quietly.

---

## 9. Open questions

- ~~**Q1 — what does a re-opened committed activity show?**~~ **Closed by migration 115**
  (§2.4): the `/finish` response carries `followup.status`, so the client renders the row's
  existing state, and "I did it" on a `committed` row resolves and pays. Nothing blocks
  slice 3.
- **Q2 — where does the follow-ups card live?** Above `MlpTabs` (my recommendation, matches
  "never part of the plan") or as the Upcoming list header (cheaper, but conflates, and
  contends with `ParentUpdateCard`).
- ~~**Q3 — does `verify.tsx`'s duplicate-account branch still mean what it says?**~~
  **Closed and fixed (2026-11-09, F45):** it did not. A 23505 on our own id means
  `create_new_user()` already wrote the row, which is the normal path, and the branch was
  telling such users to sign in with an account that was already theirs. The two cases are
  now told apart by re-reading our own row rather than by constraint name. Original note:
  With
  `new_user_trigger` creating the `"user"` row, a 23505 on the app's insert may simply mean
  the trigger won the race, which is not a duplicate account and should not tell the user to
  sign in with an existing one. Needs confirming against the trigger's behaviour.
- **Q4 — should the `+N Moosies` idea survive at all?** For ordinary lessons the client
  cannot know the award without a second query. Showing only the balance is honest, simpler
  and always correct.
- **Q5 — is a follow-ups intro overlay wanted?** The app has three `has_seen_*` overlays
  already. A fourth needs a column grant (§6), so it is a backend ask, not an app change.
