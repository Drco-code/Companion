import { Stack } from 'expo-router';
import { Platform } from 'react-native';

import { useColors } from '@/theme/colors';

const TITLES: Record<string, string> = {
  index: 'Deadlines',
  inbox: 'Inbox',
  courses: 'Courses',
  search: 'Search',
};

/** One native stack per tab; detail screens are shared so every tab can push them. */
export default function TabStack({ segment }: { segment: string }) {
  const c = useColors();
  const screen = segment.match(/\((.*)\)/)?.[1] ?? 'index';
  const isIOS = Platform.OS === 'ios';

  return (
    <Stack
      screenOptions={{
        headerLargeTitleEnabled: isIOS,
        headerTransparent: isIOS,
        headerShadowVisible: false,
        headerLargeTitleShadowVisible: false,
        headerLargeStyle: { backgroundColor: 'transparent' },
        headerStyle: isIOS ? undefined : { backgroundColor: c.background },
        headerTitleStyle: { color: c.text },
        headerTintColor: c.text,
        headerBackButtonDisplayMode: 'minimal',
        contentStyle: { backgroundColor: c.background },
      }}
    >
      <Stack.Screen name={screen} options={{ title: TITLES[screen] }} />
      <Stack.Screen name="deadline/[id]" options={{ title: '', headerLargeTitleEnabled: false }} />
      <Stack.Screen name="announcement/[id]" options={{ title: '', headerLargeTitleEnabled: false }} />
      <Stack.Screen name="course/[code]" options={{ title: '', headerLargeTitleEnabled: false }} />
    </Stack>
  );
}
