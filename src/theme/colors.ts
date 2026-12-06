/**
 * Onward palette (Mark, 2026-12-06, provisional):
 *   primary #5E7288 · secondary #93A58C · accent #C9A45C · background #F6F3EE
 *
 * The KEY NAMES below are inherited from moosii-rn and no longer describe the colours.
 * They are kept because files shared with upstream import them by name
 * (components/play/ui.tsx, components/moment/MomentFrame.tsx); renaming them would make
 * every later cherry-pick conflict for nothing the user can see. Read the role comment,
 * not the key.
 *
 * Everything not one of the four decided colours is DERIVED from them to make text
 * readable — the four alone do not give a dark enough ink for an over-60 audience:
 *   - #5E7288 on #F6F3EE is 4.5:1, borderline for body text, so body text uses `ink`.
 *   - #C9A45C fails as a text colour on every surface here, so the accent is decorative.
 */
export const palette = {
  moosiiPurple: '#5E7288', // PRIMARY — headers, buttons, active states
  lavender: '#8794A1',     // primary, muted — placeholder text, inactive tab icons
  redOrange: '#B3412E',    // attention marks in the games (conflict patterns); never text
  coralOrange: '#4B5D70',  // primary, darker — pressed state of a primary button
  neutral: '#F6F3EE',      // BACKGROUND
  buddhaGold: '#C9A45C',   // ACCENT — decorative only, never under or as text
  darkBuddha: '#4F6349',   // secondary, dark — badge and highlight text
  lightBuddha: '#93A58C',  // SECONDARY — badge borders, soft fills
  paleBuddha: '#E8EDE4',   // secondary, very light — highlight panels, selected rows
  mauve: '#E3D2AE',        // accent, pale — illustration only
  error: '#B3412E',        // error text and icons (5:1 on the background)
  // Added for onward.
  ink: '#2B3743',          // primary, very dark — body text and headings
  mutedInk: '#52606D',     // labels, captions, hints
  mist: '#B4BFCA',         // primary, light — strong hairlines, finished progress dots
} as const;

export const colors = {
  // Surfaces
  background: palette.neutral,           // default screen bg — NOT white
  surface: '#FFFFFF',                    // raised cards on top of the background
  surfaceMuted: palette.paleBuddha,      // info/highlight panels

  // Text
  textPrimary: palette.ink,              // body + headings on light bg
  textSecondary: palette.mutedInk,       // labels, captions, hints
  textOnDark: '#FFFFFF',                 // text on primary-coloured surfaces (5:1)
  textDisabled: palette.lavender,

  // Interactive
  primary: palette.moosiiPurple,         // app bar, primary surfaces
  primaryOnDark: '#EEF1F4',              // secondary text inside primary surfaces
  ctaBackground: palette.moosiiPurple,   // primary button. On a primary-coloured screen
                                         // the button is inverted locally (surface + ink).
  ctaPressed: palette.coralOrange,       // pressed state for the primary button
  ctaText: '#FFFFFF',                    // text on the primary button (5:1)

  // Accent (badges, highlights)
  accent: palette.darkBuddha,
  accentBackground: palette.paleBuddha,
  accentBorder: palette.lightBuddha,

  // Borders
  border: 'rgba(94, 114, 136, 0.2)',     // primary at 20% — soft hairlines
  borderStrong: palette.mist,

  // States
  error: palette.error,
  errorBackground: 'rgba(179, 65, 46, 0.08)',
} as const;
