import { Children, Fragment, type ReactNode } from 'react';
import {
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  type AccessibilityActionEvent,
  type AccessibilityActionInfo,
  type ViewStyle,
} from 'react-native';

import { useColors } from '@/theme/colors';
import { justified, paragraphProps, radius, space, type } from '@/theme/type';

const isAndroid = Platform.OS === 'android';

/**
 * Where the row text starts, so iOS separators line up with it (row padding 16 +
 * leading element + 12 gap). Pass the one that matches the rows in a Section.
 */
export const INSET = {
  /** Rows with no leading element (toggles). */
  none: 16,
  /** Rows led by an 8pt status dot (deadlines, announcements). */
  dot: 36,
  /** Rows led by a 20pt icon (settings, facts, files). */
  icon: 48,
  /** Rows led by the 46pt course badge. */
  badge: 74,
} as const;

type SectionProps = {
  title?: string;
  count?: number | string;
  titleColor?: string;
  footer?: string;
  /** Separator indent; defaults to INSET.none. */
  inset?: number;
  children: ReactNode;
  style?: ViewStyle;
};

/**
 * A titled group of rows. iOS: inset-grouped list (one card, hairline separators).
 * Android: Material 3 Expressive segmented list (rows with 2dp gaps, 20dp outer radius).
 */
export function Section({ title, count, titleColor, footer, inset = INSET.none, children, style }: SectionProps) {
  const c = useColors();
  const rows = Children.toArray(children).filter(Boolean);
  return (
    <View style={[styles.section, style]}>
      {title ? (
        <View style={styles.header}>
          <Text style={[isAndroid ? type.label : type.headline, { color: titleColor ?? c.text }]} accessibilityRole="header">
            {title}
          </Text>
          {count !== undefined ? <Text style={[type.meta, { color: c.textSecondary }]}>{count}</Text> : null}
        </View>
      ) : null}
      <View
        style={[
          styles.group,
          isAndroid ? { gap: 2 } : { backgroundColor: c.card },
        ]}
      >
        {rows.map((row, index) => (
          <Fragment key={index}>
            {row}
            {!isAndroid && index < rows.length - 1 ? (
              <View style={[styles.separator, { marginLeft: inset, backgroundColor: c.separator }]} />
            ) : null}
          </Fragment>
        ))}
      </View>
      {footer ? (
        <Text style={[type.meta, justified, styles.footer, { color: c.textSecondary }]} {...paragraphProps}>
          {footer}
        </Text>
      ) : null}
    </View>
  );
}

type RowProps = {
  children: ReactNode;
  onPress?: () => void;
  onLongPress?: () => void;
  accessibilityLabel?: string;
  /** Extra actions for screen readers (the swipe and long-press actions). */
  accessibilityActions?: AccessibilityActionInfo[];
  onAccessibilityAction?: (event: AccessibilityActionEvent) => void;
  style?: ViewStyle;
};

/** Padding and height of a list row, for custom pressables that must match Row. */
export const rowStyle: ViewStyle = { minHeight: isAndroid ? 56 : 52, paddingHorizontal: 16, paddingVertical: 12 };

/** A pressable list row with the platform's row surface and press feedback. */
export function Row({ children, onPress, onLongPress, accessibilityLabel, accessibilityActions, onAccessibilityAction, style }: RowProps) {
  const c = useColors();
  const base = [styles.row, isAndroid && { backgroundColor: c.card, borderRadius: radius.row }, style];
  if (!onPress) return <View style={base}>{children}</View>;
  return (
    <Pressable
      onPress={onPress}
      onLongPress={onLongPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityActions={accessibilityActions}
      onAccessibilityAction={onAccessibilityAction}
      android_ripple={{ color: c.fill }}
      style={({ pressed }) => [base, !isAndroid && pressed && { backgroundColor: c.fill }]}
    >
      {children}
    </Pressable>
  );
}

export function Card({ children, style }: { children: ReactNode; style?: ViewStyle | ViewStyle[] }) {
  const c = useColors();
  return (
    <View
      style={[
        styles.card,
        { backgroundColor: c.card },
        isAndroid && { borderWidth: 1, borderColor: c.outline },
        style,
      ]}
    >
      {children}
    </View>
  );
}

export function StatusDot({ color, size = 8 }: { color: string; size?: number }) {
  return <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: color }} />;
}

const styles = StyleSheet.create({
  section: { gap: 8, paddingHorizontal: space.gutter },
  // Header and footer text line up with the row content inside the card (16).
  header: { flexDirection: 'row', alignItems: 'baseline', gap: 6, paddingHorizontal: 16 },
  group: { borderRadius: radius.card, borderCurve: 'continuous', overflow: 'hidden' },
  separator: { height: StyleSheet.hairlineWidth },
  row: rowStyle,
  footer: { paddingHorizontal: 16 },
  card: { borderRadius: radius.card, borderCurve: 'continuous', padding: 16, gap: 4 },
});
