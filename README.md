# onward-rn

React Native / Expo (SDK 58, managed workflow) app for **Onward** — life after cancer
treatment. A fork of `moosii-rn`; read the header of [CLAUDE.md](CLAUDE.md) first. This
file covers running it.

Add and update dependencies with `npx expo install`, never `npm install <pkg>` — see the
SDK version and dependency rules in [CLAUDE.md](CLAUDE.md).

## What it talks to

| | |
|---|---|
| Supabase project | `kgidcpuvsktqwwrzyvne` (a demo database; it is wiped, not promoted) |
| Backend | `https://moosii-cms-backend-1.onrender.com` (`GET /version` → `domain: "onward"`) |

Local dev reads `.env.local` (gitignored — never commit it):

```
EXPO_PUBLIC_SUPABASE_URL=https://kgidcpuvsktqwwrzyvne.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=<the onward anon key — never the service-role key>
EXPO_PUBLIC_BACKEND_URL=https://moosii-cms-backend-1.onrender.com
```

Optional flags. All three features are ON by default; each line below turns one OFF, and
only the literal `false` does so:

```
EXPO_PUBLIC_DAILY_GAMES_ENABLED=false       # hides the Games tab (Sudoku, Word of the Day)
EXPO_PUBLIC_TAKE_A_MOMENT_ENABLED=false     # hides the Moment tab (Take a Moment)
EXPO_PUBLIC_FREEFORM_UPDATES_ENABLED=false  # removes "How are things going today?" from the path
```

Word of the Day's seven words and the Take a Moment scripts are provisional and have not
been clinically reviewed.

Free-text updates ("How are things going today?" at the top of the path) are on by
default. They call `POST /classify-update`, which can take over a minute when the backend
has been asleep; the app waits up to two minutes for that one call.

`EXPO_PUBLIC_*` values are inlined when the bundle is built, so restart the dev server
with `--clear` after changing any of them.

## Run it on a phone with Expo Go

Expo Go is enough — no development build is needed. Every native module this app uses
ships inside Expo Go for SDK 58, and sign-in is an emailed code, so there is no deep link
or custom scheme to register.

1. Install **Expo Go** from the App Store or Play Store. It must support SDK 58; an older
   Expo Go will refuse to open the project.
2. Put the phone and this computer on the same Wi-Fi.
3. In this folder:

   ```bash
   npm install
   ```

   ```bash
   npx expo start --go --clear
   ```

   `--go` matters: `expo-dev-client` is installed, so without it the dev server targets a
   development build and Expo Go cannot open the link.
4. **Open the project from inside Expo Go.** On Android, use Expo Go's own "Scan QR code".
   On iPhone, if the Camera app's QR link fails with an unknown-scheme error, open Expo Go
   and use "Enter URL manually" with the `exp://…:8081` address the terminal prints.
5. If the phone cannot reach the computer (guest Wi-Fi, VPN, firewall), restart with a
   tunnel:

   ```bash
   npx expo start --go --clear --tunnel
   ```

   The first time, Expo asks to install `@expo/ngrok`; say yes.

The first request after the backend has been idle can take 20–30 seconds: the Render
instance sleeps after about 15 minutes without traffic. The app waits for it, and says so:
every wait between entering the sign-in code and the first screen shows "Getting things
ready…", then after ten seconds "Still working. This can take up to a minute."

**Sign-up is switched off on the onward Supabase project** ("Allow new users to sign up"
is OFF), so only an email that already has an account there can sign in. A new address is
refused at the "Send code" step: Supabase answers `422 signup_disabled`, and the screen shows
"Signups not allowed for this instance".

## Checks

```bash
npx tsc --noEmit
```

```bash
npx expo-doctor
```

```bash
npx eslint .
```

Lint uses the default Expo rules (`eslint.config.js`). It currently reports 54 errors, all in
code inherited from `moosii-rn` — mostly the React compiler rules in the games and Take a
Moment screens. There are no tests in this repo yet.

## Builds

**There are none, on purpose.** No EAS project is linked: `app.json` has no
`extra.eas.projectId`, no update URL and no `runtimeVersion`, and `eas.json` holds a single
`development` profile with no channel. Never run `eas build`, `eas update` or `eas submit`
until an onward EAS project exists, and never re-add Moosii's values — see the header of
[CLAUDE.md](CLAUDE.md).

The bundle id / Android package `com.mooseco.onward` in `app.config.ts` is a placeholder.

When the onward project is created, note that `eas init` cannot write into a TypeScript
dynamic config — it fails with `Error reading Expo config … Unexpected token '{'` after
creating the project. Move `app.config.ts` aside for the one command, then put it back:

```bash
mv app.config.ts app.config.ts.tmp && npx eas-cli@latest init && mv app.config.ts.tmp app.config.ts
```

## Placeholder artwork

`assets/icon.png`, `adaptive-icon.png`, `splash.png` and `icon-cream.png` are generated
stand-ins in the provisional palette:

```bash
node scripts/make-placeholder-assets.mjs
```

Replace the files (keep the names) when real artwork exists.
