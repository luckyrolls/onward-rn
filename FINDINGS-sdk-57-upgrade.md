# FINDINGS — Expo SDK 54 → 57 upgrade scope

Investigation only. No dependency changed, no config touched, no upgrade started.
Read against this repo at commit `3641f9f` on 2026-09-10, with installed versions taken
from `node_modules` (not from the `package.json` ranges, which understate what is
actually resolved). Target versions are quoted from
`expo/expo@sdk-57:packages/expo/bundledNativeModules.json`, which is what
`npx expo install --fix` resolves against. Anything not verified is marked
**UNVERIFIED** and says why.

---

## Bottom line

Three things decide the size of this job, and two of them are good news.

1. **We are already on the New Architecture.** The usual SDK 55 blocker does not apply to
   us at all. See §2.
2. **The riskiest dependency is not an Expo one.** `react-native-markdown-display` renders
   every lesson card and has been unmaintained since December 2023. It is the only
   package here with no supported upgrade path, and it is on the product's critical
   path. See §4.1.
3. **SDK 56 replaces the global `fetch` implementation.** That silently sits underneath
   every Supabase call and both of our backend calls. It has an opt-out. See §3.2.

Everything else is mechanical: large version numbers, a TypeScript major, and patch
drift. Expo's own guidance is to go one SDK at a time, and there is a specific reason
not to stop on 56 (§3.3).

---

## 1. Where we are today

Installed, from `node_modules`:

| package | installed | declared in `package.json` | SDK 57 target |
|---|---|---|---|
| `expo` | 54.0.34 | `^54.0.0` | 57.x |
| `react-native` | 0.81.5 | `0.81.5` | 0.86 |
| `react` | 19.1.0 | `19.1.0` | 19.2 |
| `expo-router` | 6.0.23 | `~6.0.23` | `~57.0.20` |
| `expo-constants` | 18.0.13 | `~18.0.13` | `~57.0.17` |
| `expo-secure-store` | 15.0.8 | `~15.0.8` | `~57.0.3` |
| `expo-asset` | 12.0.13 | `~12.0.13` | `~57.0.16` |
| `expo-linking` | 8.0.12 | `~8.0.12` | `~57.0.9` |
| `expo-dev-client` | 6.0.21 | `~6.0.21` | `~57.0.18` |
| `react-native-gesture-handler` | 2.28.0 | `~2.28.0` | `~2.32.0` |
| `react-native-reanimated` | 4.1.7 | `~4.1.1` | `4.5.1` |
| `react-native-worklets` | 0.5.1 | `0.5.1` | `0.10.1` |
| `react-native-screens` | 4.16.0 | `~4.16.0` | `~4.26.0` |
| `react-native-safe-area-context` | 5.6.2 | `~5.6.0` | `~5.7.0` |
| `react-native-svg` | 15.12.1 | `15.12.1` | `15.15.4` |
| `@react-native-community/datetimepicker` | 8.4.4 | `8.4.4` | `9.1.0` |
| `@supabase/supabase-js` | 2.106.1 | `^2.46.0` | not Expo-managed (npm latest 2.116.0) |
| `@tanstack/react-query` | 5.100.13 | `^5.60.0` | not Expo-managed (npm latest 5.102.8) |
| `react-native-markdown-display` | 7.0.2 | `^7.0.2` | **unmaintained, see §4.1** |
| `lucide-react-native` | 1.16.0 | `^1.16.0` | not Expo-managed (npm latest 1.44.0) |
| `typescript` | 5.9.3 | `~5.9.2` | **6.0.3 minimum from SDK 56** |

Toolchain: Node v20.20.2, npm 10.8.2. Both clear every version floor below (§3.4).

### expo-doctor drift (current, unrelated to the upgrade)

```
expo            ~54.0.37  found 54.0.34
expo-constants  ~18.0.14  found 18.0.13
expo-router     ~6.0.24   found 6.0.23
```

