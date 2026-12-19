import { Platform, type TextStyle } from 'react-native';

/**
 * Text roles from the Figma type scale. iOS maps to Dynamic Type styles in the
 * system font (SF Pro); Android maps to the Material 3 type scale in Roboto.
 * Sizes scale with the user's text-size setting (allowFontScaling stays on).
 */
type Role =
  | 'largeTitle'
  | 'title'
  | 'detailTitle'
  | 'cardTitle'
  | 'headline'
  | 'body'
  | 'longform'
  | 'meta'
  | 'metaStrong'
  | 'caption'
  | 'label'
  | 'countdown'
  | 'stat'
  | 'timeLeft';

const tabular: TextStyle = { fontVariant: ['tabular-nums'] };

const iosRoles: Record<Role, TextStyle> = {
  largeTitle: { fontSize: 34, lineHeight: 41, fontWeight: '700', letterSpacing: 0.4 },
  title: { fontSize: 28, lineHeight: 34, fontWeight: '700' },
  detailTitle: { fontSize: 22, lineHeight: 28, fontWeight: '700', letterSpacing: -0.26 },
  cardTitle: { fontSize: 20, lineHeight: 25, fontWeight: '600', letterSpacing: -0.45 },
  headline: { fontSize: 17, lineHeight: 22, fontWeight: '600', letterSpacing: -0.43 },
  body: { fontSize: 17, lineHeight: 22, letterSpacing: -0.43 },
  longform: { fontSize: 17, lineHeight: 26, letterSpacing: -0.43 },
  meta: { fontSize: 13, lineHeight: 18, letterSpacing: -0.08 },
  metaStrong: { fontSize: 13, lineHeight: 18, fontWeight: '600', letterSpacing: -0.08 },
  caption: { fontSize: 12, lineHeight: 16 },
  label: { fontSize: 15, lineHeight: 20, fontWeight: '600', letterSpacing: -0.23 },
  countdown: { fontSize: 34, lineHeight: 41, fontWeight: '700', letterSpacing: 0.4, ...tabular },
  stat: { fontSize: 22, lineHeight: 28, fontWeight: '700', ...tabular },
  timeLeft: { fontSize: 15, lineHeight: 20, fontWeight: '600', letterSpacing: -0.23, ...tabular },
};

const androidRoles: Record<Role, TextStyle> = {
  largeTitle: { fontSize: 28, lineHeight: 36 },
  title: { fontSize: 24, lineHeight: 32 },
  detailTitle: { fontSize: 24, lineHeight: 32 },
  cardTitle: { fontSize: 16, lineHeight: 24, fontWeight: '500', letterSpacing: 0.15 },
  headline: { fontSize: 16, lineHeight: 24, fontWeight: '500', letterSpacing: 0.15 },
  body: { fontSize: 16, lineHeight: 24, letterSpacing: 0.5 },
  longform: { fontSize: 16, lineHeight: 24, letterSpacing: 0.5 },
  meta: { fontSize: 14, lineHeight: 20, letterSpacing: 0.25 },
  // Same size as `meta` so a bold label and the plain text beside it share a baseline.
  metaStrong: { fontSize: 14, lineHeight: 20, fontWeight: '500', letterSpacing: 0.1 },
  caption: { fontSize: 12, lineHeight: 16, letterSpacing: 0.4 },
  label: { fontSize: 14, lineHeight: 20, fontWeight: '500', letterSpacing: 0.1 },
  countdown: { fontSize: 36, lineHeight: 44, ...tabular },
  stat: { fontSize: 24, lineHeight: 32, ...tabular },
  timeLeft: { fontSize: 14, lineHeight: 20, fontWeight: '500', letterSpacing: 0.1, ...tabular },
};

export const type: Record<Role, TextStyle> = Platform.OS === 'android' ? androidRoles : iosRoles;

/**
 * Justified paragraphs. Only for multi-line body copy (instructions, announcements,
 * footers, notes) — never for titles, rows, single lines or centred text, where
 * justification opens wide gaps between words.
 */
export const justified: TextStyle = { textAlign: 'justify' };

/**
 * Spread onto a justified <Text>: Android hyphenates long words so the word gaps
 * stay even. (iOS justifies without hyphenation; React Native has no option for it.)
 */
export const paragraphProps = { android_hyphenationFrequency: 'normal' } as const;

export const radius = {
  card: Platform.OS === 'android' ? 20 : 24,
  row: Platform.OS === 'android' ? 4 : 0,
  button: 20,
} as const;

/**
 * Spacing scale (4pt grid).
 * gutter  — screen edge to cards/lists; page text on list screens.
 * gap     — between sibling cards or buttons.
 * section — between groups on a screen (clearly more than a title-to-list gap of 8).
 * page    — side margin for full-screen onboarding and reading text.
 * bottom  — breathing room after the last item (tab bar insets are added by the system).
 */
export const space = { gutter: 16, gap: 12, section: 28, page: 24, bottom: 32 } as const;
