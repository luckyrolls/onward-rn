# FINDINGS — Expo SDK 57 → 58 upgrade scope

Investigation only. No code, dependency or config change; `git status` was clean before and
after every command below.

Read against this repo at commit `7d93fde` on 2026-10-24. Installed versions come from
`node_modules`, not the `package.json` ranges. SDK 58 targets are quoted from
`expo/expo@sdk-58:packages/expo/bundledNativeModules.json`, which is what
`npx expo install --fix` resolves against. Release-note claims come from the Expo SDK 58
changelog and the React Native 0.88 release post, both read today. Anything I could not
verify is marked **UNVERIFIED** and says why.

---

## Bottom line

Three things decide this job.

1. **Your local Node is below SDK 58's floor.** Node 20 is no longer supported at all —
   58 requires `^22.13 || ^24.3 || >=26`. This blocks the upgrade before any dependency
   moves, and it is the first thing to fix (§2).
2. **`react-native-gesture-handler` goes 2.32 → 3.3, a major.** It carries the lesson and
   quiz gesture layer, which CLAUDE.md §4.2 mandates by name. The good news, verified
   against the migration guide: the builder API this app uses is **still supported**, not
   removed. The bad news is that §4.2's prescribed pattern becomes the legacy one (§3.2).
3. **React Native 0.88 itself is the mild part.** The official position is no user-facing
   breaking changes from 0.87, and I checked every API the 0.87/0.88 notes remove against
   this codebase: **zero hits** (§3.1).

The abandoned markdown renderer, which I flagged as the top risk for the 57 upgrade, looks
likely to survive — for a concrete reason, not optimism (§4).

---

## 1. Current versions, as resolved in `node_modules`

| package | declared | installed | SDK 58 target |
|---|---|---|---|
| `expo` | `^57.0.17` | 57.0.21 | 58.x |
| `react` | `19.2.3` | 19.2.3 | **^19.3.0** |
| `react-native` | `0.86.3` | 0.86.3 | **0.88** |
| `expo-router` | `~57.0.20` | 57.0.20 | `~58.0.25` |
| `expo-constants` | `~57.0.17` | 57.0.17 | `~58.0.13` |
| `expo-secure-store` | `~57.0.3` | 57.0.3 | `~58.0.2` |
| `expo-asset` | `~57.0.16` | 57.0.16 | `~58.0.18` |
| `expo-linking` | `~57.0.9` | 57.0.9 | `~58.0.14` |
| `expo-dev-client` | `~57.0.18` | 57.0.18 | `~58.0.14` |
| `expo-splash-screen` | `~57.0.8` | 57.0.8 | `~58.0.11` |
| `react-native-gesture-handler` | `~2.32.0` | 2.32.0 | **`~3.3.0`** |
| `react-native-reanimated` | `4.5.1` | 4.5.1 | `4.7.1` |
| `react-native-worklets` | `0.10.1` | 0.10.1 | `0.13.0` |
| `react-native-screens` | `~4.26.0` | 4.26.2 | `~4.30.0` |
| `react-native-safe-area-context` | `~5.7.0` | 5.7.0 | `~5.10.1` |
| `react-native-svg` | `15.15.4` | 15.15.4 | `15.16.0` |
| `@react-native-community/datetimepicker` | `9.1.0` | 9.1.0 | `9.2.1` |
| `babel-preset-expo` | `~57.0.0` | 57.0.11 | `58.0.20` (npm; not in the manifest) |
| `eslint-config-expo` | `~57.0.2` | 57.0.2 | `~58.0.4` |
| `@types/react` | `~19.2.10` | 19.2.18 | `^19.1.1` (RN 0.88 peer) |
| `typescript` | `~6.0.3` | 6.0.3 | not SDK-pinned (npm latest 7.0.2) |
| `@supabase/supabase-js` | `^2.109.0` | 2.109.0 | not Expo-managed (npm latest 2.118.0) |
| `@tanstack/react-query` | `^5.60.0` | 5.100.13 | not Expo-managed (npm latest 5.104.5) |
| `react-native-markdown-display` | `^7.0.2` | 7.0.2 | not Expo-managed; **abandoned** (§4) |
| `lucide-react-native` | `^1.16.0` | 1.16.0 | not Expo-managed (npm latest 1.61.0) |

