import { Text, type TextStyle } from 'react-native';

import { htmlToRich } from '@/lib/html';
import { openLink } from '@/lib/open-link';
import { useColors } from '@/theme/colors';
import { justified, paragraphProps } from '@/theme/type';

/**
 * Sakai HTML (instructions, announcements) as readable text with tappable links:
 * lecturers' <a> links, bare web addresses and email addresses.
 */
export function RichText({ html, style }: { html: string; style: TextStyle | TextStyle[] }) {
  const c = useColors();
  const segments = htmlToRich(html);
  const hasLinks = segments.some((s) => s.href);
  return (
    // Copy-select stays on for plain text; with links, taps must reach the links.
    <Text style={[justified, style]} selectable={!hasLinks} {...paragraphProps}>
      {segments.map((segment, i) =>
        segment.href ? (
          <Text
            key={i}
            accessibilityRole="link"
            onPress={() => void openLink(segment.href ?? '')}
            suppressHighlighting={false}
            style={{ color: c.text, fontWeight: '600', textDecorationLine: 'underline' }}
          >
            {segment.text}
          </Text>
        ) : (
          segment.text
        ),
      )}
    </Text>
  );
}
