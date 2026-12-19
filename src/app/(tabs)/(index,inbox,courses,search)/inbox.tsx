import * as Haptics from 'expo-haptics';
import { Stack } from 'expo-router';
import { useMemo, useState } from 'react';
import { Platform, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';

import { AnnouncementMenu } from '@/components/announcement-menu';
import { AnnouncementRow } from '@/components/announcement-row';
import { EmptyState } from '@/components/controls';
import { CourseFilter } from '@/components/course-filter';
import { ALL_COURSES } from '@/components/course-filter.types';
import { Icon } from '@/components/icon';
import { INSET, Section } from '@/components/list';
import { SegmentedControl } from '@/components/segmented-control';
import type { Announcement } from '@/data/sakai';
import { useNow } from '@/hooks/use-now';
import { dayIndex } from '@/lib/time';
import { useSakai } from '@/providers/sakai-provider';
import { useColors } from '@/theme/colors';
import { space, type } from '@/theme/type';

type Filter = 'all' | 'unread' | 'hidden';
const isAndroid = Platform.OS === 'android';

function groupByDay(items: Announcement[], now: Date): [string, Announcement[]][] {
  const groups: Record<string, Announcement[]> = { Today: [], Yesterday: [], 'This week': [], Earlier: [] };
  for (const item of items) {
    const delta = item.postedAt ? dayIndex(now) - dayIndex(new Date(item.postedAt)) : 99;
    const key = delta <= 0 ? 'Today' : delta === 1 ? 'Yesterday' : delta < 7 ? 'This week' : 'Earlier';
    groups[key].push(item);
  }
  return Object.entries(groups).filter(([, list]) => list.length > 0);
}

export default function InboxScreen() {
  const c = useColors();
  const now = useNow(60_000);
  const {
    announcements,
    readAnnouncementIds,
    pinnedAnnouncementIds,
    hiddenAnnouncementIds,
    markAllAnnouncementsRead,
    refresh,
    syncing,
  } = useSakai();
  const [chosenFilter, setFilter] = useState<Filter>('all');
  const [course, setCourse] = useState<string>(ALL_COURSES);
  const [menuItem, setMenuItem] = useState<Announcement | null>(null);

  const read = useMemo(() => new Set(readAnnouncementIds), [readAnnouncementIds]);
  const pinnedSet = useMemo(() => new Set(pinnedAnnouncementIds), [pinnedAnnouncementIds]);
  const hiddenSet = useMemo(() => new Set(hiddenAnnouncementIds), [hiddenAnnouncementIds]);

  const shown = announcements.filter((a) => !hiddenSet.has(a.id));
  const hiddenItems = announcements.filter((a) => hiddenSet.has(a.id));
  const unreadCount = shown.filter((a) => !read.has(a.id)).length;
  // The Hidden filter only exists while something is hidden.
  const filter: Filter = chosenFilter === 'hidden' && hiddenItems.length === 0 ? 'all' : chosenFilter;
  const courseCodes = useMemo(() => [...new Set(announcements.map((a) => a.courseCode))].sort(), [announcements]);

  const visible = (filter === 'hidden' ? hiddenItems : shown)
    .filter((a) => (filter === 'unread' ? !read.has(a.id) : true))
    .filter((a) => (course === ALL_COURSES ? true : a.courseCode === course))
    .sort((a, b) => new Date(b.postedAt ?? 0).getTime() - new Date(a.postedAt ?? 0).getTime());
  const pinned = filter === 'hidden' ? [] : visible.filter((a) => pinnedSet.has(a.id));
  const rest = filter === 'hidden' ? visible : visible.filter((a) => !pinnedSet.has(a.id));

  const filterOptions: { value: Filter; label: string }[] = [
    { value: 'all', label: `All · ${shown.length}` },
    { value: 'unread', label: `Unread · ${unreadCount}` },
    ...(hiddenItems.length > 0 ? [{ value: 'hidden' as const, label: `Hidden · ${hiddenItems.length}` }] : []),
  ];

  const row = (item: Announcement) => (
    <AnnouncementRow key={item.id} item={item} unread={!read.has(item.id)} now={now} interactive onOpenMenu={setMenuItem} />
  );

  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      style={{ backgroundColor: c.background }}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={syncing} onRefresh={() => void refresh(true)} tintColor={c.textSecondary} />}
    >
      <Stack.Screen
        options={{
          headerRight: () =>
            unreadCount > 0 ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Mark all as read"
                hitSlop={8}
                onPress={() => {
                  if (Platform.OS === 'ios') void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                  void markAllAnnouncementsRead();
                }}
              >
                <Icon ios="envelope.open" android="mark_email_read" size={22} color={c.text} />
              </Pressable>
            ) : null,
        }}
      />
      <Text style={[type.meta, styles.subtitle, { color: c.textSecondary }]}>
        {unreadCount} unread · read status is kept on this phone
      </Text>

      <View style={styles.filterBlock}>
        <View style={styles.filters}>
          <View style={styles.flex}>
            <SegmentedControl<Filter> value={filter} onChange={setFilter} options={filterOptions} />
          </View>
          {courseCodes.length > 1 && !isAndroid ? (
            <CourseFilter codes={courseCodes} value={course} onChange={setCourse} />
          ) : null}
        </View>
        {courseCodes.length > 1 && isAndroid ? (
          <CourseFilter codes={courseCodes} value={course} onChange={setCourse} />
        ) : null}
      </View>

      {visible.length === 0 ? (
        <EmptyState
          icon={{ ios: 'checkmark.circle', android: 'mark_email_read' }}
          title={filter === 'unread' ? 'All caught up' : filter === 'hidden' ? 'Nothing hidden here' : 'No announcements yet'}
          body={
            filter === 'unread'
              ? 'You’ve read every announcement from your lecturers.'
              : filter === 'hidden'
              ? 'You haven’t hidden any posts from this course.'
              : 'Announcements from your lecturers will appear here after the next sync.'
          }
        />
      ) : (
        <>
          {pinned.length > 0 ? (
            <Section title="Pinned" count={pinned.length} inset={INSET.dot}>
              {pinned.map(row)}
            </Section>
          ) : null}
          {filter === 'hidden' ? (
            <Section
              title="Hidden"
              count={rest.length}
              inset={INSET.dot}
              footer="Hidden on this phone only — they’re still on Sakai. Swipe or long-press to show one in Inbox again."
            >
              {rest.map(row)}
            </Section>
          ) : (
            groupByDay(rest, now).map(([label, items]) => (
              <Section key={label} title={label} inset={INSET.dot}>
                {items.map(row)}
              </Section>
            ))
          )}
        </>
      )}
      <Text style={[type.meta, styles.note, { color: c.textSecondary }]}>
        {isAndroid
          ? 'Swipe right to mark read or unread. Long-press for Pin and Hide. Changes stay on this phone, not Sakai.'
          : 'Swipe right for read or unread, left for Pin and Hide, or touch and hold. Changes stay on this phone, not Sakai.'}
      </Text>
      <AnnouncementMenu item={menuItem} onClose={() => setMenuItem(null)} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { paddingBottom: space.bottom, gap: space.section },
  subtitle: { paddingHorizontal: space.gutter, marginTop: isAndroid ? 8 : -8, marginBottom: -12 },
  // Filters belong to the list below: 16 above them (from the subtitle), 12 between the
  // two filter rows, 20 down to the first day group — tighter than the 28 between groups.
  filterBlock: { gap: space.gap, marginBottom: -8 },
  filters: { flexDirection: 'row', alignItems: 'center', gap: space.gap, paddingHorizontal: space.gutter },
  flex: { flex: 1 },
  note: { paddingHorizontal: 20, textAlign: 'center' },
});