Toolchain: **Node v20.20.2**, npm 10.8.2.

Majors that move: `react-native-gesture-handler` (2 → 3). Everything else is a minor or the
SDK renumbering. `react-native-worklets` 0.10 → 0.13 crosses three pre-1.0 minors, where
minors may break.

---

## 2. What SDK 58 requires

**React Native 0.86 → 0.88** (58 picks up both the 0.87 and 0.88 changes), and **React
19.2.3 → ^19.3.0**, confirmed from `react-native@0.88.0`'s own peer dependencies.

### The blocker: Node

SDK 58 requires **Node `^22.13 || ^24.3 || >=26`**. Odd-numbered releases such as 23 and 25
are explicitly unsupported. **This machine runs Node 20.20.2**, which is below the floor —
SDK 57 accepted Node 20 and 58 does not. Nothing else can proceed until Node is upgraded,
and that is a machine change rather than a repo change, so it sits outside the normal
slice flow.

Node 22.13 or later is the smallest step that satisfies it.

### Other platform requirements

- **iOS 27 SDK**, which brings the scene-based lifecycle (§3.3). Device Hub and on-screen
  App Intents want Xcode 27; neither matters here, and EAS supplies the build image anyway.
- **Android**: AGP 9 compatible. **R8 is now on by default in release builds**
  (`android.enableMinifyInReleaseBuilds=true`), which matters for the abandoned
  dependencies (§4).
- No minimum iOS or Android SDK version is stated in the changelog for the SDK overall.

### Current drift, separately

`npx expo install --check` (read-only) reports eight Expo packages behind *within SDK 57*:
`expo` wants `~57.0.31` against 57.0.21, plus `expo-asset`, `expo-constants`,
`expo-dev-client`, `expo-linking`, `expo-router`, `expo-secure-store` and
`expo-splash-screen`. All of it is superseded by the 58 bump, so there is no reason to clear
it first.

---

## 3. Breaking changes that touch this app, by file

### 3.1 React Native 0.87 / 0.88 removals — all clear

The notes remove `InteractionManager`, the `Touchable` root export, `NativeMethods` types,
the `Modal` `animated` prop, and the `StatusBar` `backgroundColor` / `translucent` /
`networkActivityIndicatorVisible` props. They also make the **strict TypeScript API the
default**, so deep imports from `react-native/Libraries/*` become type errors and ref types
become instance types.

I grepped the whole of `app/` and `src/` for each. **Every one returns zero hits**, including
`react-native/Libraries` deep imports, `InteractionManager`, `Touchable`, `ImageBackground`,
`InputAccessoryView`, `StatusBar` and `expo-status-bar`.

One near-miss worth stating precisely, because it looks like a hit and is not. Six `<Modal>`
usages pass `animationType`, not the removed `animated` prop:

- `src/components/lesson/LessonIntroOverlay.tsx:12`
- `src/components/mlp/MlpIntroOverlay.tsx:50`
- `src/components/questionnaire/QuestionnaireIntroOverlay.tsx:11`
- `src/components/quiz/QuizCompletionOverlay.tsx:14`
- `src/components/updates/ParentUpdateSheet.tsx:81, 88`

All six also pass `statusBarTranslucent`. That prop is not in the removal list, but given
edge-to-edge has been mandatory on Android since SDK 55, **the overlays deserve a visual
check** rather than a code change.

### 3.2 `react-native-gesture-handler` 2.32 → 3.3 — the real one

This is the only major, and it sits under the exact pattern CLAUDE.md §4.2 mandates. Our
entire surface is four lines:

