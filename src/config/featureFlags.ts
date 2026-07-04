// Hard feature flags. Default OFF — a flag is only on when its env var is the
// literal string 'true' at bundle time (EXPO_PUBLIC_* is inlined by Expo), so
// production builds that don't set it can never reach the gated code path.
export const featureFlags = {
  // Free-form parent updates (entry card → sheet → classify/ack/distress).
  // Buildable/testable on internal builds; stays OFF until the clinical gate clears.
  freeformUpdatesEnabled: process.env.EXPO_PUBLIC_FREEFORM_UPDATES_ENABLED === 'true',
} as const;
