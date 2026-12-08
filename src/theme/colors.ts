/**
 * Onward palette: "teal and coral" (Mark, 2026-12-08). Eight decided colours:
 *   primary #0F5C63 · secondary #2F8F83 · accent (coral) #E8734A · background #FBF7F0
 *   surface #FFFFFF · ink #12303A · ink-muted #3F5A61 · tint #D9ECE9
 *
 * The KEY NAMES below are inherited from moosii-rn and no longer describe the colours.
 * They are kept because files shared with upstream import them by name
 * (components/play/ui.tsx, components/moment/MomentFrame.tsx); renaming them would make
 * every later cherry-pick conflict for nothing the user can see. Read the role comment,
 * not the key.
 *
 * RULES (Mark's, plus what the contrast numbers force):
 *   - White text goes on primary only (7.7:1). A button that must stand out is primary.
 *   - Coral is decorative: edges, rings, dots, icons, large marks. Never text, and never
 *     a fill with text on it. On white it is 3.0:1, on the background 2.8:1.
 *   - Secondary is 3.9:1 on white, so it is for bars, borders and selected outlines, not
 *     text. Text in that family uses `darkBuddha` (6.0:1 on white, 4.9:1 on tint).
 *   - Body text is ink, supporting text is ink-muted; both pass 4.5:1 on background,
 *     surface and tint.
 *   - No coral on the distress or symptom screens (components/updates/).
 *
 * Six values are DERIVED, because the eight leave gaps. Each says what it is for.
 */
export const palette = {
  moosiiPurple: '#0F5C63', // PRIMARY — headers, primary buttons, active tab
  lavender: '#5C747A',     // derived: ink-muted, lighter — placeholder and read-only text (4.6:1 on background)
  redOrange: '#B3412E',    // derived (same as error): attention marks in the games. NOT coral — these
                           // frames and rings carry meaning, and coral is only 3.0:1 on white, 2.5:1 on tint
  coralOrange: '#0A454B',  // derived: primary, darker — pressed state of a primary button
  neutral: '#FBF7F0',      // BACKGROUND
  buddhaGold: '#E8734A',   // ACCENT (coral) — decorative only, never under or as text
  darkBuddha: '#1F6E65',   // derived: secondary, darker — badge and highlight TEXT
  lightBuddha: '#2F8F83',  // SECONDARY — progress bars, selected outlines, badge borders
  paleBuddha: '#D9ECE9',   // TINT — progress track, quiet fills, selected rows
  mauve: '#F8D9CC',        // derived: coral, pale — illustration only (unused today)
  error: '#B3412E',        // derived: error text and icons (5.3:1 on background, 5.7:1 on white)
  ink: '#12303A',          // INK — body text and headings
  mutedInk: '#3F5A61',     // INK-MUTED — supporting text, labels, captions
  mist: '#6E9C9B',         // derived: primary, light — input and row outlines (3.0:1 on white), finished progress dots
} as const;

export const colors = {
  // Surfaces
  background: palette.neutral,           // default screen bg — NOT white
  surface: '#FFFFFF',                    // raised cards on top of the background
  surfaceMuted: palette.paleBuddha,      // info/highlight panels
  tint: palette.paleBuddha,              // progress track, quiet fills

  // Text
  textPrimary: palette.ink,              // body + headings on light bg
  textSecondary: palette.mutedInk,       // labels, captions, hints
  textOnDark: '#FFFFFF',                 // text on PRIMARY surfaces only (7.7:1)
  textDisabled: palette.lavender,        // placeholders, read-only values

  // Interactive
  primary: palette.moosiiPurple,         // app bar, primary surfaces
  primaryOnDark: palette.paleBuddha,     // supporting text inside primary surfaces (6.3:1)
  secondary: palette.lightBuddha,        // progress fill, selected outlines — not text
  ctaBackground: palette.moosiiPurple,   // primary button. On a primary-coloured screen
                                         // the button is inverted locally (surface + ink).
  ctaPressed: palette.coralOrange,       // pressed state for the primary button
  ctaText: '#FFFFFF',                    // text on the primary button (7.7:1)

  // Accent (badges, highlights)
  accent: palette.darkBuddha,            // badge and highlight TEXT (not coral)
  accentBackground: palette.paleBuddha,
  accentBorder: palette.lightBuddha,
  highlight: palette.buddhaGold,         // CORAL — edges, rings, dots. Never text, never under text.

  // Borders
  border: 'rgba(15, 92, 99, 0.2)',       // primary at 20% — soft hairlines
  borderStrong: palette.mist,

  // States
  success: palette.darkBuddha,           // a correct answer's outline
  successBackground: palette.paleBuddha,
  error: palette.error,
  errorBackground: 'rgba(179, 65, 46, 0.08)',
} as const;