Three patch versions behind inside SDK 54. This is noise, not risk, and it disappears
the moment the first `npx expo install --fix` runs. The second doctor failure reported
earlier in this repo (`eas-cli` installed locally) is already resolved — the CLI was
removed from `devDependencies` in `67bfc4a`.

---

## 2. The New Architecture question — already settled

`newArchEnabled` appears nowhere in `app.json`, `app.config.ts` or `eas.json`, and the
evaluated config reports it as `undefined`, so the SDK default applies. Per Expo's New
Architecture guide, "The New Architecture is enabled by default in SDK 53 and SDK 54,"
and SDK 55 and later "run entirely on the New Architecture … cannot be disabled."

So the headline SDK 55 breaking change — legacy architecture removal — costs us nothing.
We are already running what 55 makes mandatory. This is the single biggest reason this
upgrade is smaller than the version span suggests.

One caveat worth an actual check rather than an assumption: **UNVERIFIED** that a real
device build behaves identically, because this project has never produced a native
build (no `ios/`, no `android/`, and the first EAS build is still pending). The default
is documented, but nothing here has been run on a device to confirm it. The first
`moosii` profile build is therefore also the New Architecture verification.

---

## 3. Breaking changes by SDK, filtered to what touches us

### 3.1 SDK 55 — React Native 0.83, React 19.2

| change | effect on us |
|---|---|
| **Package major renumbering.** Every Expo package adopts the SDK's major, so `expo-router` goes 6.x → 55.x, `expo-constants` 18.x → 55.x, `expo-secure-store` 15.x → 55.x, `expo-asset` 12.x → 55.x, `expo-linking` 8.x → 55.x, `expo-dev-client` 6.x → 55.x. | Cosmetically alarming, mechanically trivial. `npx expo install --fix` rewrites all six. The only real cost is that a diff will look enormous. **No API change is implied by the renumber itself.** |
| **Legacy architecture removed**, `newArchEnabled` deleted from the app.json schema. | No effect — §2. We never set the flag. |
| **`expo-router`: `ExpoRequest`/`ExpoResponse` removed** from `expo-router/server`. | No effect. We import no server-side router types; grep for `expo-router/server` returns nothing. |
| **`expo-router`: headless tabs `reset` prop renamed to `resetOnFocus`.** | No effect. `app/(app)/(tabs)/_layout.tsx` uses the standard `<Tabs>` component with `screenOptions`, not headless tabs. |
| **`app.config.ts` now transpiled by your local TypeScript** rather than an internal tool. | Directly relevant — we added `app.config.ts` in `67bfc4a`. It compiles under our own `typescript` version, which SDK 56 then forces to 6.x (§3.2). Keep the file simple; it currently uses only `import type`, a `const` union and a `Record` — nothing exotic. |
| **Xcode 26 minimum.** | No effect on EAS cloud builds. Matters only for local macOS builds, which nobody here does. |
| **Node floor** `^20.19.4 / ^22.13.0 / ^24.3.0 / ^25.0.0`. | Node 20.20.2 clears it. |
| `expo-av` removal, push notifications in Expo Go, `notification` app.json field, `expo-video`, `expo-blur`, `expo-clipboard`, `expo-cellular`, edge-to-edge, `expo-status-bar`/`expo-navigation-bar` no-ops, `eas update --environment`, fast resolver, `reactCanary`. | **None apply.** We use none of these packages, set none of these fields, and do not use EAS Update. Edge-to-edge is the only one worth eyeballing visually, since it affects Android insets and our screens use `SafeAreaView` with explicit `edges`. |

### 3.2 SDK 56 — React Native 0.85, React 19.2

This is the substantive one.

