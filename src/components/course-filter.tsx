import { Host, Picker } from '@expo/ui';

import { ALL_COURSES, type CourseFilterProps } from '@/components/course-filter.types';

/** iOS / web: a compact native pull-down menu that sits beside the segmented control. */
export function CourseFilter({ codes, value, onChange }: CourseFilterProps) {
  return (
    <Host matchContents>
      <Picker selectedValue={value} onValueChange={(next) => onChange(String(next))}>
        <Picker.Item label="All courses" value={ALL_COURSES} />
        {codes.map((code) => (
          <Picker.Item key={code} label={code} value={code} />
        ))}
      </Picker>
    </Host>
  );
}
