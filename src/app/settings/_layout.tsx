import { router, Stack } from 'expo-router';
import { Platform, Pressable } from 'react-native';

import { Icon } from '@/components/icon';
import { useColors } from '@/theme/colors';

export default function SettingsLayout() {
  const c = useColors();
  const isIOS = Platform.OS === 'ios';
  return (
    <Stack
      screenOptions={{
        headerTintColor: c.text,
        headerTitleStyle: { color: c.text },
        headerShadowVisible: false,
        headerStyle: { backgroundColor: c.background },
        headerBackButtonDisplayMode: 'minimal',
        contentStyle: { backgroundColor: c.background },
      }}
    >
      <Stack.Screen
        name="index"
        options={{
          title: 'Settings',
          headerLeft: isIOS
            ? () => (
                <Pressable onPress={() => router.back()} accessibilityRole="button" accessibilityLabel="Close" hitSlop={8}>
                  <Icon ios="xmark" android="close" size={20} color={c.text} />
                </Pressable>
              )
            : undefined,
        }}
      />
      <Stack.Screen name="notifications" options={{ title: 'Notifications' }} />
    </Stack>
  );
}
