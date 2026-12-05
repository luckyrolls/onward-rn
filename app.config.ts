import type { ConfigContext, ExpoConfig } from 'expo/config';

/**
 * Per-variant app config. `app.json` stays as the static base; this file layers the
 * variant's display name and scheme on top.
 *
 * NO BUILD IDENTITY IS SET, ON PURPOSE. This repo is a fork of moosii-rn and used to
 * carry Moosii's EAS project id, update URL and bundle ids, which meant an `eas build`
 * or `eas update` run here would have landed on the Moosii app. They were removed, so
 * there is no `extra.eas.projectId`, no `updates.url`, no `runtimeVersion`, no
 * `ios.bundleIdentifier` and no `android.package` — here or in app.json. Those get set
 * once, when a NEW onward EAS project exists. Never restore Moosii's values. See the
 * header of CLAUDE.md.
 *
 * APP_VARIANT is inherited from moosii-rn and defaults to 'moosii'. The Supabase /
 * backend endpoints are NOT switched here — they are plain EXPO_PUBLIC_* env vars read
 * by src/lib/supabase.ts and src/lib/orchestration.ts (.env.local in local dev).
 */
const VARIANTS = ['moosii', 'financial'] as const;
type Variant = (typeof VARIANTS)[number];

const raw = process.env.APP_VARIANT ?? 'moosii';
if (!(VARIANTS as readonly string[]).includes(raw)) {
  throw new Error(`APP_VARIANT must be one of ${VARIANTS.join(' | ')} (got "${raw}")`);
}
const variant = raw as Variant;

// Display name and scheme per variant. Everything else (icons, splash, plugins,
// orientation, ...) comes from app.json unchanged.
const IDENTITY: Record<Variant, Pick<ExpoConfig, 'name' | 'scheme'>> = {
  moosii: { name: 'Moosii', scheme: 'moosii' },
  financial: { name: 'Moosii Financial', scheme: 'moosii-financial' },
};

export default ({ config }: ConfigContext): ExpoConfig => {
  const id = IDENTITY[variant];
  return {
    ...config,
    name: id.name,
    slug: config.slug ?? 'onward-rn',
    scheme: id.scheme,
    extra: { ...config.extra, appVariant: variant },
  };
};
