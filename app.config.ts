import type { ConfigContext, ExpoConfig } from 'expo/config';

/**
 * Per-variant app config. `app.json` stays as the static base (so `eas init` can
 * write `extra.eas.projectId` into it and tooling that only reads static config
 * still works); this file layers the variant-specific identity on top.
 *
 * APP_VARIANT selects the build identity. It is set per EAS build profile in
 * `eas.json`; locally it defaults to 'moosii' so `expo start` behaves exactly as
 * before. The Supabase / backend endpoints are NOT switched here — they are plain
 * EXPO_PUBLIC_* env vars read by src/lib/supabase.ts and src/lib/orchestration.ts,
 * supplied by the same EAS profile (or .env.local in local dev).
 */
const VARIANTS = ['moosii', 'financial'] as const;
type Variant = (typeof VARIANTS)[number];

const raw = process.env.APP_VARIANT ?? 'moosii';
if (!(VARIANTS as readonly string[]).includes(raw)) {
  throw new Error(`APP_VARIANT must be one of ${VARIANTS.join(' | ')} (got "${raw}")`);
}
const variant = raw as Variant;

// Identity per variant. Everything else (icons, splash, plugins, orientation, ...)
// comes from app.json unchanged. When something must differ per build — an
// entitlement, an infoPlist key, a plugin — it belongs in this table, keyed off the
// variant, so the bundle identifier and its build-time config always move together.
const IDENTITY: Record<Variant, Pick<ExpoConfig, 'name' | 'scheme'> & { appId: string }> = {
  moosii: { name: 'Moosii', scheme: 'moosii', appId: 'com.moosii.app' },
  // Financial-partner variant. Installs side by side with Moosii (distinct app id +
  // scheme). Points at a separate Supabase project + backend via its EAS profile.
  financial: { name: 'Moosii Financial', scheme: 'moosii-financial', appId: 'com.moosii.app.financial' },
};

export default ({ config }: ConfigContext): ExpoConfig => {
  const id = IDENTITY[variant];
  return {
    ...config,
    name: id.name,
    slug: config.slug ?? 'moosii-rn', // one EAS project for both variants
    scheme: id.scheme,
    ios: { ...config.ios, bundleIdentifier: id.appId },
    android: { ...config.android, package: id.appId },
    extra: { ...config.extra, appVariant: variant },
  };
};