- `app/(app)/lesson/[id].tsx:4` — `import { GestureDetector, Gesture }`
- `:94` — `Gesture.Tap()`
- `:104` — `Gesture.Simultaneous(tapGesture, Gesture.Native())`
- `:165, :179` — `<GestureDetector gesture={composed}>`
- `app/_layout.tsx:4, :108, :116` — `GestureHandlerRootView`

**Verified from Software Mansion's own 3.x migration guide:** `GestureDetector` "supports
gestures created either using the hooks API or the builder pattern", and the builder types
survive renamed with a `Legacy` prefix (`TapGesture` → `LegacyTapGesture`). So **the builder
API still works in 3.x** — this is a deprecation to plan for, not a break to fix.

Three consequences:

1. **No code change is strictly required** for the bump. That is the single most useful
   finding here.
2. **No type annotations to fix.** I checked: the app imports no gesture types and annotates
   no gesture variables, so the `Legacy` rename touches nothing.
3. **A future migration is all-or-nothing per gesture group.** The guide states hook and
   builder gestures "cannot be mixed, it's either or". So the eventual move to
   `useTapGesture` / `useNativeGesture` / `useSimultaneousGestures` must convert the lesson
   screen's whole composition in one go. Not now.

**UNVERIFIED:** whether `GestureHandlerRootView` is still required. The migration guide does
not mention it and I could not confirm it from the official docs. It is still exported and
used at `app/_layout.tsx:108`, so leaving it is safe either way.

**UNVERIFIED:** how much of 3.x's deprecation is enforced at runtime. A deprecation warning
in the console during Expo Go testing is plausible and would be cosmetic.

### 3.3 iOS scene lifecycle

Prebuild now generates `SceneDelegate.swift` and a `UIApplicationSceneManifest` entry, and
the scene delegate creates the `UIWindow`. The changelog says hand-managed `ios` directories
need the migration guide.

**This repo has no `ios/` or `android/` directory** — pure continuous native generation —
and no custom AppDelegate anywhere. So the migration is automatic. Flagged only because it
is the headline iOS change and would be a real job for a bare workflow.

Two related iOS notes: Expo packages no longer read `UIScreen.main`, and `requireFullScreen`
no longer opts out of resizing with `ScreenOrientation.lockAsync` possibly having no effect.
`app.json:6` sets `"orientation": "portrait"`; **UNVERIFIED** whether the declarative
`orientation` field is affected, since the changelog names only the imperative API. Worth a
rotation check on device.

### 3.4 `expo-router` — mostly web, one thing to watch

The changelog lists: the navigation core is reworked and "custom navigators and
`expo-router/react-navigation` imports may break"; server output becomes the default when
`web.output` is unset; async routes default on for web; web no longer gets safe-area insets
from `react-native-safe-area-context`; `@expo/ui` and `expo-symbols` become optional peers;
`withLayoutContext` is deprecated in favour of `integrateWithRouter`.

Against this app: **zero hits** for `expo-router/react-navigation` and `withLayoutContext`.
There are no custom navigators — `app/(app)/(tabs)/_layout.tsx` uses the stock `<Tabs>` and
`app/(app)/_layout.tsx` the stock `<Stack>`. Every web-only item is irrelevant; this app
targets `["ios","android"]` only (`app.json:9-12`).

The reworked navigation core still warrants attention, because routing is load-bearing
across the auth guard (`app/_layout.tsx:51-92`), the tab layout and three dynamic routes.
Nothing predicts a break; it is a test-surface note.

### 3.5 `expo-secure-store` and the Supabase auth adapter — no change

The changelog is explicit: **no breaking changes**, only a new `requireConfirmation` option
on Android. The adapter at `src/lib/supabase.ts:14-18` wires `getItemAsync` / `setItemAsync`
/ `deleteItemAsync` into `auth.storage` (`:22`), and none of those signatures changed.

This matters more than its size, because that adapter holds every session and the MLP
freshness stamp (`src/lib/mlpFreshness.ts:21, 35`). Had it changed, the blast radius would
be "everyone is logged out". It did not. See §7 on the shared auth project.

