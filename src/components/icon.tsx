import { SymbolView, type SymbolViewProps } from 'expo-symbols';

type Props = {
  /** SF Symbol name (iOS). */
  ios: string;
  /** Material Symbols name (Android / web). */
  android: string;
  size?: number;
  color: string;
};

/** One icon, two native sources: SF Symbols on iOS, Material Symbols on Android. */
export function Icon({ ios, android, size = 20, color }: Props) {
  const name = { ios, android, web: android } as unknown as SymbolViewProps['name'];
  return <SymbolView name={name} size={size} tintColor={color} weight="medium" />;
}
