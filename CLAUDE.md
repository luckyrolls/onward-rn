# onward-rn — READ THIS FIRST

**This repo is `onward-rn`, a fork of `moosii-rn`.** It is becoming the app for the
**onward** domain: life after cancer treatment, for adults, many of them over 60. It is
not the parenting app, and nothing below this section has been rewritten for it yet.

**Fork, not variant** (decision: Mark, 2026-12-05) — so that no change made here can ever
break the parenting app. The two repos share history, not a build.

| remote | repo | rule |
|---|---|---|
| `origin` | `luckyrolls/onward-rn` | The only remote this repo pushes to. |
| `upstream` | `luckyrolls/moosii-rn` | **Fetch only. Never push to it.** Its push URL is deliberately set to `DISABLED`; do not repair that. Fixes come *from* upstream, never go to it. |

**Never run `eas build`, `eas update` or `eas submit` until an onward EAS project id is
set, and never re-add Moosii's.** The Moosii project id, update URL, `runtimeVersion`,
bundle ids and every `moosii-*` / `financial-*` build profile and channel were removed
from `app.json`, `app.config.ts` and `eas.json` on purpose (2026-12-05), so that nothing
run here can build for, or publish an update to, the Moosii app. `eas.json` keeps one
`development` profile with no channel. Creating the new project (`eas init`) is Mark's to
do. If a merge or cherry-pick from `upstream` brings any of those values back, take them
out again before committing.

What this app talks to:

- **Backend:** `https://moosii-cms-backend-1.onrender.com` — `GET /version` returns
  `domain: "onward"`. This is a separate deployment from the Moosii backend named in §3.
- **Supabase project ref:** `kgidcpuvsktqwwrzyvne` — not the `szhihepbqzbbmxybluql` project
  in §3, which is Moosii's.

**Provisional product decisions** (Mark, 2026-12-06 — all expected to change, so keep each
in one place):

- **Identity:** display name "Onward", scheme `onward` (`app.json`). Bundle id / Android
  package `com.mooseco.onward` is a **placeholder**, set in `app.config.ts`.
- **Palette: "teal and coral"** (Mark, 2026-12-08; it replaced slate/sage/gold): primary
  `#0F5C63`, secondary `#2F8F83`, accent (coral) `#E8734A`, background `#FBF7F0`, surface
  `#FFFFFF`, ink `#12303A`, ink-muted `#3F5A61`, tint `#D9ECE9` — all in
  `src/theme/colors.ts`, which replaces the palette in §6. The palette key names there are
  inherited and no longer describe the colours; do not rename them. Rules: white text on
  primary only; **coral is decorative** (edges, rings, dots; never text, never under text;
  use `colors.highlight`); secondary is for bars and outlines, not text; **no coral on the
  distress or symptom screens** (`src/components/updates/`); a button that must stand out
  is primary. The games' attention marks stay the error red, not coral, because they carry
  meaning and coral is only 3.0:1 on white. Never hardcode a hex in a component.
- **Artwork:** placeholders drawn by `scripts/make-placeholder-assets.mjs`. No Moosii
  artwork is left in `assets/`; the wordmark is text.
