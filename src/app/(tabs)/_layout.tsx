import { NativeTabs } from 'expo-router/unstable-native-tabs';
import { Platform } from 'react-native';

import { unreadAnnouncements } from '@/lib/deadlines';
import { useSakai } from '@/providers/sakai-provider';
import { useColors } from '@/theme/colors';

/**
 * System tab bar: Liquid Glass on iOS (with a separate search tab), Material 3
 * navigation bar on Android (search is a fourth destination there).
 * Monochrome tint per the design; badges use the system red.
 */
export default function TabsLayout() {
  const c = useColors();
  const { announcements, readAnnouncementIds } = useSakai();
  const unread = unreadAnnouncements(announcements, readAnnouncementIds).length;

  return (
    <NativeTabs
      tintColor={c.text}
      iconColor={Platform.OS === 'android' ? c.textSecondary : undefined}
      indicatorColor={Platform.OS === 'android' ? c.cardRaised : undefined}
      backgroundColor={Platform.OS === 'android' ? c.background : undefined}
      labelStyle={{ selected: { color: c.text } }}
      minimizeBehavior="onScrollDown"
    >
      <NativeTabs.Trigger name="(index)">
        <NativeTabs.Trigger.Label>Deadlines</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="clock" md="schedule" />
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="(inbox)">
        {unread > 0 ? <NativeTabs.Trigger.Badge>{String(unread)}</NativeTabs.Trigger.Badge> : null}
        <NativeTabs.Trigger.Label>Inbox</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="tray" md="inbox" />
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="(courses)">
        <NativeTabs.Trigger.Label>Courses</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="books.vertical" md="school" />
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="(search)" role="search">
        <NativeTabs.Trigger.Label>Search</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="magnifyingglass" md="search" />
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
