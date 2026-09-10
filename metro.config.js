const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// Make the `react-native` export condition win over `import` for packages that publish
// both an ESM and a CommonJS build.
//
// Why this is load-bearing: @supabase/supabase-js has an optional OpenTelemetry hook.
// Its CommonJS build (which the package's own `react-native` export condition points at)
// loads it with require(); its ESM build uses `import(OTEL_PKG)` — a dynamic import with
// a computed specifier. Metro leaves that expression alone, and the Hermes compiler then
// rejects it outright with "Invalid expression encountered", which fails the bytecode
// step of every production bundle. Dev bundles are unaffected because they are not
// compiled ahead of time, so this only ever shows up in `expo export` / EAS Build.
//
// Verified present on SDK 54 as well, so this is a long-standing latent bug rather than
// SDK 57 fallout — it was simply never hit, because the project had only run in Expo Go.
// Dropping `import` in favour of `require` is the conventional React Native resolution
// order and keeps Metro on CommonJS builds generally.
config.resolver.unstable_conditionNames = ['react-native', 'require'];

module.exports = config;
