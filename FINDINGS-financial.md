Inherited from moosii-rn; describes that app, not onward-rn.

# FINDINGS — per-build config + `demo/financial` branch scope (app side)

Investigation only. No code changed, no branch created, no EAS profile created, no push.
Read against this repo at commit `210b40a` on 2026-09-09. Every claim carries a
`file:line` ref. Where a claim depends on the backend, it cites the backend's companion
document `moosii-cms-backend/FINDINGS-financial.md` (commit `3442d78`) as **[BE §x]**
rather than repeating it.

Framing reminder from the brief: the `demo/financial` branch is demo-only. The primary
surface for the financial partner is a web lesson reader on the backend [BE §E]. Section A
is the only part that lands on `main`.

---

## A. Per-build config

### A.1 How it is set today

| concern | where | value / mechanism |
|---|---|---|
| Supabase URL | `.env.local` → `src/lib/supabase.ts:5` | `process.env.EXPO_PUBLIC_SUPABASE_URL` |
| Supabase anon key | `.env.local` → `src/lib/supabase.ts:6` | `process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY` |
| API base URL | `.env.local` → `src/lib/orchestration.ts:22`, `src/hooks/useSubmitParentUpdate.ts:33` | `process.env.EXPO_PUBLIC_BACKEND_URL` (read at call time, no trailing slash) |
| Feature flag | `.env.local` → `src/config/featureFlags.ts:7` | `EXPO_PUBLIC_FREEFORM_UPDATES_ENABLED === 'true'` |
| iOS bundle ID | `app.json:19` | `com.moosii.app` (static JSON) |
| Android package | `app.json:23` | `com.moosii.app` (static JSON) |
| URL scheme | `app.json:7` | `moosii` |
| EAS project link | `app.json` | **none** — no `extra.eas.projectId`, no `owner`; `eas init` has never been run |
| EAS build profiles | — | **no `eas.json`** in the repo or in git history |
| Dynamic config | — | **no `app.config.js/ts`**; config is the static `app.json` |
| Native projects | — | no `ios/` or `android/` dirs → pure managed workflow, natives are generated at build |
| EAS CLI | — | not in `node_modules/.bin`, not on PATH |
| Entitlements / HealthKit / infoPlist | — | **nothing** in `app.json` or source (grep for `entitlements`, `infoPlist`, `healthkit` → 0 hits) |

Mechanics that matter for the change:

- `EXPO_PUBLIC_*` vars are inlined into the JS bundle at build time. `supabase.ts:8-12`
  throws at module load if URL or anon key are missing, so a build with no env does not
  boot.
- `.env.local` is gitignored (`.gitignore:3`) **and EAS Build honours `.gitignore` when it
  uploads the project**, so an `eas build` run today would ship with **no env at all** and
  crash at `supabase.ts:9`. Any EAS profile must carry the env itself (see A.2).
- The Supabase session is persisted through the SecureStore adapter
  (`src/lib/supabase.ts:14-18`) under the client's default key, which embeds the project
  ref. Two builds with different bundle IDs get separate keychain namespaces regardless, so
  a Moosii session can never leak into the financial build or vice versa. The MLP freshness
  stamp is also per-user (`src/lib/mlpFreshness.ts:12-14`).
- The anon key is documented as safe to bundle (`CLAUDE.md` §3, RLS protects data). It can
  therefore live in a versioned `eas.json` `env` block; only the service-role key is a
  secret, and the app never holds one.

### A.2 Smallest change — second EAS profile + bundle ID (this becomes the next slice on `main`)

Recommended pattern: **one EAS project, two app variants**, selected by an `APP_VARIANT`
env var (the Expo-documented "app variants" pattern). Everything that must differ per
build is already env-driven except the identity fields in `app.json`, so the slice is
small:

