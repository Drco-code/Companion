import { StyleSheet, Text, View } from 'react-native';

import { useColors } from '@/theme/colors';
import { type } from '@/theme/type';

/** Two-line course code badge: department over number (e.g. DCIT / 402). */
export function CourseBadge({ code }: { code: string }) {
  const c = useColors();
  const [dept, num] = code.split(/\s+/);
  return (
    <View style={[styles.badge, { backgroundColor: c.fill }]}>
      <Text style={[type.caption, styles.dept, { color: c.textSecondary }]}>{dept}</Text>
      <Text style={[type.label, styles.num, { color: c.text }]}>{num ?? ''}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: { width: 46, height: 46, borderRadius: 12, borderCurve: 'continuous', alignItems: 'center', justifyContent: 'center' },
  dept: { fontSize: 10, lineHeight: 12 },
  num: { fontVariant: ['tabular-nums'] },
});
