export const palette = {
  moosiiPurple: '#451C46',
  lavender: '#BA9ABB',
  redOrange: '#FC570D',
  coralOrange: '#F4987D',
  neutral: '#F2F0E8',
  buddhaGold: '#BEB400',
  darkBuddha: '#6C6228',
  lightBuddha: '#E1D87E',
  paleBuddha: '#FDF6CD',
  mauve: '#ECB7D9',
  error: '#FF4B33',
} as const;

export const colors = {
  // Surfaces
  background: palette.neutral,           // default screen bg — NOT white
  surface: '#FFFFFF',                    // raised cards on top of neutral bg
  surfaceMuted: palette.paleBuddha,      // info/highlight panels

  // Text
  textPrimary: palette.moosiiPurple,     // body + headings on light bg
  textSecondary: palette.darkBuddha,     // labels, captions, hints
  textOnDark: palette.neutral,           // text on purple/orange backgrounds
  textDisabled: palette.lavender,

  // Interactive
  primary: palette.moosiiPurple,         // app bar, primary surfaces
  primaryOnDark: palette.lavender,       // accents inside purple surfaces
  ctaBackground: palette.redOrange,      // primary CTA button
  ctaPressed: palette.coralOrange,       // pressed/hover state for CTA
  ctaText: palette.neutral,              // text on CTA button

  // Accent (badges, highlights)
  accent: palette.darkBuddha,
  accentBackground: palette.paleBuddha,
  accentBorder: palette.lightBuddha,

  // Borders
  border: 'rgba(69, 28, 70, 0.12)',      // moosiiPurple at 12% — soft hairlines
  borderStrong: palette.lavender,

  // States
  error: palette.error,
  errorBackground: 'rgba(255, 75, 51, 0.08)',
} as const;
