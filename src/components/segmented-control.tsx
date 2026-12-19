import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { SegmentedControlProps } from '@/components/segmented-control.types';
import { useColors } from '@/theme/colors';
import { type } from '@/theme/type';

/** Web fallback; iOS and Android use native segmented controls (.ios / .android files). */
export function SegmentedControl<T extends string>({ options, value, onChange }: SegmentedControlProps<T>) {
  const c = useColors();
  return (
    <View style={[styles.track, { backgroundColor: c.fill }]} accessibilityRole="tablist">
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            onPress={() => onChange(option.value)}
            style={[styles.segment, selected && { backgroundColor: c.card }]}
          >
            <Text style={[type.label, { color: c.text }]}>{option.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  track: { flexDirection: 'row', borderRadius: 18, padding: 2, height: 36 },
  segment: { flex: 1, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
});