- **Vocabulary:** "guide" (a lesson), "quick check" (a lesson's quiz), "Your path",
  "points" (Mark, 2026-12-07: "Guide and Quick Check for now"). Sentence case in running
  text. The questionnaire is **not** a quick check: it keeps "A few quick questions". This
  is display wording only: routes, files, identifiers, API fields and the database still
  say `lesson`, `quiz`, `moosies`, `user_mlp` and `Mlp*`, and those stay.
- **No children.** The children screens, the add-a-child gate and the paywall are gone.
  Onboarding is sign-in → name → demographics, and `app/(onboarding)/info/demographics.tsx`
  owns the only `useCompleteOnboarding` call: after the last answer, or at once when no
  questions are configured. Nothing in the app reads the `children` table any more.
- **Free-text updates are ON** (Mark, 2026-12-07): `EXPO_PUBLIC_FREEFORM_UPDATES_ENABLED`
  defaults on here and only the literal `false` turns it off (`src/config/featureFlags.ts`).
  The request body is `{ raw_text }` only — **never send `child_id`; the onward backend
  refuses it with 400.** The screen shows every item of the response's `responses[]` in the
  order received, in full, then `ack_message`; the wording is the backend's and is never
  shortened or added to in the app. Parsing is in `src/lib/updateResponses.ts`, and this one
  call has its own 120-second timeout (`UPDATE_TIMEOUT_MS`). The files keep their inherited
  `ParentUpdate*` / `DistressView` names.
- **The profile's "Financial situation" picker is hidden.** The `user.financials` column
  and `FINANCIAL_STATUS_OPTIONS` are left in place.
- **Kept as built:** streaks, points, activities, lessons, the path.
- **Games and Take a Moment are ON** (Mark, 2026-12-08, for the demo). Like free-text
  updates, each flag defaults on and only the literal `false` turns it off
  (`src/config/featureFlags.ts`). The tab is labelled "Moment" because "Take a Moment" is
  cut short on a small phone; the screen title is still "Take a Moment". Its scripts in
  `src/content/moment/` are still marked pending clinician review.
- **Word of the Day is deliberately mislabelled.** `src/content/word-puzzles.json` holds
  seven provisional Onward words (Mark's wording, not reviewed) tagged `"domain": "moosii"`,
  and `PUZZLE_DOMAIN` in `app.config.ts` is `'moosii'` to match, because the vendored games
  code only accepts `moosii` and `financial` and drops anything else. When `moosii-games`
  knows the `onward` domain and is synced here, change the constant and every entry's tag
  together. `source_lesson_id` is a placeholder on every entry (the lessons table cannot be
  read without a signed-in user) and is not shown. The word for a date is the entry at
  (days since 1970-01-01) mod 7 in `puzzle_id` order, so renaming an id moves the rotation.
  **Never edit `src/vendor/moosii-games/` here.**
- **Mosaic is the third Games entry** (Mark, 2026-12-09; built on branch `mosaic`). The
  vendored games code is at moosii-games `f5e14db`. `app/(app)/games/mosaic.tsx` opens
  straight on today's medium puzzle; the header's Options offers "Make it harder" and "Make
  it easier" (the engine's wording and `mosaicLevelChoices`). Puzzles are bundled in
  `src/content/mosaic-puzzles.json`, 2026-12-09 to 2027-03-08, three levels a day, made by
  the games repo's generator; **the app never generates one**. No points and no stored
  completion: `useMosaicGame` is given no `onComplete`. The five design colours are in
  `src/lib/mosaicColours.ts`, a ladder of lightness blended from the palette, because the
  engine requires slots that touch to differ in tone by 11 or more; tiles are told apart by
  their ink outline, never by colour. After regenerating puzzles, syncing the games code or
  changing those colours, run `npx --yes tsx scripts/check-mosaic.ts`.
- **Waiting after sign-in.** The backend sleeps and can take 30 seconds or more to answer.
  Every wait between entering the sign-in code and the first screen renders
  `src/components/ui/WaitingView.tsx` ("Getting things ready…", then after 10 seconds
  "Still working. This can take up to a minute."), and every failure there shows a message
  with a retry. Do not add a bare `ActivityIndicator`, a `return null` or an empty-state
  message on that path. `src/lib/mlpRecomputeStatus.ts` is how the home list tells an empty
  path from one that is still being built.
- **Achievements are worked out in the app** (Mark, 2026-12-08; names and thresholds
  provisional, all in `src/config/achievements.ts`). Nothing is stored and the app awards no
  points for them. Rules, which outrank any threshold: **nothing ever resets or is taken
  away; days are total days shown up, never days in a row; no comparison with other people;
  the wording never mentions what was missed.** "Welcome back" is therefore never shown
  under "Next up". The pure functions are in `src/lib/achievements.ts`
  (`npx --yes tsx scripts/check-achievements.ts` checks them); `src/hooks/useAchievements.ts`
  reads the person's own `completed_items` and `user_activity_followups` with no row cap,
  and `moosie_awards` only to date a point level. A failed read of the first two is shown
  as an error, never as an empty list. Days are the phone's local dates, unlike the streak
  view, which counts UTC days. An activity's `completed_items` row is not a guide: any
  lesson with a follow-up row is an activity. Games, quick checks, Take a Moment and
  free-text updates are not sources, because nothing is stored for them. The streak stays
  as built.
- **The Chat tab is hidden** (`href: null` in `app/(app)/(tabs)/_layout.tsx`; Mark,
  2026-12-08). `chat.tsx` is still there. The tabs are Your path, Games, Rewards, Moment.
- **Sign-up is OFF on the onward Supabase project**, so only an existing account can sign
  in. That is a backend setting; do not work around it in the app.

**Everything below this section is inherited from `moosii-rn` and is being revised.**
Until a section is rewritten, read it as a description of the parenting app this was
forked from: the engineering directives (§4, §7) still apply as written, but the product
mission, the repo name, the Supabase project, the backend URL, the app variants, the EAS
project and channels, and anything about children, parents or Moosies describe Moosii,
not onward. Where this section and a section below disagree, this section wins.

---

# Moosii — React Native / Expo v1 Beta

> Project context for Claude Code. Read this file fully before generating, refactoring, or reviewing any code in this repo. The directives in this file override any default conventions you would otherwise apply.

---

## 1. Product mission

Moosii is a mobile app for parents of children **aged 0–3**, focused on **preventive health, safety education, and early childhood development**. Content is short, research-backed, social-media-style — lessons are bite-sized visual cards, paired with quizzes and periodic questionnaires. Because safety guidance has real-world consequences, **all safety-sensitive content is human-expert-reviewed before publishing**. AI may draft, humans approve.

The product's central object is the **Master Learning Path (MLP)**: a per-user, pre-computed, ordered queue of "what to do next." The user opens the app and sees the next item — they do not browse a library.

---

## 2. Scope of this repo — v1 Beta

This is the v1 beta of the Moosii React Native app, replacing the FlutterFlow prototype. Stay inside scope.

**In scope — 4 screens:**

1. **MLP Home View** — reads upcoming items from `user_mlp_not_completed` and renders them as a list.
2. **Lesson Screen** — renders a lesson's sub-segments as bite-sized swipeable/tappable cards.
3. **Quiz Screen** — presents the lesson's quiz questions (multiple-choice), grades answers client-side.
4. **Questionnaire Screen** — state machine (onboarding → questions → closing); records answers live, writes track actions on completion, triggers MLP recompute via the backend server.

**Out of scope (do not build, do not refactor toward):**

- Onboarding, signup flows, profile editing (beyond what Supabase Auth gives for free).
- The MLP recomputation logic, refresher logic, or track-weighting algorithms — those live in the backend server and stay there.
- Admin/content-authoring surfaces.
- Push notifications, streaks, payments, social/chat features.
- Any DB schema changes. **The backend is frozen for v1.**

If you find yourself reaching for something out of scope, stop and surface it as a question instead.

**Drift from the original list, recorded honestly.** The four screens above are still the
core, but the app has grown past them with agreement: a multi-step onboarding flow
(`app/(onboarding)/`, including a **non-functional paywall stub** — see §10), a tab
shell (Home, Games, Rewards, Chat, Take a Moment; Chat is still a `ComingSoon` placeholder), a
streak row, the activity / follow-up surfaces in §5.12, and Daily Games + Take a Moment
(§5.13). Treat the out-of-scope list as "do not add more of this without asking", not as a
description of what the repo contains.

---

## 3. Tech stack

### Repo map — which sibling does what

| repo | what it is | relationship to this app |
|---|---|---|
| `moosii-rn` | **this repo** — the React Native / Expo mobile app | — |
| `moosii-cms-backend` | Express/TypeScript service on Render. Owns MLP computation, content generation, migrations. | The app calls two of its endpoints (see below). Do not modify from this seat. |
| `moosii-cms` | Vite/React admin SPA. Content authoring, approval, user inspector. | No relationship to the app at runtime; both read the same database. |
| `moosii-reader` | **web lesson reader**, financial domain first, other domains later. A sibling product surface, not a port of this app. | Reads the same lesson content. Its surface contract is documented in `FINDINGS-app-surface.md` at this repo's root. |
| `moosiiweb` | the **marketing site**. | **Not a product surface.** Nothing in it reads app data; don't reason about it as a client. |

### Backend (do not modify)
- **Supabase (Postgres)** — system of record, RLS-enforced.
- **Supabase Auth** — JWT-based, used directly from the client.
- **Backend server (`moosii-cms-backend`)** — a separate Express/TypeScript service (deployed on Render) that owns server-side orchestration: MLP queue computation, LLM content generation, refresher scheduling. The mobile client **reads** the pre-computed `user_mlp` rows; it does not compute the queue. It triggers a recompute via the app-facing `POST /mlp/recompute` endpoint (JWT-auth, user derived from token) — see `src/lib/orchestration.ts`. (This replaces the retired **BuildShip** platform; any lingering "BuildShip" mention elsewhere means this backend.)

### Frontend (this repo)
- **React Native via Expo** (managed workflow) — escapes FlutterFlow's layout/nesting limits.
- **TypeScript**, strict mode on.
- **Expo Router** for file-based navigation (preferred). React Navigation only if a specific limitation forces it.
- **`@supabase/supabase-js`** for data + auth.
- **TanStack Query (React Query)** for server state. No Redux, no Zustand.
- **`react-native-gesture-handler`** + **`react-native-reanimated`** for the lesson/quiz gesture layer.
- **Expo SecureStore** as the Supabase auth storage adapter (never AsyncStorage for tokens).

### Auth: email OTP (passwordless)

The PoC uses Supabase Auth email OTP — no passwords, no OAuth, no magic links. This matches
the auth flow in the existing Moosii FlutterFlow app and works in Expo Go without a
development build or deep link setup.

**Two-step flow:**
1. User enters email → `supabase.auth.signInWithOtp({ email })` — Supabase emails a 6-digit
   code. No `emailRedirectTo`; there is no redirect.
2. User enters the code → `supabase.auth.verifyOtp({ email, token: code, type: 'email' })` —
   Supabase validates and signs the user in. `onAuthStateChange` fires with `SIGNED_IN`; the
   sign-in screen calls `router.replace('/(app)')`.

**iOS autofill:** the code input uses `textContentType="oneTimeCode"`, which prompts iOS to
offer the code directly from the notification banner. No copy-paste required.

**No deep links, no `auth-callback` route.** `app.json` has `"scheme": "moosii"`, kept for
future deep-linking features unrelated to auth.

- **Token storage:** `expo-secure-store` adapter for the Supabase client. Never `AsyncStorage`
  for tokens.

Sign-in calls:
```ts
// Step 1 — request code (no emailRedirectTo)
await supabase.auth.signInWithOtp({ email });

// Step 2 — verify code
await supabase.auth.verifyOtp({ email, token: code, type: 'email' });
```

**Supabase project credentials** (PoC, anon-only):
- Moosii URL: `https://szhihepbqzbbmxybluql.supabase.co`
- Anon key: for local dev in `.env.local` as `EXPO_PUBLIC_SUPABASE_ANON_KEY`; for EAS builds in the per-profile `env` block of `eas.json` (`.env.local` is gitignored and never reaches EAS Build). The anon key is safe to bundle into the client — RLS is what protects data. **Never** put the service role key, JWT secret, or DB password in this repo or in `eas.json`.

### App variants and builds

The app ships as two variants from one codebase and one EAS project, selected by the `APP_VARIANT` env var (default `moosii`). `app.json` is the static base config; `app.config.ts` layers the variant identity on top: `name`, `scheme`, `ios.bundleIdentifier`, `android.package`. Nothing under `src/` reads the variant — which Supabase project and backend a build talks to is decided solely by the `EXPO_PUBLIC_*` values the EAS profile supplies.

| variant | app id | scheme | EAS profiles |
|---|---|---|---|
| `moosii` | `com.moosii.app` | `moosii` | `moosii` (preview), `moosii-dev` (dev client), `moosii-production` (store / TestFlight) |
| `financial` | `com.moosii.app.financial` | `moosii-financial` | `financial`, `financial-dev` — **stubs** with `PLACEHOLDER-…` env until the second Supabase project and backend deployment exist |

Build with `npx eas-cli@latest build --profile <profile> --platform <ios|android>`. The base profiles `development` / `preview` / `production` carry no env and are not built directly. The financial build must target its own backend deployment: the backend verifies app JWTs against the single Supabase project it is configured with, so a Moosii backend rejects financial tokens with 401. See `README.md` for the full build how-to. Anything that must differ per build in the future (an entitlement, an infoPlist key, a config plugin) goes in the `IDENTITY` table in `app.config.ts`, keyed off the variant, so it always moves together with the bundle identifier.

**`expo-updates` is installed** (EAS added it when configuring the first production
build), so every build now fetches OTA updates from its profile's `channel`. **Publishing
one is a release action and needs Mark's explicit go** — `eas update --channel production`
reaches installed apps directly, with no review in between. Note that both variants share
one EAS project and therefore one update URL, and `runtimeVersion` is `appVersion` for
both, so **the channel is the only thing separating them**: `moosii` and `financial` both
sit on `preview`, and `moosii-dev` and `financial-dev` both on `development`. Only
`moosii-production` is on `production` today. Give the financial profiles their own
channels before publishing anything to a shared one.

### SDK version and dependency rules

The app is on **Expo SDK 58** — `expo@58.0.24`, React Native 0.88, React 19.3, TypeScript
6.0.3. Four rules follow from how we got here; all four are load-bearing.

**0. Node 22.13+ is required.** SDK 58's floor is `^22.13 || ^24.3 || >=26`, and odd-numbered
releases (23, 25) are unsupported. Node 20 is rejected outright, so an SDK bump can stall
before any dependency moves. This machine runs Node 24, which bundles **npm 11**.

**1. Install through `expo install`, never `npm install`.** Use
`npx expo install <pkg>` to add or move any dependency, and `npx expo install --fix` to
realign after an SDK bump. Each SDK pins the exact version of every native module it was
built against, and those pins are frequently *behind* what npm calls `latest`. `npx
expo-doctor` is what catches a drift.

Two traps, both hit for real during the 57 → 58 bump:

- **`expo install` puts dev packages in `dependencies`** while the stale pins stay in
  `devDependencies`, so npm keeps resolving the old ones and doctor keeps failing. Check
  placement after every run.
- **A lockfile written by an older npm can make `--fix` fail** with an ERESOLVE conflict
  over an *optional* peer — `@react-native-community/datetimepicker` declares
  `react-native-windows`, whose latest release pins an older React Native. The fix is
  `rm -rf node_modules package-lock.json && npm install`, which resolves cleanly with no
  `--force` and no `--legacy-peer-deps`. Be aware it re-resolves every `^` range at once,
  so third-party packages jump forward in the same step.

**2. `react-native-gesture-handler` is on 3.x, and §4.2's builder API is the deprecated
path.** `Gesture.Tap()`, `Gesture.Native()`, `Gesture.Simultaneous()` and
`GestureDetector` are **still supported** in 3.x — the builder types simply gained a
`Legacy` prefix internally — so §4.2 remains correct as written and no migration is
required. Decision (Mark, 2026-10-26): **do not migrate to the hooks API.** When that day
comes it is all-or-nothing for the lesson screen, because hook-based and builder gestures
cannot be composed together.

**3. `EXPO_PUBLIC_USE_RN_FETCH=1` is the escape hatch for the fetch swap.** As of SDK 56,
Expo installs `expo/fetch` as `globalThis.fetch`. That sits underneath every
`supabase-js` call — including the background token refresh driven by
`autoRefreshToken` — plus every backend call, which now goes through
`src/lib/backend.ts` and its single `AbortController` at `BACKEND_TIMEOUT_MS`
(30 seconds), surfacing an abort as `BackendTimeoutError`.

Reach for the opt-out when a network symptom appears *after* an SDK bump and the request
code did not change: unexplained sign-outs or session loss, timeouts that no longer
surface as `AbortError`, or a request that hangs instead of aborting. Set it in the
relevant `eas.json` build profile's `env` block (and in `.env.local` for local dev),
confirm the symptom disappears, and record why. It is a diagnostic and a stopgap, not a
default — flipping it back on the React Native implementation forfeits the performance
work, so treat a sustained need for it as a bug worth reporting upstream.

### Tooling
- ESLint + Prettier, default Expo config plus `@typescript-eslint/strict`.
- Supabase types live at `src/types/database.types.ts` — generated and committed. The
  Supabase client must be instantiated as `createClient<Database>(supabaseUrl,
  supabaseAnonKey, ...)` so all queries are typed against the real schema.

  **Regenerate with `npm run gen:types`. Never hand-edit the file, and never redirect a
  CLI straight onto it.** `scripts/gen-types.mjs` mirrors `moosii-cms-backend`'s
  `scripts/genTypes.ts` on purpose — both repos generate from the same database, so the
  two files should differ only where the repos genuinely differ. It exists because the
  obvious one-liner has four separate traps:

  | trap | what the script does |
  |---|---|
  | `cmd > database.types.ts` truncates the target **before** the command runs, so a failed generation leaves nothing behind | generates into a temp dir; replaces the target only after the output passes a size floor and a must-contain check |
  | the Supabase CLI no longer formats its own output — one enormous line per block | formats with `oxfmt`, **pinned exactly** (`0.78.0`, the same version the backend pins) because a formatter bump would silently reformat all 7k lines and bury the real schema change in the noise |
  | the CLI and `oxfmt` emit LF; the committed file is CRLF (`core.autocrlf=true`, no `.gitattributes`) | writes CRLF |
  | helper types have changed shape between CLI releases, so an unpinned `@latest` turns an unrelated release into a 4000-line diff | pins `supabase@3.1.0` |

  It needs **`MOOSII_DB_URL`** in `.env.local` (gitignored) or in the environment — the
  `--db-url` path, same as the backend. That string contains the database password, so it
  is never echoed and never written anywhere; the `--project-id` path is not used because
  it would need a `SUPABASE_ACCESS_TOKEN` this repo equally should not store.

  **A regen is a schema snapshot, so time it deliberately.** Regenerating while a backend
  migration is mid-flight commits a half-applied schema. Read the diff before committing
  it, and keep a formatter change and a schema change in separate commits — otherwise the
  schema delta is unreviewable inside thousands of lines of reformatting.

---

## 4. Architectural directives (strict)

These are non-negotiable for this PoC. If a directive blocks you, ask — do not work around it.

### 4.1 Flat component trees
Do **not** replicate FlutterFlow's wrapper-hell. No deep `<View><View><View>` nesting "just to apply padding." Use Flexbox properties on the parent, not wrapper components. If a component is more than ~3 `<View>` levels deep without a real reason (gesture boundary, scroll boundary, list item), flatten it.

### 4.2 Unified gesture layering (Lesson + Quiz)
**Do not** stack transparent `Pressable`s on top of a `ScrollView` — that pattern breaks vertical scrolling and is the exact failure mode this rewrite exists to fix.

The correct pattern, per the project blueprint:

- A single `GestureDetector` (from `react-native-gesture-handler`) wraps the content area.
- The screen is divided into vertical tap zones by **x-coordinate at the gesture-handler level**, not by overlaid views:
  - **Left 20%** → tap = "previous" navigation.
  - **Right 20%** → tap = "next" navigation.
  - **Center 60%** → vertical scroll/pan passes through to the scrollable content.
- Use `Gesture.Tap()` composed with `Gesture.Native()` (or `simultaneousWithExternalGesture`) so the native scroll gesture is not blocked.

Reference this section before touching the Lesson or Quiz screen.

### 4.3 Data fetching pattern
- One **custom hook per logical resource**, colocated under `src/hooks/`. Examples: `useMlpQueue()`, `useLesson(id)`, `useLessonQuiz(lessonId)`, `useSubmitQuizAnswer()`.
- Hooks wrap TanStack Query (`useQuery` / `useMutation`) and return `{ data, isLoading, error, ... }`. Components never call `supabase.from(...)` directly.
- Query keys are arrays starting with the resource name: `['mlp', userId]`, `['lesson', lessonId]`, `['quiz', lessonId]`.
- Mutations invalidate the relevant keys on success.

### 4.4 Folder structure (target)
```
src/
  app/                    # Expo Router routes
    _layout.tsx
    (auth)/
      sign-in.tsx
    (app)/
      _layout.tsx         # auth gate
      index.tsx           # MLP Home
      lesson/[id].tsx
      quiz/[lessonId].tsx
      questionnaire/[id].tsx
  components/
    mlp/                  # ItemCard, etc.
    lesson/               # SubSegmentCard, CompletionCard
    quiz/                 # QuestionCard, AnswerOption
    questionnaire/        # QuestionCard, AnswerOption, IntroOutroCard
    ui/                   # primitives only — Button, ErrorView
  hooks/                  # useMlpQueue, useLesson, useQuiz, useQuestionnaire, useFinishQuestionnaire, …
  lib/
    supabase.ts           # singleton client, typed with Database
    queryClient.ts
    backend.ts            # backendPost — THE way to call moosii-cms-backend (JWT, timeout, typed errors)
    orchestration.ts      # triggerMlpRecompute — backend /mlp/recompute adapter
    logger.ts             # dev/prod logger, Sentry-compatible
    errors.ts             # toUserMessage — maps Supabase errors to user-facing strings
  types/
    database.types.ts     # generated, do not edit by hand
    domain.ts             # hand-written narrowed types (MlpItem, LessonDetail, QuestionnaireWithQuestions, etc.)
```

### 4.5 Styling
- `StyleSheet.create` colocated at the bottom of each component file. No inline style objects except for truly dynamic values.
- No styling library (NativeWind/Tamagui/styled-components) in the PoC. Keep dependencies minimal.

---

## 5. Database — what you actually need to know

The full schema has ~60 public tables. **For v1 only the tables below are relevant.** Ignore the rest.

> ⚠️ **Heads-up on legacy/unrelated tables:** The dump contains tables like `profiles` (with `company_name`, `default_currency` IQD/USD) and `user_settings` (with Arabic debtor/creditor labels) that **do not belong to Moosii** — they appear to be from a different app sharing the database. Do not read from or write to those tables. The Moosii user identity comes from `auth.users` (Supabase Auth) and, for app-level user data, the `public."user"` table (quoted because `user` is a reserved word in Postgres).

### 5.1 MLP queue — `public.user_mlp` (the home screen reads this)

Pre-computed by the backend server. **Read-only from the client.**

| column | type | notes |
|---|---|---|
| `user_id` | `uuid` | PK part 1 — matches `auth.uid()` |
| `item_id` | `uuid` | PK part 2 — FK to `lessons.id` or `questionnaire.id` |
| `item_type` | `text` | check constraint: `'lesson'` \| `'questionnaire'` |
| `position` | `integer` | ordering — **sort ascending** |
| `track_id` | `uuid` | the track this item belongs to |
| `item_name` | `text` | display title |
| `item_description` | `text` | short description |
| `with_quiz` | `boolean` | whether the lesson has an attached quiz |
| `task_image` | `text` | thumbnail URL |
| `abbreviated_title` | `text` | short title for tight layouts |
| `item_priority`, `track_weight`, `track_priority`, `track_name` | various | used by the queue algorithm; client may display `track_name` |

**Note:** There is no `'quiz'` item type. A quiz is part of a lesson — when a user opens a `lesson` MLP item with `with_quiz = true`, the Quiz Screen follows the Lesson Screen.

PK: `(user_id, item_id)`.

**Do not query `user_mlp` directly for the Upcoming list.** Use the view `public.user_mlp_not_completed` instead (see below).

### 5.2 Lesson content hierarchy

A lesson is a 3-level structure, but **the user-visible "cards" are sub-segments, not segments**:

```
lessons
  └── segments         (logical grouping — currently exactly 1 per lesson)
        └── sub_segments  ⭐ THE SWIPEABLE CARDS the user actually sees
```

**Important context (per Idan):** Originally each segment was a single long block of text. The team broke segments into smaller `sub_segments` so the user gets one bite-sized piece at a time. **For MVP there is exactly 1 segment per lesson** — the segment level looks redundant but is preserved deliberately so multiple segments can be added per lesson later without a schema migration. **Do not collapse the schema.** Do not assume there will only ever be one segment.

What this means for the Lesson Screen:
- Fetch the lesson → its segment(s) → the sub_segments of each.
- Render **sub_segments as the swipeable/tappable cards**, in order. Each card = one `sub_segment` row (`title`, `content`, `image`).
- If multiple segments exist (future-proofing), concatenate their sub_segments in `segment.segment_order` then `sub_segment.sequence` order. Today this just produces a flat list of sub_segments.

**`public.lessons`** — top-level lesson record.
- `id uuid`, `lesson_name text`, `description text`, `image_url text`, `time integer` (minutes).
- `with_quiz boolean` — does this lesson have an attached quiz? Mirror of the same flag on `user_mlp`.
- `is_published boolean` — only show `true`.
- `min_child_age`, `max_child_age` — age gating (months). The MLP already filters by this; the client trusts the queue.
- `quiz_onboarding_text`, `quiz_onboarding_image` — shown on the interstitial between lesson and quiz.
- `points integer` — Moosies awarded to the user on first completion. May be 0.
- `track_id` — parent track.

**`public.segments`** — logical grouping inside a lesson (currently 1:1 with lessons in MVP).
- `id uuid`, `lesson_id uuid` → `lessons.id`.
- `segment_order smallint` — sort ascending if multiple segments exist.
- `seg_status text` — value is `'pending'` or `'complete'`. **Filter on `seg_status = 'complete'`.**
- Other fields (`title`, `content`, `image_url`, `video_url`, `takeaway`, `anchor_text`, `ref_link`) exist from the legacy single-block era. The PoC does **not** render these directly — they may be used as section headings or skipped entirely. Confirm with Idan if you want to surface segment-level title/takeaway.

**`public.sub_segments`** — the actual cards.
- `id uuid`, `seg_id uuid` → `segments.id`.
- `sequence smallint` — **sort ascending** to get card order.
- `title text`, `content text`, `image text` (note: column is `image`, not `image_url`).

**Suggested single query for the Lesson Screen** (one round-trip via PostgREST embedding):
```ts
supabase
  .from('lessons')
  .select(`
    id, lesson_name, description, with_quiz, quiz_onboarding_text, quiz_onboarding_image,
    segments:segments!inner(
      id, segment_order, seg_status,
      sub_segments:sub_segments(id, title, content, image, sequence)
    )
  `)
  .eq('id', lessonId)
  .eq('segments.seg_status', 'complete')
  .order('segment_order', { referencedTable: 'segments', ascending: true })
  .order('sequence', { referencedTable: 'segments.sub_segments', ascending: true })
  .single();
```

Then flatten in the hook:
```ts
const cards = data.segments.flatMap(s => s.sub_segments);
```

### 5.3 Quiz

**`public.quiz_questions`** — questions attached to a lesson.
- PK is `question_id` (not `id`), `uuid`.
- `lesson_id uuid` → `lessons.id`. Optional `segment_id uuid` if the question is segment-scoped.
- `question_text text`, `image_url text`, `question_explanation text` (shown after answering).
- `type text` — default `'Single Selection'`.
- `answer_status text` — only show `'approved'`.

**`public.quiz_answers`** — answer choices.
- `id uuid`, `question_id uuid` → `quiz_questions.question_id`.
- `answer_text text`, `is_correct boolean`, `response text` (per-answer feedback shown after selection), `score smallint`.

**Fetch quiz query:**
```ts
supabase
  .from('quiz_questions')
  .select(`
    question_id, question_text, image_url, question_explanation, type,
    quiz_answers:quiz_answers(id, answer_text, is_correct, response, score)
  `)
  .eq('lesson_id', lessonId)
  .eq('answer_status', 'approved');
```

**`public.quiz_user_progress`** — **NOT USED in the PoC.** Per Idan, quiz progress is currently unpersisted. The Quiz Screen grades answers client-side using `quiz_answers.is_correct` and shows the `response` / `question_explanation` feedback — that's it. No write back to the database from the Quiz Screen. When persistence is added later, we'll revisit (the `user_id` column gap surfaced in this dump will need resolving then).

### 5.4 Lesson completion — `public.user_lesson_progress`

Completion fires at different points depending on whether the lesson has a quiz:
- **No quiz (`with_quiz=false`):** triggers at the end of the last sub-segment (in `lesson/[id].tsx`).
- **With quiz (`with_quiz=true`):** triggers at the last quiz question "Finish" tap (in `quiz/[lessonId].tsx`). The lesson screen does NOT call complete when `with_quiz=true`.

`useCompleteLesson` handles both cases:

1. **Check prior completion** — reads **`completed_items`** for `(user_id, item_id, item_type='lesson')` (`useCompleteLesson.ts:24-27`). This is deliberately **not** `user_lesson_progress`: that flag proved unreliable, because if it was set while `completed_items` was missing (e.g. a row deleted in testing) the insert was skipped and the item stayed on the MLP forever. `completed_items` is the same source of truth the MLP view anti-joins on.
2. **Upsert** `user_lesson_progress` with `is_completed: true`.
3. **Insert** `completed_items` (first completion only) — this is what makes the item disappear from `user_mlp_not_completed`, **and it is what pays the user** (see below).
4. **Invalidate** `['mlp','upcoming']`, `['completed']`, `['streak']` and `['userProfile']` — the last one so the balance the server computed replaces whatever was on screen.

**Moosies are awarded server-side only.** An AFTER INSERT trigger on `completed_items` pays the award in the same transaction and records it in the `moosie_awards` ledger, keyed `UNIQUE (reason, source_id)` so a completion pays at most once (backend migration 111). **The client must never write `user.moosies` and never insert `moosie_awards`** — it writes the completion and reads the balance back. `user.moosies` is the running ledger balance. Amounts: a lesson pays `lessons.points` but **0 when `lessons.kind = 'activity'`**; a questionnaire pays `questionnaire.points`; `user_configurations.moosi_to_add` applies only when the item's points are NULL.

**A lesson can only be completed once.** `completed_items_user_lesson_unique` is a partial unique index, `UNIQUE (user_id, lesson_id) WHERE item_type = 'lesson'`, so a second insert fails with **23505**. Step 1 normally prevents that, so 23505 only happens on a race — and it means the row exists. `useCompleteLesson` treats it as "already completed": no error surfaced, same success path. A **recurring check-in is different** — it has no such index and pays on every new completion row, because each row is a new award source.

The client does **not** delete from `user_mlp` and does **not** compute the next item — the backend server handles queue rotation.

### 5.5 Aggregate completion log — `public.completed_items`
A denormalized history table. Confirmed columns: `id bigint`, `user_id uuid`, `item_id uuid`, `item_type text`, `score`, `with_quiz`, `task_image`, `abbreviated_title`, `item_description`.

**Lessons:** the client writes directly on completion (see 5.4). `score = 0` — quiz answers are graded client-side only, no score is persisted.
**Questionnaires:** the client writes directly on completion (see 5.9). `score = totalScore` for score-based questionnaires (drives `questionnaire_responses_tracks` view), `score = 0` for non-score-based.
**Note:** `score` is NOT NULL in the DB — always pass an integer, never null.

### 5.6 Upcoming items view — `public.user_mlp_not_completed`
Use this view instead of `user_mlp` for the Upcoming list. It performs a server-side LEFT JOIN anti-join between `user_mlp` and `completed_items` on `(user_id, item_id, item_type)`, then limits results using `mlp_limit` from `user_configurations` (a per-user config table), and returns rows ordered by `position`. This is what the existing Moosii app queries.

```ts
supabase
  .from('user_mlp_not_completed')
  .select('item_id, item_type, item_name, item_description, task_image, abbreviated_title, track_name, with_quiz')
  .eq('user_id', userId)
```

No `.limit()` or `.order()` needed — the view handles both.

### 5.7 User configuration — `public.user_configurations`
Contains per-user app settings. Relevant column: `mlp_limit integer` — the maximum number of items shown in the Upcoming queue. The `user_mlp_not_completed` view joins this table automatically, so the client never needs to read `user_configurations` directly.

> ⚠️ **Critical:** `user_mlp_not_completed` INNER JOINs `user_configurations`. If no row exists for the user, the view returns **zero rows** even when `user_mlp` has data — an empty home screen with a perfectly good `user_mlp`.
>
> **The row is created server-side, not by the app.** `create_new_user()`, via the `new_user_trigger` on `auth.users`, writes the `user_configurations` row alongside the `public."user"` row at sign-up. The app used to insert one too; that insert always lost the primary-key race and its error was only logged, so it was removed (F36). **Do not add a client-side insert back** — the client has no business owning this row, and a failed insert here is invisible. If a user ever turns up with an empty plan, check the trigger, not the app.

### 5.9 Questionnaire

#### Content model

**`public.questionnaire`** — root record.
- `id uuid`, `questionnaire_name text`, `description text`, `onboarding_text text`, `onboarding_image text`.
- `is_score_based boolean` — if `true`, the user's total answer score determines which tracks are added/removed. If `false`, completing the questionnaire has no track effect.
- `with_quiz boolean` — reserved for future use; currently unused.
- `points integer` — Moosies awarded to the user on first completion. May be 0.

**`public.questionnaire_questions`** — questions shown to the user.
- PK is `question_id uuid` (not `id`).
- `questionnaire_id uuid` → `questionnaire.id`.
- `question_text text`, `image_url text`, `type text`.
- `answer_status text` — only show `'approved'`.
- Sort by `created_at ASC` (no explicit sequence column).

**`public.questionnaire_answers`** — answer choices per question.
- `id uuid`, `question_id uuid` → `questionnaire_questions.question_id`.
- `answer_text text`, `score integer | null`, `response text | null`.

> **Legacy note:** `questions_legacy` and `answers_legacy` tables exist in the schema as migration artifacts — they are unused. Always query `questionnaire_questions` and `questionnaire_answers`.

#### Per-user write tables

**`public.questionnaire_user_answers`** — one row per answer selected, written live as the user taps each answer (fire-and-forget).
- Columns: `user_id`, `questionnaire_id`, `question_id`, `answer_id`, `score`.

**`public.user_questionnaire_progress`** — resume state and completion flag.
- Columns: `user_id`, `questionnaire_id`, `questions_answered integer`, `complete boolean`.
- Upserted on every Continue tap (`questions_answered` only) and on finish (`complete = true`, `questions_answered = total`).
- `staleTime: 0` in the hook — always fetch fresh so resume works correctly.

#### Track assignment on completion (score-based only)

**`public.questionnaire_response`** — admin-configured table mapping score ranges to track/tag actions. The client reads this at query time via the view below — never writes to it.
- `questionnaire_id uuid`, `score_min_range integer`, `score_max_range integer`.
- `track_id uuid | null`, `tag_id uuid | null` — exactly one is set per row.
- `add boolean` — `true` = add the track/tag to the user's active set, `false` = remove it.

**`public.questionnaire_responses_tracks`** — a **view** (not a table). Auto-computed by joining `questionnaire_response` with `completed_items` on `questionnaire_id`, filtered to rows where `completed_items.score` falls within the configured range. The client never writes to this view.

```sql
-- How the view resolves:
SELECT qr.track_id, qr.add, qr.tag_id, ci.user_id, ci.score, ci.created_at AS action_at
FROM questionnaire_response qr
JOIN completed_items ci ON ci.questionnaire_id = qr.questionnaire_id
WHERE ci.score >= qr.score_min_range AND ci.score <= qr.score_max_range
```

**What the client actually writes:** `completed_items.score`. Writing the correct total score to `completed_items` is what makes track assignment happen — the view does the rest. No additional insert is required.

#### Questionnaire completion flow (`useFinishQuestionnaire`)

1. **UPSERT** `user_questionnaire_progress` — `complete = true`, `questions_answered = total`. Load-bearing; throw on error.
2. **Persist per-answer selections** — one batch insert into `questionnaire_user_answers`, one row per answered question. Load-bearing, and deliberately **before** `completed_items`: a completion carrying a score but no answer rows would silently break per-answer routing later.
3. **Compute `totalScore`** — sum of `score` from selected answers. `0` for check-ins (no summed-score semantics).
4. **INSERT** `completed_items` with `score = totalScore` — this is what drives `questionnaire_responses_tracks`, what makes the item disappear from the MLP list, **and what pays the Moosies award** (server-side trigger; see §5.4). Load-bearing; throw on error.
5. **POST** `triggerMlpRecompute(userId)` — calls the backend's app-facing `POST /mlp/recompute` (JWT-auth, empty body — user derived from token, synchronous). The backend reads `user_active_tracks` (derived from `questionnaire_responses_tracks`) and rebuilds `user_mlp`. Fires **after** the `completed_items` insert (step 4) so the new score is reflected first. Best-effort: log and continue on failure.
6. **invalidateQueries** `['mlp','upcoming']`, `['completed']` and `['userProfile']` — refetches the home tab and picks up the server's new balance.

There is **no client-side Moosies step and no prior-completion check** here. A recurring check-in is *meant* to pay on every completion, so the old "first completion only" gate was wrong for check-ins as well as redundant now that the award is server-side.

### 5.11 User profile — `public."user"`

The canonical app-user profile table (quoted because `user` is a reserved word in Postgres). This is distinct from the unrelated `profiles` table in the same DB — do not touch `profiles`.

Columns used by the app:
- `id uuid` — matches `auth.uid()`.
- `display_name text` — the name shown to other users (social-facing). Collected in onboarding.
- `name text` — the user's actual name (private). Collected in onboarding.
- `email text` — read from auth session, stored for reference.
- `gender text` — collected in onboarding.
- `birth_date text` — ISO date string `YYYY-MM-DD`. Adult user's birthday (not children — children use `birth_month`/`birth_year` in the `children` table).
- `parenting_status text` — collected in onboarding (e.g. "Expecting", "New parent").
- `financials text` — financial situation, collected in onboarding.
- `onboarding_complete boolean` — set to `true` when onboarding finishes.
- `moosies integer` — accumulated in-app currency, and the running balance of the `moosie_awards` ledger. **Read-only from the client** — the award is paid by a server-side trigger (see §5.4). `useAwardMoosies` was deleted in F28; if you find a client-side write to this column, it is a bug.
- `has_seen_mlp_intro boolean` — set `true` when user dismisses the 3-card MLP intro overlay.
- `has_seen_lesson_intro boolean` — set `true` when user dismisses the lesson tap-zone intro.
- `has_seen_questionnaire_intro boolean` — set `true` when user dismisses the questionnaire intro.

The `useFirstTimeFlag(column)` hook manages any `has_seen_*` column generically. `useUserProfile` fetches the full profile. Both are in `src/hooks/`.

### 5.12 Activities and follow-ups

`lessons.kind` is `'lesson' | 'activity'` (backend migration 107). An **activity** is
something the parent does in the world, not something they read — so it cannot be
"completed" by reaching the last card.

**An activity never completes locally.** `lesson/[id].tsx` does not call
`useCompleteLesson` when `kind === 'activity'`; it renders `ActivityEndCard`, which offers
three choices, and the backend writes `completed_items` itself:

| choice | route | effect |
|---|---|---|
| "I did it" | `POST /activities/:lessonId/finish` | resolves and pays |
| "I'll do it" | same route | creates a **committed** follow-up, due in `lessons.followup_after_days` |
| "Not for me" | same route | **skipped** |

"I'll do it" is hidden when `followup_after_days` is NULL — there is no date to schedule.

**`user_activity_followups.status` is `committed | done | skipped`. "Lapsed" is derived,
never stored**: committed, `due_at` has passed, and the row is absent from `/due`. `/due`
applies `followup_max_asks` and `followup_grace_days` server-side, which is exactly why no
client code reads `app_settings` — see `followupDisplay()` in `src/hooks/useFollowups.ts`.

**`useFollowups` deliberately makes two reads.** `/activity-followups/recent` carries every
committed row plus anything resolved in the last 14 days, and is the only way to show a
resolved follow-up at all — but it has no "is due" flag (F48).
`/activity-followups/due` supplies exactly that. The hook returns **every** row with its
display state and lets each consumer filter, because they want different slices.

Surfaces, and the slice each one takes:

- **`FollowupsOverlay`** (home) — **due only**. A dialog over the MLP screen, asked **once
  per app launch** (module-scope flag, not component state: the home screen remounts on
  every tab switch). Dismissible; nothing is lost, because due rows stay in To do.
- **`ToDoList`** (the "To do" tab) — **committed, due or not**, due ones badged. Lapsed rows
  are left out: their asks or grace are spent.
- **`ActivityChoiceSheet`** — what a pending activity opens instead of navigating, from the
  To do tab or the plan.
- **`useCompletedItems`** excludes activities whose follow-up is `committed` or `skipped`,
  so an activity appears in Completed only once it is `done`.

**Known gaps, all server-side — do not work around them in the app:**

- `/recent` only returns resolved rows for 14 days, so a **`skipped` row older than that
  drops out and its activity reappears in Completed**. Committed rows are always returned,
  so the pending case is reliable.
- `not_for_me` on an **existing committed row** is a server-side no-op until backend **R15**;
  the app is already wired for it.
- `did_it` on a **committed row** pays 0 until backend **migration 120** (118 broke it).
  Judge a payment test by the `moosies` balance and a new `moosie_awards` row, **not** by
  what the card says.

A lesson's award is `lessons.points`, but an activity pays **0** when `lessons.kind =
'activity'` (§5.4).

### 5.13 Daily Games and Take a Moment

Two tabs, each behind its own flag in `src/config/featureFlags.ts` (hidden with `href: null`
when off): **Games** (`EXPO_PUBLIC_DAILY_GAMES_ENABLED`) and **Take a Moment**
(`EXPO_PUBLIC_TAKE_A_MOMENT_ENABLED`). The Village tab was removed to make room.

- **The game logic is vendored** from the `moosii-games` repo into `src/vendor/moosii-games/`
  (`core` + `react`) by its `scripts/sync-to.mjs`. **Never edit it here**: change it in
  moosii-games, commit, and sync again. `VENDORED.md` there records the source commit;
  `node ../moosii-games/scripts/sync-to.mjs src/vendor/moosii-games --check` reports drift.
  `zod` is a direct dependency because the vendored validators use it.
- **Sudoku only, from bundled puzzles, no Moosies yet.** `src/content/sudoku-puzzles.json` holds
  puzzles for 2026-11-17 to 2027-02-14, made by moosii-games
  (`npm run make:sudoku -- --from <date> --days <n> --json <this file>`). After the last date the
  Games tab says new puzzles are on the way. Puzzles, completions and Moosies move to the backend
  in a later slice; until then `useSudokuGame` is given no `onComplete` and nothing is sent.
- **Take a Moment** reads `src/content/moment/*.json`, copied from moosii-games fixtures and
  **pending clinician review**. No goals, scores, points, streaks or "done" states, ever; it must
  stay visibly separate from Games.
- These screens use the app's tokens, `Button` and `OptionPicker`, and its header-bar and
  bottom-sheet patterns. `src/components/play/ui.tsx` holds only what the app has no shared
  component for: `PlayHeader` / `PlayTabHeader` (the dark header bar with an always-visible
  Back), `PlayCard`, `ToggleChip`, `LiveMessage`, and `playColors` (board colours blended from the
  palette). They follow the games' accessibility rules, which are stricter than the app's: text
  at least 18pt, tap targets at least 44pt, nothing shown by colour alone.
- **Breathing Garden** opens at 1 minute, usual pace, standard (first) pattern, with one Start
  button. Length and pace are in the header's Options sheet; they last for the visit only (there
  is no local preferences store). When a timed session ends it shows "Done" and "Go again":
  no score, praise, event or points.
- **Word of the Day (TRIAL)** is the second Games entry, under the same flag. Sample puzzles in
  `src/content/word-puzzles.json` (copied from moosii-games `fixtures/word/`) are parsed with
  `parseWordTolerant`, filtered to the app variant's domain (`extra.appVariant`), sorted by
  `puzzle_id`, and picked by local date: day number since 1970-01-01 modulo the pool size, so
  the moosii pool repeats every 7 days. The "open lesson" link is hidden in the trial.
  Guesses are checked against the vendored word list (`sync-to.mjs --with-wordlist`,
  `src/lib/wordList.ts`): one JSON string per length, required inside a function so it is only
  parsed when a puzzle of that length opens. It adds about 544 KB to the iOS bundle.
- Progress lives in memory: leaving a game starts it over.

### 5.10 RLS
RLS is enabled on every table the client touches: `user_mlp`, `completed_items`, `user_mlp_not_completed`, `lessons`, `segments`, `quiz_questions`, `quiz_answers`, `quiz_user_progress`, `user_lesson_progress`, `questionnaire`, `questionnaire_questions`, `questionnaire_answers`, `questionnaire_user_answers`, `user_questionnaire_progress`, `questionnaire_response`, `questionnaire_responses_tracks`, `children`, `user_tracks`. **Current state: all authenticated users share the same broad policy** — explicit `.eq('user_id', userId)` filters in hooks are load-bearing until per-user policies are added (see section 10 backlog). **Never use the service role key in this app.**

---

## 6. Design tokens

The Moosii brand is purple-forward, warm, and slightly editorial — not a generic tech palette. These tokens are the source of truth. Use them via a typed `src/theme/colors.ts` module; never hard-code hex values in components.

### Palette

| Token | Hex | Role |
|---|---|---|
| `moosiiPurple` | `#451C46` | **Primary.** Deep brand purple — app bar, primary headers, key text on light backgrounds. |
| `lavender` | `#BA9ABB` | Primary, light shade. Disabled primary, subtle accents on dark surfaces. |
| `redOrange` | `#FC570D` | **Secondary / primary CTA.** Use for the most important action on a screen. Use sparingly — its job is to draw the eye. |
| `coralOrange` | `#F4987D` | Secondary, light shade. Hover/pressed states for red-orange CTAs, soft warm accents. |
| `neutral` | `#F2F0E8` | **Default screen background.** A warm off-white. **Do not use pure white** — it clashes with the warm palette. |
| `buddhaGold` | `#BEB400` | Accent base. Decorative only — fails WCAG for text. Never put text on this. |
| `darkBuddha` | `#6C6228` | Accent dark. Use this for text/icons when you need the buddha gold family. |
| `lightBuddha` | `#E1D87E` | Accent light. Highlight backgrounds, soft badges. |
| `paleBuddha` | `#FDF6CD` | Accent very light. Subtle highlight backgrounds, info-panel surfaces. |
| `mauve` | `#ECB7D9` | Minimal use. Reserve for decorative illustrations and empty-state graphics, not interactive UI. |
| `error` | `#FF4B33` | Error state only. Visually close to `redOrange` — see disambiguation rule below. |

### Semantic mapping (what to actually reach for in components)

```ts
// src/theme/colors.ts
export const palette = {
  moosiiPurple: '#451C46',
  lavender: '#BA9ABB',
  redOrange: '#FC570D',
  coralOrange: '#F4987D',
  neutral: '#F2F0E8',
  buddhaGold: '#BEB400',
  darkBuddha: '#6C6228',
  lightBuddha: '#E1D87E',
  paleBuddha: '#FDF6CD',
  mauve: '#ECB7D9',
  error: '#FF4B33',
} as const;

export const colors = {
  // Surfaces
  background: palette.neutral,           // default screen bg — NOT white
  surface: '#FFFFFF',                    // raised cards on top of neutral bg
  surfaceMuted: palette.paleBuddha,      // info/highlight panels

  // Text
  textPrimary: palette.moosiiPurple,     // body + headings on light bg
  textSecondary: palette.darkBuddha,     // labels, captions, hints
  textOnDark: palette.neutral,           // text on purple/orange backgrounds
  textDisabled: palette.lavender,

  // Interactive
  primary: palette.moosiiPurple,         // app bar, primary surfaces
  primaryOnDark: palette.lavender,       // accents inside purple surfaces
  ctaBackground: palette.redOrange,      // primary CTA button
  ctaPressed: palette.coralOrange,       // pressed/hover state for CTA
  ctaText: palette.neutral,              // text on CTA button

  // Accent (badges, highlights)
  accent: palette.darkBuddha,
  accentBackground: palette.paleBuddha,
  accentBorder: palette.lightBuddha,

  // Borders
  border: 'rgba(69, 28, 70, 0.12)',      // moosiiPurple at 12% — soft hairlines
  borderStrong: palette.lavender,

  // States
  error: palette.error,
  errorBackground: 'rgba(255, 75, 51, 0.08)',
} as const;
```

### Rules

1. **`background` is `neutral`, not white.** Every `Screen` component sets `backgroundColor: colors.background`.
2. **One CTA per screen, max.** `colors.ctaBackground` (red-orange) is loud on purpose. If everything is a CTA, nothing is.
3. **Error ≠ red-orange.** Error red (`#FF4B33`) and the secondary CTA red-orange (`#FC570D`) are visually close. To avoid confusion, error states must always pair the color with at least one other signal: a warning icon, the word "Error", or bold weight. Never communicate error through color alone.
4. **Never put text on `buddhaGold` (`#BEB400`).** It fails contrast against everything. Decorative use only — bullets, dividers, illustration fills. For text in the gold family, use `darkBuddha`.
5. **Mauve is for illustration, not UI.** Don't reach for it for buttons, tags, or backgrounds of interactive elements.

### Typography

Use the system font stack — no custom font loading. iOS gets SF Pro, Android gets Roboto. Both work fine with this palette and avoid the licensing/loading overhead.

```ts
// src/theme/typography.ts
export const typography = {
  display: { fontSize: 28, fontWeight: '700' as const, lineHeight: 34 },
  title:   { fontSize: 22, fontWeight: '600' as const, lineHeight: 28 },
  heading: { fontSize: 17, fontWeight: '600' as const, lineHeight: 22 },
  body:    { fontSize: 16, fontWeight: '400' as const, lineHeight: 24 },
  caption: { fontSize: 13, fontWeight: '400' as const, lineHeight: 18 },
  button:  { fontSize: 16, fontWeight: '600' as const, lineHeight: 20 },
} as const;
```

Custom fonts (e.g., a more editorial display face) can be introduced post-PoC via `expo-font`.

### Spacing & radius

```ts
// src/theme/spacing.ts
export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;
export const radius  = { sm: 6, md: 10, lg: 16, pill: 999 } as const;
```

## 7. Conventions

- **TypeScript:** strict, `noUncheckedIndexedAccess: true`, no `any` except at clearly marked SDK boundaries with a TODO.
- **Naming:** `camelCase` for variables/functions, `PascalCase` for components and types, `SCREAMING_SNAKE` for constants. File names: `kebab-case.tsx` for screens, `PascalCase.tsx` for components.
- **Imports:** absolute imports from `@/` (configured in `tsconfig.json` + `babel.config.js`). No deep relative `../../../` chains.
- **Error handling:** every Supabase call checks `error` and throws or surfaces via React Query. No silent failures.
- **Comments:** explain *why*, not *what*. The code shows what; the comment explains the constraint or business rule.
- **No console.log in committed code.** Use a tiny `logger` wrapper if needed.

### Hold / go, and pushing

Work is often committed locally and held until an explicit go. Because a push moves the
whole branch, held commits ride along silently underneath whatever you were told to push.

> **Before any push, list every commit on the branch that has not been pushed and confirm
> each has its own go. If any is on hold, stop and ask — a push carries everything beneath
> it.**

`git log --oneline origin/main..main` is the list. Reporting it afterwards is too late:
the decision belongs to whoever is holding the work, before the push, not in the recap.

---

## 8. What to do when asked to do something out of scope

If a request would mean:
- changing the database schema,
- adding a screen beyond the four listed,
- introducing a new top-level dependency (state lib, UI lib, navigation lib),
- replacing Expo Router, the backend server, or Supabase,

→ **Stop. Ask first.** Surface the tradeoff. Don't silently expand scope.

---

## 9. Open questions for Idan

Known unknowns Claude Code should ask about when they become blockers, not guess at:

3. **Segment-level rendering:** the legacy `segments` table still has `title`/`takeaway`/`anchor_text` fields. For MVP (1 segment per lesson) should the Lesson Screen ignore these and render only sub-segments, or display the segment `title` as a header?
4. **`with_quiz=true` transition:** when a lesson with a quiz finishes its last sub-segment, does the app auto-advance to the Quiz Screen, or show the `quiz_onboarding_text`/`quiz_onboarding_image` interstitial first? (Best guess: interstitial — those columns exist for a reason.)
5. **Image hosting:** are `lessons.image_url`, `segments.image_url`, and `sub_segments.image` absolute URLs, or Supabase Storage paths needing `supabase.storage.from(bucket).getPublicUrl(path)`?
6. **Video in segments:** `segments.video_url` exists. In scope for PoC? If yes, what's the host (Supabase Storage / Mux / Cloudflare Stream / YouTube)?

### Resolved
- ~~MLP page size~~ → per-user `mlp_limit` column in `user_configurations` table; applied server-side by the `user_mlp_not_completed` view. Client never reads this directly.
- ~~Quiz submission target~~ → quiz progress is unused in the PoC; grade client-side, no write.
- ~~Segment publish status string~~ → `'complete'` (alternatives: `'pending'`).
- ~~Why 1 segment per lesson~~ → MVP simplification; schema preserved for future multi-segment lessons.
- ~~Auth flow~~ → email OTP, two-step (email → 6-digit code). Matches existing Moosii UX. No deep links, no redirect URL, works in Expo Go.
- ~~Lesson completion flow~~ → client upserts `user_lesson_progress` with `is_completed=true`, invalidates MLP query, the backend server rotates the queue.
- ~~MLP rotation behavior~~ → top N, completed items fall off, next uncompleted item surfaces on refetch.
- ~~Questionnaire completion flow~~ → score computed client-side; written to `completed_items.score`; `questionnaire_responses_tracks` is a view that auto-resolves from there. `triggerMlpRecompute` calls the backend's `POST /mlp/recompute`, which reads `user_active_tracks` and rebuilds `user_mlp`. See section 5.9 for full details.
- ~~Track assignment source~~ → `questionnaire_responses_tracks` is a view joining `questionnaire_response` (admin config) with `completed_items` (user score). Client writes `completed_items.score`; the backend server reads the view via `user_active_tracks`.
- ~~`user` table role~~ → `public."user"` is confirmed as the canonical app-user profile. Columns in use documented in section 5.11.

---

## 10. v1 backlog

Items deferred that should be addressed before production release. Record here and move on — do not implement without agreement.

- **`questionnaire_user_answers` FK constraints** — `question_id` and `answer_id` columns have FK constraints pointing to `questions_legacy` / `answers_legacy` (migration artifacts). Until corrected to point at `questionnaire_questions` / `questionnaire_answers`, `useRecordAnswer` is a no-op. Fix: drop the old FK constraints and add new ones to the correct tables. Score computation and completion flow are unaffected (client-side).

- **Repeating questionnaires** — `user_mlp_not_completed` anti-joins on `completed_items`, so once a questionnaire is completed it is permanently excluded from the MLP even if the backend re-queues it (e.g. a periodic sleep check). The backend will need a mechanism to either delete or supersede the old `completed_items` row when scheduling a re-assessment, or the view logic will need a date-window filter. No app change required until the backend supports re-assessment scheduling.

- **User-specific RLS policies** — currently all authenticated users share the same broad
  policy. Each table that contains user data (`user_mlp`, `completed_items`, `starred_items`,
  `user_lesson_progress`, etc.) needs a row-level policy of the form `user_id = auth.uid()`
  (or `"user id" = auth.uid()` for `starred_items`). Once in place, the explicit
  `.eq('user_id', userId)` filters in the hooks become redundant and can be removed — though
  keeping them is harmless and adds query clarity.

- **`completed_items` sort order** — the hook currently sorts by `id DESC` (bigint) as a
  proxy for recency. Confirm whether a `created_at` timestamp column exists on the table; if
  so, switch to `.order('created_at', { ascending: false })` for correct chronological order.

- ~~**Image URL format**~~ — **CLOSED.** Per the backend's `api-contract.md`,
  `sub_segments.image` is a foreign key to `image_assets.url`, and `approve_content_image`
  writes the **public** URL into that column. Clients therefore always receive a loadable
  absolute URL, and no `supabase.storage.from(bucket).getPublicUrl(path)` wrapping is
  needed anywhere — including in a web reader. The app passes these values straight to
  `<Image source={{ uri: ... }}>` and that is correct.

- **Video support in segments** — `segments.video_url` column exists but is out of scope for
  the PoC. Before building, confirm: (a) is this in scope for v1, and (b) what is the video
  host — Supabase Storage, Mux, Cloudflare Stream, or YouTube? Each requires a different
  player integration.

- **Notification bell** — `MlpHeader` has a hardcoded `UNREAD_COUNT = 0` and the badge is
  hidden. Wire to a real unread count once the notifications backend is defined.

- **`completed_items` tab — revisit lesson** — the "completed items" tab is planned to let
  users retake finished lessons. `ItemCard` currently logs the item id on press. Wire
  `onPress` to navigate to the Lesson Screen, re-opening the lesson in a retake mode.

- **MLP page size** — home screen currently fetches all `user_mlp` rows. Confirm desired
  page size with Idan (suggested default: 20) and add `.limit(20)` to `useUpcomingMlp`.

### Before the first public release

Found while assessing readiness for the first EAS iOS build (2026-11-12). The build config
itself is now in place (`moosii-production`, §3); these are the product gaps.

- **No native build has ever been produced.** Every check this repo has ever passed is a
  bundler or config check. The first `eas build` is also the first time autolinking, pod
  install, New Architecture codegen and Hermes-in-Xcode run against this dependency set.

- **The paywall is a non-functional stub.** `app/(onboarding)/paywall.tsx` advertises
  "7 days free, then $9.99/month" and "Subscription renews automatically", and the button
  calls `completeOnboarding()` — nothing is charged and there is no IAP. Harmless for
  **internal** TestFlight (no review); a near-certain rejection for external TestFlight or
  the App Store. RevenueCat is the TODO at the top of that file.

- **One `ComingSoon` tab ships in the tab bar** — Chat, plus "Rewards are coming". Same
  split: fine internally, Guideline 2.1 risk under review. (Village was removed; Toolbox became
  Take a Moment.)

- **App Review demo account vs. OTP-only auth.** Email OTP is the only sign-in path, and a
  reviewer cannot receive the code. The fix is Supabase Auth's test-OTP feature — map one
  demo address to a fixed code in the dashboard. **No app change needed**; do not add a
  password path for this.

- **No crash reporting.** `logger.captureException` is still the stub and `console.error`s
  unconditionally, so it is also the one piece of console noise that ships in release.

