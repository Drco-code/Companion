import { Host, Switch } from '@expo/ui';

/** Native switch (SwiftUI Toggle / Compose Switch) via @expo/ui. */
export function Toggle({
  value,
  onChange,
  label,
  disabled,
}: {
  value: boolean;
  onChange: (v: boolean) => void;
  label?: string;
  disabled?: boolean;
}) {
  return (
    <Host matchContents>
      <Switch value={value} onValueChange={onChange} disabled={disabled} testID={label} />
    </Host>
  );
}