1. **`app.json` → `app.config.ts`** (delete `app.json`). Read
   `process.env.APP_VARIANT ?? 'moosii'` and switch only:
   - `name` (`Moosii` vs the partner-facing name),
   - `ios.bundleIdentifier` / `android.package` (`com.moosii.app` vs e.g.
     `com.moosii.financial`),
   - `scheme` (`moosii` vs `moosii-financial`, so both can be installed side by side),
   - optionally `icon` / `splash` / `adaptiveIcon` per variant.
   Keep `slug: moosii-rn` identical for both — variants share one EAS project and one
   `projectId`. Everything else in the config stays verbatim. This file is also the single
   place any future entitlement (HealthKit or otherwise) would be keyed off the variant —
   in managed workflow the entitlements plist is generated from this config at prebuild,
   so "keyed off bundle ID" reduces to "inside the same `switch`". Nothing needs keying
   today.
2. **`eas init`** once, to write `extra.eas.projectId` into the config (requires an Expo
   account; do it on `main`).
3. **New `eas.json`** with two build profiles, e.g. `moosii` and `financial`, each with an
   `env` block:
   `APP_VARIANT`, `EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_ANON_KEY`,
   `EXPO_PUBLIC_BACKEND_URL`, `EXPO_PUBLIC_FREEFORM_UPDATES_ENABLED=false`.
   The `moosii` profile carries the values currently in `.env.local`; the `financial`
   profile carries the second Supabase project's URL/anon key and the second backend URL
   (see A.3 for why it must be a second backend). Add `"extends"` for a shared
   `distribution: internal` base if useful.
4. **Local dev stays as is** for Moosii (`.env.local`). Expo's dotenv loading only knows
   `NODE_ENV` modes (`.env.development` etc.), not arbitrary variants, so local financial
   dev is done by exporting the four vars in the shell before `expo start`, or by running
   the `financial` EAS profile only. Document this in `CLAUDE.md` §3; do not add a second
   dotenv scheme.
5. **Optional cheap guard** (recommended, ~10 lines): at boot, assert that
   `EXPO_PUBLIC_SUPABASE_URL`'s host matches the variant's expected project ref and throw
   otherwise, next to the existing check at `supabase.ts:8-12`. This turns a cross-wired
   profile (Moosii bundle pointed at the financial project) into an immediate crash rather
   than a silent wrong-database sign-in. Mirrors the backend's proposed `DOMAIN` boot
   validation [BE §D.2].
6. **`CLAUDE.md` §3** currently hard-codes the Moosii Supabase URL and says "anon key in
   `.env.local`"; update it to describe the variant/profile split.

Not needed: no code under `src/` changes for the variant split. Hooks, orchestration, and
the feature flag already read env at the right boundaries.

### A.3 Shared-surface check — what must be verified on the Moosii build afterward

The one non-obvious coupling: **the backend verifies app JWTs against its own Supabase
project.** `verifyAnyUser` calls `supabase.auth.getUser(token)` on the backend's
service-role client (`moosii-cms-backend/src/middleware/jwtAuth.ts:40-47`), whose URL is
that deployment's `SUPABASE_URL`. A token minted by Supabase project 2 is rejected with
401 by the Moosii backend, and `triggerMlpRecompute` surfaces that as
`MLP recompute failed: unauthorized` (`src/lib/orchestration.ts:44-49`). So:

- the `financial` profile's `EXPO_PUBLIC_BACKEND_URL` must point at a **second backend
  deployment** configured with project 2's `SUPABASE_URL` / service-role key
  [BE §D, BE risk 6]. One backend cannot serve both projects without a change to its auth
  layer, which is out of scope here.

