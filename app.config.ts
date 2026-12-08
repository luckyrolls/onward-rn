import type { ConfigContext, ExpoConfig } from 'expo/config';

/**
 * App identity for Onward. `app.json` is the static base (name, scheme, icons, splash,
 * plugins); this file adds what needs a comment or cannot live in JSON.
 *
 * PLACEHOLDER — `com.mooseco.onward` is a provisional bundle id / Android package
 * (Mark, 2026-12-06). It is not registered with Apple or Google and is expected to
 * change before the first store build. Change it here, in this one constant.
 *
 * NO EAS PROJECT IS LINKED, ON PURPOSE. There is no `extra.eas.projectId`, no
 * `updates.url` and no `runtimeVersion` here or in app.json. This repo is a fork of
 * moosii-rn; Moosii's values were removed so nothing run here can build for, or publish
 * to, the Moosii app. They get set once, when a NEW onward EAS project exists. Never
 * restore Moosii's. See the header of CLAUDE.md.
 *
 * Which Supabase project and backend the app talks to is NOT decided here — those are
 * plain EXPO_PUBLIC_* env vars read by src/lib/supabase.ts and src/lib/backend.ts
 * (.env.local in local dev).
 */
const PLACEHOLDER_APP_ID = 'com.mooseco.onward';

/**
 * The puzzle domain Word of the Day filters on (src/lib/wordPuzzles.ts reads
 * `extra.appVariant`, a key name inherited from moosii-rn's build variants).
 *
 * DELIBERATELY MISLABELLED (Mark, 2026-12-08). The value is 'moosii', and every entry in
 * src/content/word-puzzles.json is tagged "moosii", although the words are Onward's. The
 * vendored games code only accepts the domains 'moosii' and 'financial', so an entry
 * tagged 'onward' is thrown away by its validator. When moosii-games learns the 'onward'
 * domain and is synced here, change this constant and the tag on every entry to 'onward'
 * in the same commit.
 */
const PUZZLE_DOMAIN = 'moosii';

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: config.name ?? 'Onward',
  slug: config.slug ?? 'onward-rn',
  ios: { ...config.ios, bundleIdentifier: PLACEHOLDER_APP_ID },
  android: { ...config.android, package: PLACEHOLDER_APP_ID },
  extra: { ...config.extra, appVariant: PUZZLE_DOMAIN },
});