| change | effect on us |
|---|---|
| **`expo/fetch` becomes the default `globalThis.fetch`.** | **Highest-attention item.** It sits under `triggerMlpRecompute` ([orchestration.ts:34](src/lib/orchestration.ts:34)), `useSubmitParentUpdate` ([useSubmitParentUpdate.ts:44](src/hooks/useSubmitParentUpdate.ts:44)), and every `@supabase/supabase-js` request including auth token refresh. Both of our call sites use `AbortController` with a 30-second timeout and branch on `err.name === 'AbortError'`, so abort semantics and error-name fidelity are exactly what must be retested. Opt-out exists: `EXPO_PUBLIC_USE_RN_FETCH=1`. **UNVERIFIED** whether `expo/fetch` reproduces `AbortError` naming identically — I could not find a definitive statement, and it is the kind of detail that only shows up at runtime. Treat it as a test item, not a blocker; the opt-out is the escape hatch. |
| **`expo-router` no longer depends on `react-navigation`**; "most code imported from `@react-navigation/*` will fail," with codemod `npx expo-codemod sdk-56-expo-router-react-navigation-replace`. | **We are clean.** Zero `@react-navigation` imports in `app/` or `src/`. The packages exist in `node_modules` only transitively under `expo-router`. The codemod is a no-op for us. This is a large breaking change that we dodge entirely because CLAUDE.md §3 mandated Expo Router and treated React Navigation as a last resort. |
| **TypeScript 6.0.3 minimum.** | Real work. We are on 5.9.3 with `strict` plus `noUncheckedIndexedAccess`. A TS major can surface new errors in existing code. There is already one pre-existing failure at [Button.tsx:17](src/components/ui/Button.tsx:17) (a style array unioning `ViewStyle` with text-color objects) that is unrelated to any upgrade and should be fixed before starting, so the TS 6 signal is not muddied by known noise. |
| **`expo` no longer depends on `@expo/vector-icons`**; `@expo/vector-icons` deprecated toward `@react-native-vector-icons/*`. | No effect today — we use `lucide-react-native`, not vector-icons. Relevant only if we adopt the markdown fork in §4.1, which pulls vector-icons in as a dependency. |
| **`expo-file-system` `copy()`/`move()` become async**; `@expo/dom-webview` default; calendar/contacts/media-library redesigns. | None apply. |
| **iOS 16.4 minimum**, dropping iPhone 7/7+, 6s/6s+, SE 1st gen, iPad mini 4, iPad Air 2. | **Product decision, not a technical one.** Parents on hand-me-down hardware are a plausible slice of this audience. Someone should look at the install base before this lands. |
| **Xcode 26.4 minimum.** | EAS cloud handles it. |
| **Hermes V1 memory regression**: importing `react-native-worklets` or `react-native-reanimated` "increases memory usage drastically." | We import both, on the lesson screen's core interaction. See §3.3 — this is why 56 is a waypoint, not a destination. |

### 3.3 SDK 57 — React Native 0.86, React 19.2

Expo states React Native 0.86 "is intended to have no breaking changes from 0.85," and
frames 57 as minor-sized. I found **no breaking change in 57 that touches this repo.**

What it does instead is fix the thing that makes 56 unshippable for us:

- The Hermes V1 memory regression affecting `react-native-worklets` / `react-native-reanimated`
  is resolved in `expo@57.0.9`.
- A separate startup-time regression is resolved in `expo@57.0.17`.

Library bumps in 57: `react-native-reanimated` 4.3 → 4.5, `react-native-worklets`
0.8 → 0.10, `react-native-gesture-handler` 2.31 → 2.32.

**Therefore: pass through 56, do not ship from it.** Our lesson screen is built on
exactly the two libraries the 56 regression names, and the fix lives in 57. Pin at or
above `expo@57.0.17` when landing.

### 3.4 Version floors summary

| requirement | source | our state |
|---|---|---|
| Node ≥ 20.19.4 | SDK 55, tightened in 56 | 20.20.2 ✓ |
| TypeScript ≥ 6.0.3 | SDK 56 | 5.9.3 ✗ — must bump |
| Xcode ≥ 26.4 | SDK 56 | EAS cloud ✓, local macOS n/a |
| iOS ≥ 16.4 | SDK 56 | product decision |
| New Architecture | SDK 55 | already on it ✓ |