### 3.6 `expo-linking`

Changes: parameters starting with `__expo_` are reserved and stripped before the app sees
them, `Linking.parse()` no longer double-decodes, and `unwrapDevLaunchURL()` is added.

The app's only `Linking` use is `Linking.openURL(hrefFor(resource))` in
`src/components/updates/DistressView.tsx:56`, for phone, SMS and web resources. It never
parses an inbound URL, so none of this applies. The `scheme` in `app.config.ts:28, 31` is
reserved for future deep linking and unused by auth.

### 3.7 Config files

- **`app.json`** — no schema change affects it. Version bumps no longer influence
  fingerprints. New optional fields exist (`updates.maxUpdatesToKeep`, router `web.output`,
  `asyncRoutes`, the router plugin's `apiRoutes`, notifications `largeIcon`); none is
  required and none applies here. The plugin list (`app.json:24-37`) is
  `expo-router`, `expo-asset`, `expo-secure-store`, `expo-splash-screen` and
  `@react-native-community/datetimepicker` — all still valid.
- **`app.config.ts`** — unaffected. It only layers `name`, `scheme`,
  `ios.bundleIdentifier`, `android.package` and `extra.appVariant` over the static base. Its
  one SDK-sensitive trait is that SDK 55 moved transpilation to the project's own TypeScript,
  and TypeScript stays at 6.0.3, so nothing changes.
- **`eas.json`** — **no changes mentioned in the changelog**, and nothing in the file depends
  on an SDK-version detail. See §5.
- **`tsconfig.json`** — SDK 58 offers an optional `customConditions` opt-out from the strict
  TypeScript API, and the changelog says that escape hatch "will be removed after RN 0.89".
  Since §3.1 found no deep imports, the opt-out should not be needed; if a dependency forces
  it, treat it as a time-boxed workaround, not a fix.

### 3.8 Toolchain behaviour changes worth knowing

- **`NODE_ENV` is now set by Expo CLI** to `development` or `production` by command,
  overriding other values. The example given is that `NODE_ENV=test npx expo start` loads
  `.env.development`. This app reads only `EXPO_PUBLIC_*` vars and never branches on
  `NODE_ENV`, so it is informational.
- **Default tunnel is `@expo/ws-tunnel`**; `--tunnel ngrok` restores the old one. Only
  relevant if you tunnel rather than use the LAN.
- **`EXPO_NO_DEV_MENU=1`** is enabled by default in non-interactive mode.

---

## 4. Third-party packages not managed by Expo

| package | installed | RN 0.88 outlook |
|---|---|---|
| `@supabase/supabase-js` | 2.109.0 (latest 2.118.0, published 2026-10-22) | **Low risk.** Actively maintained, still major 2, and the `^2.109.0` range already permits the latest. Pure JS. |
| `@tanstack/react-query` | 5.100.13 (latest 5.104.5) | **Low risk.** Pure JS, patch-level drift only. |
| `lucide-react-native` | 1.16.0 (latest 1.61.0, published 2026-10-21) | **Low risk.** Actively maintained; renders through `react-native-svg`, which the SDK bumps to 15.16.0. Our `^1.16.0` range already allows the latest. |
| `react-native-markdown-display` | 7.0.2, **last published 2023-12-11** | **The one to watch — but see below.** |
| `react-native-fit-image` (transitive, via the above) | 1.5.5, **last published 2022-06-26** | Unmaintained for four years. |

**No package here has "no compatible release" outright.** Three are current. The markdown
renderer has no newer release at all, so the question is whether 7.0.2 still runs.

### Why the markdown renderer will probably survive

I scanned it and its transitive `react-native-fit-image` for the APIs 0.87/0.88 remove, and
both apparent hits are false alarms:

- `react-native-markdown-display` imports **`TouchableWithoutFeedback`**
  (`src/lib/renderRules.js:4, 256, 261`). That component is alive and well; what 0.88 removed
  is the undocumented **`Touchable` root export**, which is a different thing.
- `react-native-fit-image` uses `react_native_1.ImageBackground || react_native_1.Image`
  (`dist/FitImage.js:39`). `ImageBackground` is **deprecated** in 0.88, not removed, and the
  code already falls back to `Image` if it is absent — so it degrades rather than crashes
  even after eventual removal.

So the renderer that worried me most through the 57 upgrade has a decent chance of needing
nothing. Two caveats. This is static analysis: it proves no *removed* API is referenced, not
that the package runs. And **Android R8 is now on by default in release builds**, with the
changelog warning that reflection-heavy libraries may need keep rules — `prop-types` and a
2022-era image component are exactly the shape that trips over minification. **Expo Go
testing will not catch that**, because Expo Go is a debug runtime; it would only appear in a
release build.

The maintained fork `@ronradtke/react-native-markdown-display` remains the fallback if it
does break, as noted in `FINDINGS-sdk-57-upgrade.md` §4.1.

---

## 5. EAS impact

**Nothing in `eas.json` has to change.** The file declares `cli.version >= 16.0.0` and
`appVersionSource: remote`, three base profiles (`development`, `preview`, `production`)
carrying no env, and four variant profiles (`moosii`, `moosii-dev`, `financial`,
`financial-dev`) carrying `APP_VARIANT` plus four `EXPO_PUBLIC_*` values each. None of that
is SDK-version dependent, and the SDK 58 changelog lists no `eas.json` changes.

**`runtimeVersion` is not set anywhere** — not in `app.json`, `app.config.ts` or `eas.json`
(grep returns nothing), and EAS Update is not in use. So SDK 58's fingerprint changes —
default preset now `balanced`, and version bumps plus `node_modules` changes no longer
altering the fingerprint — **have no effect here**. They would matter the moment you adopt
EAS Update with a fingerprint runtime-version policy.

Two things that do follow:

- **The `financial` profiles stay unbuildable for a functional test**, because their env is
  still `PLACEHOLDER-…`. They can be *built* to prove the second bundle identifier still
  produces a valid binary under 58, but not signed into. That shapes the test checklist
  (§6).
- **This project has still never produced a native build.** Both prior findings documents
  record the same gap. So "EAS impact" is partly unknowable until a first build exists, and
  the Android R8 concern in §4 cannot be tested any other way.

---

## 6. Risk-ranked upgrade plan

Expo's standing guidance is one SDK at a time, and this is a single step, so the slices below
split by *risk class* rather than by version.

### Slice 0 — Node (machine, not repo)

Install Node 22.13 or later and confirm `node -v`. Nothing else can start. Re-run
`npx expo-doctor` on SDK 57 afterwards to prove the toolchain change alone broke nothing.

### Slice 1 — the SDK bump and Expo-managed dependencies

`npx expo install expo@^58.0.0` then `npx expo install --fix`. That moves `expo`,
`react` to 19.3, `react-native` to 0.88, the seven `expo-*` packages to 58.x, and the
Expo-managed natives: gesture-handler to 3.3, reanimated to 4.7.1, worklets to 0.13.0,
screens to 4.30, safe-area-context to 5.10.1, svg to 15.16.0, datetimepicker to 9.2.1.

Expect two chores from experience with the 57 bump: `expo install` may add dev packages to
`dependencies` while stale pins remain in `devDependencies` (it did for
`babel-preset-expo`, `eslint-config-expo` and `@types/react`), so check placement; and a
plugin may need adding to `app.json` if a package starts requiring one.

Then `npx tsc --noEmit` and `npx expo-doctor`. §3.1 predicts a clean typecheck; if the
strict TypeScript API surfaces anything, fix it rather than reaching for the
`customConditions` opt-out (§3.7).

### Slice 2 — third-party, only if needed

Nothing here is required. `@supabase/supabase-js`, `@tanstack/react-query` and
`lucide-react-native` are all within their existing ranges and can be refreshed with
`npx expo install <pkg>` if something misbehaves. Leave the markdown renderer alone unless
it visibly breaks; swapping it mid-upgrade would make a rendering regression and an SDK
regression indistinguishable.

### Slice 3 — fixes and documentation

Whatever slices 1 and 2 surface, plus the documentation that is now stale:

- **CLAUDE.md §4.2** mandates the gesture builder API by name. Under 3.x that is the legacy
  path. The directive should record that the builder API is intentional and still supported,
  and that a hooks migration is all-or-nothing for the lesson screen's composition.
- **CLAUDE.md §3** states SDK 57, the `expo@57.0.17` floor and the Hermes reasoning behind
  it. All three need rewriting for 58, and the floor needs rechecking — **UNVERIFIED**
  whether 58 carries a comparable minimum-patch requirement; the changelog lists no known
  regressions.
- **README.md** states SDK 57 in two places.

### Slice 4 — a first EAS build (optional, and the only way to test R8)

Out of scope for this brief, but it is the only route to the Android R8 question in §4 and to
the New Architecture verification both earlier documents still list as unverified.

### Risks, ranked

1. **Node 20 blocks everything** (§2). Cheapest to fix, highest to ignore.
2. **gesture-handler 3.x deprecation drift** (§3.2). Not a break now; becomes one whenever
   the builder API is finally removed, and the migration is all-or-nothing.
3. **Android R8 against two abandoned packages** (§4). Invisible in Expo Go; only a release
   build reveals it.
4. **worklets 0.10 → 0.13**, three pre-1.0 minors under the lesson gesture layer.
5. **The reworked expo-router core** (§3.4). No predicted break, but routing is load-bearing
   in the auth guard and three dynamic routes.
6. **Overlay rendering** under the `statusBarTranslucent` plus edge-to-edge combination
   (§3.1). Visual, across six modals.

### Test checklist for Expo Go on iPhone

Run `npx expo start --go`, and update Expo Go first — SDK 58's Expo Go supports **only** SDK
58, which is exactly the incompatibility you hit.

**Variant `moosii`** (the only one that can be functionally tested):

1. **OTP sign-in** — request a code, receive it, verify. Watch for session persistence
   through a full app restart, which exercises the SecureStore adapter (§3.5).
2. **Onboarding** — profile screen including the **date picker** (`datetimepicker` 9.1 → 9.2),
   then the demographics pager, then children, then paywall. Confirm you land on home.
3. **MLP list** — items render with topic chips and thumbnails; pull-to-refresh works.
4. **Lesson reader** — this is the gesture test. Tap the **left 20%** to go back, the
   **right 20%** to advance, and **scroll the centre 60%** without triggering navigation.
   Confirm the cross-fade between cards still animates. Check the console for
   gesture-handler deprecation warnings.
5. **Quiz** — answer, see feedback, finish, and confirm the completion overlay renders and
   the balance is right.
6. **Parent updates** — only reachable on `moosii-dev`, whose profile sets the flag to
   `true`; the `moosii` profile sets it `false`. Submit an update, see the ack, and **check
   the distress view**, including that a resource link opens via `Linking.openURL` (§3.6).
7. **Settings and sign-out** — sign out, confirm it returns to onboarding, then sign back
   in. This exercises `queryClient.clear()` and the SecureStore removal path.
8. **Overlays** — the three first-run intro overlays plus the quiz completion overlay, which
   is where `statusBarTranslucent` shows up (§3.1).
9. **Rotation** — confirm portrait lock still holds (§3.3).

**Variant `financial`**: **cannot be functionally tested.** Its env is placeholder, so the
app throws at `src/lib/supabase.ts:8-12` before rendering. What you *can* verify is that
`npx expo config --type public --json` with `APP_VARIANT=financial` still resolves the right
name, bundle identifier and scheme, and — if you take slice 4 — that the profile still
produces a valid binary. Flagging this because the brief asks for a checklist "for both
variants" and only one can actually run.

---

## 7. Frozen MLP paths and the shared Supabase auth project

**Called out explicitly, as asked.**

**The MLP code paths are untouched by this upgrade.** The app does not compute the queue; it
reads one view (`src/hooks/useUpcomingMlp.ts:32-36`) and POSTs
`/mlp/recompute` (`src/lib/orchestration.ts:34`). Nothing in SDK 58 or RN 0.88 changes
PostgREST queries or `fetch` semantics. The one adjacent thing to keep in view is that
`expo/fetch` has been the global `fetch` since SDK 56 and sits under every Supabase call plus
both backend calls; the 58 changelog lists no `expo/fetch` change, and the
`EXPO_PUBLIC_USE_RN_FETCH=1` escape hatch documented in CLAUDE.md §3 remains available if
network symptoms appear after the bump.

**The shared Supabase auth project is the thing to be careful about.** The Moosii Supabase
project is shared with the CMS, which signs admins in through the same Auth instance. Two
observations:

- **Nothing in this upgrade touches Auth configuration.** No redirect URL, no email
  template, no provider setting, and `expo-secure-store` has no breaking change (§3.5). The
  app only calls `signInWithOtp` and `verifyOtp` (`app/(onboarding)/verify.tsx:43, 56`), and
  those signatures are a `supabase-js` concern, not an Expo one. `supabase-js` is not being
  upgraded in slice 1.
- **The risk is in testing, not in the upgrade.** Repeated OTP requests against a shared
  project consume the same Auth rate limits the CMS logins use, and a test that resets or
  deletes a user touches rows the CMS can read. So: do the sign-in testing with your own
  account, do not delete auth users as part of it, and if you need a from-scratch state use
  the scoped reset approach rather than removing the auth user.

Neither is a reason to hesitate, but a careless test run could lock out CMS sign-in for a
window, and that is worth knowing before you start tapping.

---

## 8. Open questions

- **Q1 — which Node?** 22.13 LTS is the conservative choice; 24.3+ also qualifies. Node 23
  and 25 are explicitly unsupported. Your call, but it has to happen first.
- **Q2 — accept the gesture-handler deprecation for now, or migrate to hooks in the same
  pass?** My recommendation is accept it: the builder API still works, the bump needs no
  code change, and mixing the two APIs is not possible, so a migration is its own slice with
  its own device testing.
- **Q3 — is there a minimum `expo@58.0.x` patch floor?** SDK 57 had one because of the
  Hermes memory regression, and CLAUDE.md records it. The 58 changelog lists no known
  regressions, but 58 is days old, so a floor may emerge. Worth re-reading the changelog
  immediately before slice 1.
- **Q4 — do you want the first EAS build as part of this?** It is out of scope as briefed,
  but it is the only way to test the Android R8 interaction with the two abandoned packages,
  and it would finally close the New Architecture verification both earlier documents leave
  open.
- **Q5 — does `app.json`'s declarative `orientation: portrait` still hold** under 58's iOS
  resizing changes? The changelog names only `ScreenOrientation.lockAsync`. A rotation check
  on device answers it in seconds.

---

## Sources

Expo [SDK 58 changelog](https://expo.dev/changelog/sdk-58);
`expo/expo@sdk-58:packages/expo/bundledNativeModules.json` for every SDK 58 target version;
the React Native [0.88 release post](https://reactnative.dev/blog/2026/10/19/react-native-0.88)
and [0.88.0 release notes](https://github.com/react/react-native/releases/tag/v0.88.0);
Software Mansion's
[Gesture Handler 3 migration guide](https://github.com/software-mansion/react-native-gesture-handler/blob/main/skills/gesture-handler-3-migration/SKILL.md)
and [3.0 announcement](https://medium.com/swmansion/introducing-gesture-handler-3-0-hook-based-api-deeper-reanimated-integration-more-9185b0c8e305);
`react-native@0.88.0` peer dependencies and the npm registry (2026-10-24) for published
versions and last-publish dates; and `npx expo install --check` plus `node_modules` for the
installed state.
