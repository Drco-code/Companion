import { Host } from '@expo/ui';
import { SegmentedButton, SingleChoiceSegmentedButtonRow, Text } from '@expo/ui/jetpack-compose';
import { fillMaxWidth, weight } from '@expo/ui/jetpack-compose/modifiers';

import type { SegmentedControlProps } from '@/components/segmented-control.types';

/**
 * Native Material 3 single-choice segmented button row. The row fills the width and
 * every segment gets an equal share, matching the iOS segmented control.
 */
export function SegmentedControl<T extends string>({ options, value, onChange }: SegmentedControlProps<T>) {
  return (
    // Material segmented buttons draw at 40dp but reserve a 48dp touch target, leaving an
    // invisible 4dp band above and below. Pull it back so spacing is measured from what
    // you see (the touch target stays 48dp).
    <Host matchContents={{ vertical: true }} style={{ alignSelf: 'stretch', marginVertical: -4 }}>
      <SingleChoiceSegmentedButtonRow modifiers={[fillMaxWidth()]}>
        {options.map((option) => (
          <SegmentedButton
            key={option.value}
            selected={option.value === value}
            onClick={() => onChange(option.value)}
            modifiers={[weight(1)]}
          >
            <SegmentedButton.Label>
              <Text maxLines={1} overflow="ellipsis">{option.label}</Text>
            </SegmentedButton.Label>
          </SegmentedButton>
        ))}
      </SingleChoiceSegmentedButtonRow>
    </Host>
  );
}