---

## 4. Per-dependency exposure

### 4.1 `react-native-markdown-display` — the real risk

This is the one item that is not a version bump.

| fact | value |
|---|---|
| installed / npm latest | 7.0.2 / 7.0.2 — identical |
| last publish | **2023-12-11**, i.e. ~2 years 9 months ago |
| bundled `markdown-it` | **10.0.0** (released 2019; current markdown-it is 14.x) |
| other deps | `prop-types`, `react-native-fit-image@1.5.5`, `css-to-react-native` |
| declared peers | `react >=16.2.0`, `react-native >=0.50.4` — permissive, therefore uninformative |

It is used at [SubSegmentCard.tsx](src/components/lesson/SubSegmentCard.tsx) to render
`sub_segments.content` with a token-based style map. That is the lesson reader — the
product's primary surface, and the thing a web reader would mirror per
`FINDINGS-financial.md` §D.

The permissive peer range means npm will not warn on any RN version; it will simply
install and then possibly misbehave at runtime. Its `react-native-fit-image` dependency
is the specific thing to watch, since it touches image layout measurement, and our cards
render an image above the markdown body.

Options, in ascending cost:

1. **Do nothing, test hard.** It may well work — it is mostly plain RN `<Text>`/`<View>`
   composition. Cheapest, and defers a decision that is not actually about SDK 57.
2. **`@ronradtke/react-native-markdown-display@9.0.3`** (published 2026-06-29). A
   maintained fork of this exact library, so the API and style-map shape carry over —
   the closest thing to a drop-in. Costs: `markdown-it` jumps 10 → 14 (CommonMark
   behaviour differences are possible in edge cases of authored lesson content), and it
   adds `@react-native-vector-icons/material-design-icons` and `prism-react-renderer` as
   dependencies, which is more weight than we use.
3. **`react-native-enriched-markdown@1.0.2`** (published 2026-09-09). Native Fabric
   renderer, md4c parser. Best long-term fit for the New Architecture, but a genuine
   rewrite of `SubSegmentCard` and its style map, and it is on 1.0.x.

**Recommendation: option 1 during the upgrade, decided separately afterward.** Bundling
a renderer swap into an SDK upgrade means a rendering regression and an SDK regression
become indistinguishable. If markdown rendering breaks under 57, option 2 is the fallback
and it is a small diff.

### 4.2 `@supabase/supabase-js` — low risk

Installed 2.106.1, npm latest 2.116.0, last modified 2026-09-07. Actively maintained,
still on major 2, and our `^2.46.0` range already permits the latest. Not Expo-managed,
so no SDK version pins it.

The only real interaction is the SDK 56 global `fetch` swap (§3.2), which changes the
transport under every query, and the SecureStore adapter at
[supabase.ts:14-18](src/lib/supabase.ts:14) which is unaffected by any of this. Auth
token refresh is the path to watch, because `autoRefreshToken: true` means a fetch
failure there logs users out rather than erroring visibly.

### 4.3 `expo-router` — low risk despite the version number

6.0.23 → `~57.0.20`. The number moves by 51 majors; the API we use does not move at all.
Our surface is `Stack`, `Tabs`, `useRouter`, `useSegments`, `useLocalSearchParams`,
`useRootNavigationState`, and `router.push/replace/back`. None of the 55/56/57 router
changes touch any of them, and the one large 56 change (react-navigation separation)
misses us because we never imported those packages (§3.2).

`experiments.typedRoutes: true` is set in `app.json` and should be re-verified after the
bump — typed routes regenerate `.expo/types`, and a stale generated type is a plausible
source of confusing post-upgrade errors. Delete `.expo/types` if anything looks odd.

### 4.4 `expo-constants`, `expo-secure-store`, `expo-asset`, `expo-linking` — renumber only

