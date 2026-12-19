import { Pressable, ScrollView, StyleSheet, Text } from 'react-native';

import { ALL_COURSES, type CourseFilterProps } from '@/components/course-filter.types';
import { Icon } from '@/components/icon';
import { useColors } from '@/theme/colors';
import { space, type } from '@/theme/type';

/**
 * Android: Material 3 filter chips in a scrolling row, on their own line under the
 * segmented control (a dropdown text field is too wide to share that row).
 */
export function CourseFilter({ codes, value, onChange }: CourseFilterProps) {
  const c = useColors();
  const options = [{ value: ALL_COURSES, label: 'All courses' }, ...codes.map((code) => ({ value: code, label: code }))];
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <Pressable
            key={option.value}
            onPress={() => onChange(option.value)}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            android_ripple={{ color: c.fill }}
            style={[
              styles.chip,
              selected ? { backgroundColor: c.fill, borderColor: c.fill, paddingLeft: 8 } : { borderColor: c.outline },
            ]}
          >
            {selected ? <Icon ios="checkmark" android="check" size={18} color={c.text} /> : null}
            <Text style={[type.label, { color: c.text }]}>{option.label}</Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  // M3 filter chips: 32dp tall, 8dp apart, 16dp sides (8dp on the side with the check icon).
  row: { gap: 8, paddingHorizontal: space.gutter },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    height: 32,
    paddingHorizontal: 16,
    borderRadius: 8,
    borderWidth: 1,
    overflow: 'hidden',
  },
});