Regression list for the **Moosii** build after the slice lands (the `moosii` profile must
be byte-for-byte equivalent to today's `.env.local` build):

1. **Bundle ID unchanged** (`com.moosii.app`) so TestFlight/Play installs upgrade in place
   and the keychain session survives. Confirm in the built IPA/AAB, not just the config.
2. **OTP sign-in** end to end (`app/(onboarding)/verify.tsx`): code arrives from project 1,
   `user` row (`verify.tsx:91-99`) and `user_configurations` row (`verify.tsx:107-118`)
   are created for a fresh email, AuthGuard routes to `info/name`.
3. **Home list populates** from `user_mlp_not_completed` (`src/hooks/useUpcomingMlp.ts:32-36`)
   for an existing user — proves the anon key and RLS are the same project.
4. **Recompute succeeds**: onboarding completion (`src/hooks/useCompleteOnboarding.ts:28`)
   and questionnaire finish (`src/hooks/useFinishQuestionnaire.ts:118`) log
   `mlp-recompute` with `itemsWritten` (`orchestration.ts:52`), and the cold-start
   foreground recompute (`app/(app)/_layout.tsx:14` → `useMlpForegroundRecompute`) does the
   same after the 6h stamp expires. A 401 here means the backend URL and Supabase project
   are cross-wired.
5. **Feature flag stays off** in the production profile (`featureFlags.ts:7` must read
   `false`; the parent-update card at `src/components/mlp/UpcomingList.tsx:30` must not
   render).
6. **Sign-out → sign-in** round trip (`app/(app)/settings.tsx:20`) still lands on
   `/(onboarding)` then back into the app, proving SecureStore keys were not renamed.

---

## B. Parenting flow map

### B.1 Who creates or reads `children`

| surface | file | operation |
|---|---|---|
| Onboarding step 4 | `app/(onboarding)/info/children.tsx` | reads via `useUserChildren`, creates via `useAddChild`, deletes via `useRemoveChild`; **Continue is disabled until ≥1 child** (`:208-210`) |
| Settings → Children | `app/(app)/children.tsx` (entry `app/(app)/settings.tsx:44-47`) | same three hooks; add/remove only, no gate |
| Parent-update card | `src/components/updates/ParentUpdateCard.tsx:32-35` | reads children, picks the youngest, passes `childOptions` to `ParentUpdateSheet` |
| Parent-update sheet | `src/components/updates/ParentUpdateSheet.tsx:37-75` | child picker; submits `childId` to `POST /classify-update` (`src/hooks/useSubmitParentUpdate.ts:56`) |
| Data hooks | `src/hooks/useUserChildren.ts:21-26`, `useAddChild.ts:20-28`, `useRemoveChild.ts:14-18` | `children` table, `parent_id = auth uid`; query key `['children', userId]` |

No other file touches `children`. The MLP home, lesson, quiz and questionnaire screens
never read it.

Note: the `user` table also carries `birth_month`/`birth_year` columns
(`src/types/database.types.ts`, `user` Row) but the app never writes them; the child's
age lives only in `children`.

### B.2 What happens with zero children

| site | app behaviour | notes |
|---|---|---|
| **Onboarding** | **Hard block.** `info/children.tsx:208-210` disables Continue while `children.length === 0`, so the user can never reach `paywall.tsx` and `useCompleteOnboarding` never runs. `onboarding_complete` stays `false` and AuthGuard (`app/_layout.tsx:74-81`) keeps redirecting to `info/name` forever. | This is the only place the app itself refuses to proceed. Everything below assumes onboarding was completed by some other path. |
| **Recompute** (`triggerMlpRecompute`) | App side is child-agnostic: empty body, JWT only (`orchestration.ts:25-42`). Whatever the server returns is logged; failures are swallowed by every caller (`useCompleteOnboarding.ts:28-32`, `useFinishQuestionnaire.ts:117-122`, `useMlpForegroundRecompute.ts:34-40`). | Server side: 200 with 0 items or an unweighted plan, age gate fully open, milestone suppression off, and a **reproduced hang** if any active track has `track_type='Age'` or `weight=0` [BE §A summary, BE risk 1-2]. The app would see that hang as a 30s `AbortError` (`orchestration.ts:29-30,58-59`) on every foreground and continue with a stale/empty snapshot. |
| **MLP list** (`useUpcomingMlp.ts`) | Reads the `user_mlp_not_completed` view only; renders whatever comes back. Zero rows → the copy "You're all caught up! New lessons coming soon." (`UpcomingList.tsx:38-44`). | Requires a `user_configurations` row (`CLAUDE.md` §5.7), which `verify.tsx:107-118` inserts — unrelated to children. |
| **Lesson reader** (`useLesson.ts`, `lesson/[id].tsx`) | No dependency on children, age or milestones. Three Supabase reads keyed on `lessonId` only (`useLesson.ts:24,34,48`). | Age gating is applied upstream by the MLP; the client trusts the queue (`CLAUDE.md` §5.2). |
| **Quiz / questionnaire** | No children dependency. The questionnaire screen branches on `questionnaire.kind === 'checkin'` (`questionnaire/[id].tsx:45-46`, `useQuestionnaire.ts:77`, `useFinishQuestionnaire.ts:73`) to skip resume and write `score = 0`; that is content-driven, not child-driven. | Check-in questionnaires exist in Moosii content only; a financial project with no `kind='checkin'` rows never takes that branch. |
| **Parent-update card** | With `children = []`, `pickYoungest` returns `undefined`, the card renders "What's new with your little one?" (`ParentUpdateCard.tsx:24,45`) and the sheet submits `childId = ''` → backend rejects [BE §A.10]. | Feature-flagged OFF by default (`featureFlags.ts:7`); only reachable if the env var is `'true'`. |
| **Streak row** (`StreakRow.tsx`, `useStreak.ts:28`) | Reads `completed_items_streak`; child-agnostic. | Neutral for a demo. |

### B.3 Every screen assuming milestones, check-ins, or children — with classification

HIDE = remove from navigation / gate behind the variant, no new UI.
REPLACE = the step must be swapped for something that still yields a complete onboarding
(for the demo: onboarding → questionnaire).

| screen / component | assumption | file:line | class |
|---|---|---|---|
| Onboarding children step | Requires ≥1 child to continue; whole screen is child CRUD | `app/(onboarding)/info/children.tsx:208-210`; route registered `app/(onboarding)/_layout.tsx:12`; entered from `info/demographics.tsx:29,75` | **REPLACE** — `demographics.tsx` must route to `paywall` (or straight to a first questionnaire) instead of `info/children`. Without this the demo user can never finish onboarding. |
| Onboarding demographics step | Data-driven pager over `demographic_questions`; parenting-neutral by construction | `app/(onboarding)/info/demographics.tsx:12-16` | keep — it IS the "questionnaire" the brief asks for, provided project 2 seeds financial `demographic_questions`/`_answers`/`_track_rules` (memory: `demographic-system`). If the seed is empty it auto-skips (`:27-31`). |
| Onboarding welcome/problem/solution copy | "Ages 0–3", "pediatric experts", "as your child hits new milestones", "nap time, feeding" | `app/(onboarding)/problem.tsx:10-20,32`; `solution.tsx:10-25`; `paywall.tsx:16` | **HIDE** (skip `problem`/`solution` in the demo stack: `(onboarding)/_layout.tsx:7-8` + the `index.tsx` CTA) or accept the copy for a demo. Copy-only; no data. |
| Onboarding profile step | Collects gender/birthday of the adult; not child-related | `app/(onboarding)/info/name.tsx` | keep |
| Paywall | Bullet "Adapts as your child grows" | `app/(onboarding)/paywall.tsx:16` | copy only; keep or HIDE the bullet |
| MLP intro overlay | "Curated just for your child", "It grows with your baby", "answer quick milestones" | `src/components/mlp/MlpIntroOverlay.tsx:17-27`; shown via `useMlpIntro` on first home load (`app/(app)/(tabs)/index.tsx:11,18-20`) | **HIDE** (set `has_seen_mlp_intro` semantics aside; simplest is to not mount the overlay in the demo variant) |
| Questionnaire intro overlay | "Quick milestone check-in … where you and your baby are right now" | `src/components/questionnaire/QuestionnaireIntroOverlay.tsx:16-19`; mounted `questionnaire/[id].tsx` via `useFirstTimeFlag('has_seen_questionnaire_intro')` | **HIDE** (or copy swap). Logic underneath is generic. |
| Questionnaire screen check-in branch | `kind === 'checkin'` skips resume, writes score 0 | `app/(app)/questionnaire/[id].tsx:45-46`; `src/hooks/useFinishQuestionnaire.ts:73-79` | keep — inert without check-in content |
| Lesson intro overlay | "unlock your quiz" — neutral | `src/components/lesson/LessonIntroOverlay.tsx` | keep |
| Settings → Children row | Navigates to child CRUD | `app/(app)/settings.tsx:44-47` → `app/(app)/children.tsx` | **HIDE** (remove the row; the route can stay registered but unreachable, or drop it from `app/(app)/_layout.tsx` — it is not registered there today, it is a file route) |
| Settings → About me (profile) | "Parenting situation" picker writes the dead `parenting_status` column; "Financial situation" writes dead `financials` | `app/(app)/profile.tsx:207-219`; `src/hooks/useSaveUserProfile.ts:29-30`; read at `src/hooks/useUserProfile.ts:27` | **HIDE** the parenting picker for the demo. Both columns are already dead per the demographic re-architecture (memory: `demographic-system`, Slice C pending) — this is the pre-existing Slice C cleanup, not new demo work. |
| Parent-update card + sheet | Youngest child, child picker, `POST /classify-update` | `src/components/updates/ParentUpdateCard.tsx:32-52`; `ParentUpdateSheet.tsx:37-75`; mounted `src/components/mlp/UpcomingList.tsx:30` | already **HIDDEN** by `featureFlags.freeformUpdatesEnabled`; keep the flag `false` in the `financial` profile (A.2 step 3) |
| Tabs: Village / Chat / Toolbox | `ComingSoon` placeholders | `app/(app)/(tabs)/{village,chat,toolbox}.tsx` | neutral; optionally HIDE the tabs in `app/(app)/(tabs)/_layout.tsx:16-49` to tighten the demo |
| Rewards tab | Moosies count; "Every lesson you complete and quiz you pass" | `app/(app)/(tabs)/rewards.tsx` | neutral, keep |
| Streak row | Completed-items streak | `src/components/mlp/StreakRow.tsx` | neutral, keep |
| Home header bell | Hard-coded `UNREAD_COUNT = 0` | `src/components/mlp/MlpHeader.tsx:6` | neutral |

Summary: exactly **one REPLACE** (the children onboarding step → route past it, letting
the data-driven demographics pager act as the onboarding questionnaire). Everything else
is HIDE or copy. The lesson, quiz, questionnaire, MLP list and completion paths are
already child-agnostic and need no change.

Zero-children server risks the branch cannot mitigate (owned by the backend seat):
the `Age`-track hang and the missing default tracks for users with no `user_mlp_data`
row [BE risk 1-2]. For the demo, the financial project must simply not author `Age`
tracks or zero-weight tracks.

---

## C. Push readiness (report only)

**Not present in the app; legacy remnants only in the schema.**

- **`expo-notifications`**: not in `package.json` dependencies, not in `package-lock.json`,
  not in `app.json` plugins. No permission request, no token registration, no
  notification handler anywhere in `app/` or `src/` (grep for `Notifications.`,
  `expo-notifications`, `push_token`, `device_token` → 0 hits).
- **Device tokens**: the DB has room for them but nothing writes them:
  - `user.fcm_token` (`src/types/database.types.ts`, `user` Row) plus ~15
    `*_push_notifications` / `*_in_app_notifications` boolean preference columns and
    `daily_reminder_time` — the app sets only `daily_reminder_time = '09:00'` at signup
    (`app/(onboarding)/verify.tsx:96`) and never reads or writes any of the others.
  - `notification_log` (`fcm_token`, `message_body`, `response_json`, `status`) and
    `notifications` (`title`, `body`, `type`, `is_saw`, `user_id`) tables exist. Both are
    FCM-shaped artefacts of the FlutterFlow/Firebase era. The app does not query either;
    the home bell badge is a constant (`MlpHeader.tsx:6`).
- **Server-side sender**: none. The backend has no push, FCM, APNs, Expo Push, or
  notification code (grep over `moosii-cms-backend/src` for `expo-server-sdk`, `apns`,
  `fcm`, `firebase`, `notification` → only the generated DB types), no scheduler and no
  mailer [BE §F.1].
- **Would be required to ship push** (out of the demo's critical path): add
  `expo-notifications` + plugin, request permission and obtain an Expo push token, persist
  it (either reuse `user.fcm_token` — misnamed — or a new column, which is a schema
  change and out of scope per `CLAUDE.md` §2), a backend sender using Expo's push API,
  and per-variant APNs/FCM credentials in EAS, which is one more thing keyed off the
  bundle ID in A.2. For the partner demo the backend's email cadence proposal [BE §F]
  covers "reach the user" without any of this.

---

## D. Reader reuse

The lesson renderer is cleanly split into a data layer, a pure card component, and a
native shell, and only the shell is entangled with navigation. The data layer is
`src/hooks/useLesson.ts` (three anon-key reads: `lessons` → `segments` filtered to
`seg_status='complete'` → `sub_segments` ordered by `sequence`, `:24-56`) flattening into
the hand-written `LessonDetail`/`SubSegment` shape in `src/types/domain.ts:14-34`; that
type is the natural JSON contract for the backend's proposed
`GET /reader/lessons/:id?t=<token>` [BE §E.2.4], and its assembly rules (publish/complete
gates, sequence order) are exactly what the backend route must replicate. The card,
`src/components/lesson/SubSegmentCard.tsx`, is presentational: optional image on top
(`:41-48`), title, and body rendered by `react-native-markdown-display` with a
token-based style map (`:14-33`). Because that library is markdown-it underneath, a web
reader can use plain `markdown-it` with the same element→style mapping and the design
tokens in `src/theme/` to get visually identical cards; the only native-isms in the card
are the Reanimated `opacity` shared-value prop (`:9-12`) and `useWindowDimensions` for the
`minHeight` (`:40`), both trivially replaced by CSS. What does **not** port is the shell
in `app/(app)/lesson/[id].tsx`: the 20/60/20 tap-zone `GestureDetector`
(`:94-104`), the fade transitions on a shared value (`:31-60`), image prefetch (`:40`), the
completion write via `useCompleteLesson` (`:72`), and the Expo Router hand-off to the
quiz (`:109`) or back (`:111`). Recommendation: the web reader should reuse the
`LessonDetail` shape and the markdown style map verbatim, treat `SubSegmentCard` as the
visual spec, and implement its own paging (keyboard/arrow buttons) and no completion
write, consistent with [BE §E.2.5].

---

## Next slice on `main` (from A.2)

1. Convert `app.json` → `app.config.ts` with an `APP_VARIANT` switch on `name`,
   `ios.bundleIdentifier`, `android.package`, `scheme` (icons optional).
2. `eas init` → `extra.eas.projectId`.
3. Add `eas.json` with `moosii` and `financial` profiles, each carrying the five
   `EXPO_PUBLIC_*`/`APP_VARIANT` vars in `env`.
4. Optional boot guard: variant ↔ Supabase host assertion beside `supabase.ts:8-12`.
5. Update `CLAUDE.md` §3 (env, variants, local-dev note).
6. Run the A.3 regression list on the `moosii` profile before anything else uses the
   new config.

Prerequisites owned elsewhere: a second Supabase project with the 006–057 migration walk
replayed and financial demographic seed rows, plus a second backend deployment with
`SUPABASE_URL` for that project [BE risk 6, BE §D].

## Decisions needed from Mark

- Share one EAS project between variants (recommended, A.2) or create a second slug/project.
- Whether the `financial` profile's env goes in versioned `eas.json` (anon key is public
  by design) or in EAS dashboard environment variables.
- Second bundle ID string (`com.moosii.financial` assumed above).
- For the demo branch: skip `problem`/`solution` outright, or keep them with copy edits.