18.0.13 → `~57.0.17`, 15.0.8 → `~57.0.3`, 12.0.13 → `~57.0.16`, 8.0.12 → `~57.0.9`.
No API change identified in any changelog for the calls we make. `expo-secure-store` is
the one to smoke-test deliberately, because it holds the Supabase session
([supabase.ts:14-18](src/lib/supabase.ts:14)) and the MLP freshness stamp
([mlpFreshness.ts:12-14](src/lib/mlpFreshness.ts:12)); a regression there presents as
"everyone is logged out," which is loud but easy to misattribute.

### 4.5 `expo-dev-client` — renumber only

6.0.21 → `~57.0.18`. Added in `67bfc4a` for the `moosii-dev` / `financial-dev` profiles.
Note the coincidence that SDK 57's dev-client patch is `.18` and the Expo startup-time
fix lands in `expo@57.0.17` — unrelated numbers, easy to conflate.

### 4.6 Reanimated / worklets / gesture-handler — attention, with a trap

Targets: reanimated `4.5.1` (from 4.1.7), worklets `0.10.1` (from 0.5.1),
gesture-handler `~2.32.0` (from 2.28.0).

Two things matter here.

**The trap:** `react-native-gesture-handler`'s npm latest is **3.2.1**, but SDK 57 pins
**2.32.0**. Anyone running `npm install react-native-gesture-handler@latest` instead of
`npx expo install --fix` will pull a major the SDK does not expect. Use `expo install`
for everything.

**The pre-1.0 jump:** worklets 0.5 → 0.10 crosses five pre-1.0 minors, where minor
bumps may break. Our exposure is the lesson screen: three `'worklet'` directives inside
`withTiming` callbacks at `app/(app)/lesson/[id].tsx` lines 46, 56 and 81, plus
`runOnJS`, `useSharedValue`, and `useAnimatedStyle` in
[SubSegmentCard.tsx](src/components/lesson/SubSegmentCard.tsx). Also note that installed
reanimated 4.1.7 declares `peerDependencies: { "react-native": "0.78 - 0.82",
"react-native-worklets": "0.5 - 0.8" }` — the RN range explicitly excludes 0.83+, which
is another way of saying reanimated must move in lockstep with the SDK, not separately.

**Related cleanup, worth doing first:** `babel.config.js:14` still lists
`react-native-reanimated/plugin`. Under Reanimated 4 that path is now a two-line
forwarding shim (`node_modules/react-native-reanimated/plugin/index.js` simply does
`require('react-native-worklets/plugin')`), so it works today and is **not** currently
broken. But the canonical entry is `react-native-worklets/plugin`, it must remain last
in the plugin list, and if the shim is ever dropped the failure mode is nasty: worklets
silently stop being transformed and you get cryptic runtime errors rather than a build
failure. Change it before the upgrade, while it is a no-op change that can be verified
in isolation.

### 4.7 `@react-native-community/datetimepicker` — bumps, but survives

8.4.4 → `9.1.0` (npm latest 9.2.1, actively maintained as of 2026-09-07). It is still
present in SDK 57's bundled module list, which is the important finding: **there is no
forced migration to Expo UI.**

SDK 55 renamed Expo UI's own `DateTimePicker` to `DatePicker`, and SDK 56 shipped an
Expo UI drop-in replacement for this community package. Both are opt-in alternatives,
not requirements. We keep the community package.

It is a major bump (8 → 9) on a component used at four call sites across
`app/(app)/profile.tsx` (lines 159, 171) and
`app/(onboarding)/info/name.tsx` (lines 124, 136), both of which render
platform-conditional pickers and feed `handleDateChange`. **UNVERIFIED** what changed
between 8 and 9; the release notes were not consulted. Worth ten minutes before the
upgrade, since birthday capture feeds `user.birth_date` and the onboarding gate.

Note also that this package is listed in `app.json` `plugins`, so its config plugin runs
at prebuild and a major bump can change generated native config.

### 4.8 Everything else — trivial

