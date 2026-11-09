# moosii-rn

React Native / Expo (SDK 58, managed workflow) client for Moosii. Product and
architecture context lives in [CLAUDE.md](CLAUDE.md); this file covers running and
building.

Add and update dependencies with `npx expo install`, never `npm install` — see the SDK
version and dependency rules in [CLAUDE.md](CLAUDE.md).

## Local development

```bash
npm install
npx expo start
```

### Running in Expo Go

`expo-dev-client` is a dependency (the `*-dev` build profiles need it), so `npx expo start`
targets a development build by default. To run in Expo Go instead, ask for it explicitly:

```bash
npx expo start --go
```

The Expo Go app on the device has to match the project's SDK version — currently SDK 58.
An older Expo Go will fail to open the project, so update it from the App Store or Play
Store after an SDK upgrade.

**Open the project from inside Expo Go — do not scan the QR with the iPhone Camera app.**
Camera opens the QR as a web page, and that page defaults to the Development Build option,
so the link it hands over uses the custom `moosii://` scheme. Nothing is installed to
answer that scheme, so Expo Go reports an unknown scheme and the dev server logs
`Unable to determine redirect location for runtime 'custom'`. Either scan from Expo Go's
own scanner, or use "Enter URL manually" and type the `exp://` URL the terminal prints,
for example `exp://192.168.68.56:8081`. If the project is listed under Recent in Expo Go,
clear it first: that entry can still hold the old custom-scheme URL.

Local dev reads `.env.local` (gitignored). It needs:

```
EXPO_PUBLIC_SUPABASE_URL=
EXPO_PUBLIC_SUPABASE_ANON_KEY=
EXPO_PUBLIC_BACKEND_URL=
EXPO_PUBLIC_FREEFORM_UPDATES_ENABLED=false
```

`APP_VARIANT` is not needed locally; it defaults to `moosii`.

## App variants

The app ships as two variants from one codebase and one EAS project. The variant is
chosen by the `APP_VARIANT` env var, which `app.config.ts` turns into the build
identity (`app.json` is the static base; `app.config.ts` layers the variant on top):

| variant | name | iOS bundle id / Android package | scheme |
|---|---|---|---|
| `moosii` (default) | Moosii | `com.moosii.app` | `moosii` |
| `financial` | Moosii Financial | `com.moosii.app.financial` | `moosii-financial` |

Nothing under `src/` knows about the variant. Which Supabase project and backend a
build talks to is decided purely by the `EXPO_PUBLIC_*` env vars that the EAS build
profile supplies.

## EAS builds

`.env.local` never reaches EAS Build (it is gitignored, and EAS honours `.gitignore`),
so every build profile in `eas.json` carries its own `EXPO_PUBLIC_*` values. They are
public by design: the anon key and URLs are safe to bundle, RLS protects the data.
Never put a service-role key in `eas.json`.

Base profiles `development`, `preview`, `production` carry no env and are not built
directly. Build the variant profiles:

| profile | extends | variant | notes |
|---|---|---|---|
| `moosii` | preview | moosii | internal distribution, prod Supabase + backend, feature flags off |
| `moosii-dev` | development | moosii | dev client, prod Supabase + backend, free-form updates flag on |
| `financial` | preview | financial | **stub** — placeholder Supabase URL/key and backend URL |
| `financial-dev` | development | financial | **stub** — same placeholders |

```bash
npx eas-cli@latest build --profile moosii --platform ios
```

```bash
npx eas-cli@latest build --profile moosii --platform android
```

The `financial` profiles build a valid app with the right identity, but the values
are `PLACEHOLDER-…` strings: the second Supabase project and second backend
deployment do not exist yet. Replace the three `EXPO_PUBLIC_*` values in both
`financial*` profiles once they do. The financial build must point at its own backend
deployment, because the backend verifies app JWTs against the Supabase project it is
configured with.

The EAS CLI is deliberately not a project dependency (expo-doctor flags that). Use
`npx eas-cli@latest …` or install it globally with `npm i -g eas-cli`.

Development profiles use `expo-dev-client`; run them with `npx expo start --dev-client`.

### First-time setup on a new machine

```bash
npx eas-cli@latest login
```

The project is already linked: `app.json` carries `extra.eas.projectId`
(`c55619fb-c470-4ae5-9ea5-a4f6156d43bd`, account `luckyrolls`), and `app.config.ts`
spreads `extra` through, so both variants inherit it.

If the link ever needs redoing, note that `eas init` cannot write into a TypeScript
dynamic config — it fails with `Error reading Expo config … Unexpected token '{'` after
creating the project. Move `app.config.ts` aside for the one command, then put it back:

```bash
mv app.config.ts app.config.ts.tmp && npx eas-cli@latest init && mv app.config.ts.tmp app.config.ts
```

Reading the config works fine, so only `init` needs this; `eas build` and `eas config`
handle `app.config.ts` normally.
