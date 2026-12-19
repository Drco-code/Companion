import * as Notifications from 'expo-notifications';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider, router } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import { Platform, useColorScheme } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { SakaiProvider, useSakai } from '@/providers/sakai-provider';
import { SettingsProvider, useSettings } from '@/providers/settings-provider';
import { remindersSupported } from '@/services/reminders';
import { useColors } from '@/theme/colors';

void SplashScreen.preventAutoHideAsync();

function useNotificationDeepLinks(enabled: boolean) {
  useEffect(() => {
    if (!enabled || !remindersSupported) return;
    const open = (response: Notifications.NotificationResponse | null) => {
      const id = response?.notification.request.content.data?.deadlineId;
      if (typeof id === 'string') router.push({ pathname: '/deadline/[id]', params: { id } });
    };
    void Notifications.getLastNotificationResponseAsync().then(open).catch(() => {});
    const sub = Notifications.addNotificationResponseReceivedListener(open);
    return () => sub.remove();
  }, [enabled]);
}

function RootStack() {
  const scheme = useColorScheme();
  const c = useColors();
  const { ready, connected } = useSakai();
  const { loaded, prefs } = useSettings();
  const appReady = ready && loaded;
  const signedIn = connected;
  const inApp = signedIn && prefs.onboarded;

  useEffect(() => {
    if (appReady) void SplashScreen.hideAsync();
  }, [appReady]);

  useNotificationDeepLinks(appReady && inApp);

  if (!appReady) return null;

  const base = scheme === 'dark' ? DarkTheme : DefaultTheme;
  const theme = { ...base, colors: { ...base.colors, background: c.background, card: c.background, text: c.text, primary: c.text } };

  return (
    <ThemeProvider value={theme}>
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.background } }}>
        <Stack.Protected guard={!signedIn}>
          <Stack.Screen name="welcome" />
          <Stack.Screen name="sign-in" options={{ headerShown: true, title: '', headerTransparent: true, headerBackButtonDisplayMode: 'minimal' }} />
        </Stack.Protected>
        <Stack.Protected guard={signedIn && !prefs.onboarded}>
          <Stack.Screen name="allow-reminders" />
        </Stack.Protected>
        <Stack.Protected guard={inApp}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen
            name="settings"
            options={{ presentation: Platform.OS === 'ios' ? 'modal' : 'card' }}
          />
        </Stack.Protected>
      </Stack>
    </ThemeProvider>
  );
}

export default function RootLayout() {
  return (
    // Needed for native swipe gestures (Inbox swipe actions).
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SakaiProvider>
        <SettingsProvider>
          <RootStack />
        </SettingsProvider>
      </SakaiProvider>
    </GestureHandlerRootView>
  );
}