- `@tanstack/react-query` 5.100.13 → 5.102.8. Not Expo-managed, patch-level, no action.
- `lucide-react-native` 1.16.0 → 1.44.0 available under our existing `^1.16.0` range;
  actively maintained (2026-09-10). It renders through `react-native-svg`, which the SDK
  bumps 15.12.1 → 15.15.4, so icons are worth a glance but nothing more.
- `react-native-screens` 4.16.0 → `~4.26.0`, `react-native-safe-area-context`
  5.6.2 → `~5.7.0`. Both are expo-router's substrate; ten minors of drift on screens is
  the kind of thing that changes header/inset behaviour subtly. Visual check, not a code
  change.

---

## 5. Proposed step order

Expo's official guidance is explicit: *"We recommend upgrading SDK versions
incrementally, one at a time. Doing so will help you pinpoint breakages."* Do not jump
54 → 57 in one move. The per-SDK loop is `npm install expo@^NN.0.0` → `npx expo install
--fix` → `npx expo-doctor` → build → test.

### Step 0 — pre-work on SDK 54 (separate commits, no SDK change)

Do these first so the upgrade diff contains only upgrade noise.

1. **Land the first `moosii` EAS build and run the six regression checks** from
   `FINDINGS-financial.md` §A.3. Without a known-good baseline on a real device, every
   post-upgrade failure is unattributable. This is the gating prerequisite — everything
   below is guesswork without it.
2. **Fix the pre-existing TS error** at [Button.tsx:17](src/components/ui/Button.tsx:17),
   so `tsc` is clean before TypeScript 6 arrives.
3. **Swap `react-native-reanimated/plugin` → `react-native-worklets/plugin`** in
   [babel.config.js:14](babel.config.js:14), keeping it last in the array. Verify lesson
   card transitions still animate.
4. **Clear the patch drift**: `npx expo install --fix` within SDK 54, taking expo to
   54.0.37, expo-constants to 18.0.14, expo-router to 6.0.24. Confirm `expo-doctor` is
   fully green.
5. **Decide the iOS 16.4 question** (§3.2) before it is decided by accident.

### Step 1 — SDK 54 → 55

The renumber step. Expect a very large `package.json` diff and very little else.

- `npm install expo@^55.0.0 && npx expo install --fix`.
- Expect six Expo packages to jump to 55.x majors.
- Verify `app.config.ts` still evaluates under both variants — SDK 55 changes how it is
  transpiled (§3.1), and it is new code that has never been through an SDK change.
- Build the `moosii` profile. Re-run the six regression checks.
- Watch for: Android edge-to-edge inset changes against our `SafeAreaView` usage.

### Step 2 — SDK 55 → 56

The substantive step. **Do not ship from here** (§3.3).

- `npm install expo@^56.0.0 && npx expo install --fix`.
- Bump TypeScript to ≥ 6.0.3 and fix whatever the stricter compiler surfaces.
- Run the router codemod for completeness even though it should be a no-op; confirm it
  changes nothing.
- **Test the `fetch` swap deliberately**: OTP sign-in, session auto-refresh, the MLP
  list, `POST /mlp/recompute` including its 30-second abort path, and
  `POST /classify-update`. If abort or error-name behaviour differs, set
  `EXPO_PUBLIC_USE_RN_FETCH=1` in the EAS profiles and move on rather than fighting it.
- Expect the worklets memory regression to be visible on the lesson screen. That is
  expected, not a bug to chase — it is what step 3 fixes.

### Step 3 — SDK 56 → 57

- `npm install expo@^57.0.0 && npx expo install --fix`.
- **Pin `expo` ≥ 57.0.17** so both the worklets memory fix (57.0.9) and the startup-time
  fix (57.0.17) are included.
- Confirm memory behaviour on the lesson screen returned to baseline.
- Full pass of the six regression checks plus a lesson/quiz/questionnaire walkthrough.

### Step 4 — cleanup

- Delete `.expo/types` and let typed routes regenerate.
- Re-run `npx expo-doctor` to green.
- Update the version table in this document and the SDK references in `README.md`.
- Re-evaluate the markdown renderer decision (§4.1) as its own slice.

### Note on the `financial` variant

The `financial` / `financial-dev` EAS profiles carry placeholder endpoints and cannot be
functionally tested. They should still be **built** at step 3 to confirm the second
bundle identifier still produces a valid binary under SDK 57 — a build failure there is
a config problem, and it is cheaper to find during the upgrade than during the demo.

---

## 6. Risks, ranked

1. **No device baseline exists.** Nothing in this repo has ever run as a native build.
   Upgrading three SDKs without a known-good starting point means any failure is
   ambiguous between "the upgrade broke it" and "it never worked." Step 0.1 is not
   optional.
2. **`react-native-markdown-display` is abandoned** and renders the core product surface
   (§4.1). It has no supported version, and its permissive peer range guarantees no
   install-time warning.
3. **The SDK 56 `fetch` swap sits under authentication.** With `autoRefreshToken: true`,
   a subtle transport regression presents as silent logouts, which is easy to
   misattribute to Supabase or RLS. Memory notes that blaming RLS without evidence has
   burned time here before.
4. **TypeScript 5.9 → 6.x under `strict` + `noUncheckedIndexedAccess`** may surface a
   nontrivial error count across ~70 source files.
5. **worklets 0.5 → 0.10 across five pre-1.0 minors**, under the gesture layer this
   rewrite exists to fix (CLAUDE.md §4.2).
6. **iOS 16.4 floor** drops real devices. Product call, not an engineering one.
7. **`expo install` discipline**: gesture-handler's npm latest (3.2.1) is a major ahead
   of what SDK 57 wants (2.32.0). One `npm install @latest` puts the project in an
   unsupported state.

---

## 7. Decisions needed from Mark

- **Is the iOS 16.4 minimum acceptable?** It is unavoidable from SDK 56 onward, so the
  only real choice is staying on 55 or accepting it.
- **Markdown renderer:** ride it out (recommended), or budget a follow-up slice for
  `@ronradtke/react-native-markdown-display` or `react-native-enriched-markdown`.
- **Timing:** the demo work in `FINDINGS-financial.md` and this upgrade both touch
  `app.config.ts` and `eas.json`. Doing them concurrently will conflict. Recommend the
  first EAS build and the financial slice land first, then this upgrade, since SDK 57
  brings no capability the demo needs.
- **Does the upgrade need to happen now at all?** Nothing here is forced. SDK 54 is not
  end-of-life, and the strongest argument for moving is that each skipped SDK makes the
  eventual jump larger, not that anything is currently broken.

---

## Sources

Expo changelogs for [SDK 55](https://expo.dev/changelog/sdk-55),
[SDK 56](https://expo.dev/changelog/sdk-56), [SDK 57](https://expo.dev/changelog/sdk-57)
and [SDK 54](https://expo.dev/changelog/sdk-54); the
[Upgrade Expo SDK walkthrough](https://docs.expo.dev/workflow/upgrading-expo-sdk-walkthrough/);
the [New Architecture guide](https://docs.expo.dev/guides/new-architecture/);
`expo/expo@sdk-57:packages/expo/bundledNativeModules.json` for all SDK 57 target
versions; the
[Reanimated 3.x → 4.x migration guide](https://docs.swmansion.com/react-native-reanimated/docs/guides/migration-from-3.x/)
and [reanimated issue #8231](https://github.com/software-mansion/react-native-reanimated/issues/8231)
for the babel plugin move; the npm registry (2026-09-10) for published versions and
last-modified dates; and
[react-native-markdown-display on npm](https://www.npmjs.com/package/react-native-markdown-display)
plus its [maintained fork](https://www.npmjs.com/package/@ronradtke/react-native-markdown-display)
for the abandonment finding.
