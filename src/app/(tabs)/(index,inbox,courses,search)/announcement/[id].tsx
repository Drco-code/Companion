import { Stack, useLocalSearchParams } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { useEffect } from 'react';
import { Pressable, ScrollView, Share, StyleSheet, Text, View } from 'react-native';

import { EmptyState } from '@/components/controls';
import { Icon } from '@/components/icon';
import { RichText } from '@/components/rich-text';
import { htmlToText } from '@/lib/html';
import { formatDue } from '@/lib/time';
import { useSakai } from '@/providers/sakai-provider';
import { useColors } from '@/theme/colors';
import { space, type } from '@/theme/type';

export default function AnnouncementScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const c = useColors();
  const { announcements, courses, readAnnouncementIds, markAnnouncementRead } = useSakai();
  const item = announcements.find((a) => a.id === id);
  const course = item ? courses.find((co) => co.code === item.courseCode) : undefined;

  useEffect(() => {
    if (item && !readAnnouncementIds.includes(item.id)) void markAnnouncementRead(item.id);
  }, [item, readAnnouncementIds, markAnnouncementRead]);

  if (!item) {
    return (
      <View style={[styles.flex, { backgroundColor: c.background }]}>
        <EmptyState icon={{ ios: 'tray', android: 'inbox' }} title="Announcement not found" body="It may have been removed in Sakai since the last sync." />
      </View>
    );
  }

  const body = htmlToText(item.body);
  const when = item.postedAt ? formatDue(item.postedAt) : item.time;

  return (
    <ScrollView contentInsetAdjustmentBehavior="automatic" style={{ backgroundColor: c.background }} contentContainerStyle={styles.content}>
      <Stack.Screen
        options={{
          headerRight: () => (
            <View style={styles.headerActions}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Share"
                hitSlop={8}
                onPress={() => void Share.share({ message: `${item.courseCode} · ${item.title}\n\n${body}` })}
              >
                <Icon ios="square.and.arrow.up" android="share" size={22} color={c.text} />
              </Pressable>
              {course?.url ? (
                <Pressable accessibilityRole="button" accessibilityLabel="Open in Sakai" hitSlop={8} onPress={() => void WebBrowser.openBrowserAsync(course.url)}>
                  <Icon ios="arrow.up.right.square" android="open_in_new" size={22} color={c.text} />
                </Pressable>
              ) : null}
            </View>
          ),
        }}
      />
      <View style={[styles.capsule, { backgroundColor: c.fill }]}>
        <Text style={[type.metaStrong, { color: c.text }]} numberOfLines={1}>
          {course ? `${item.courseCode} · ${course.title}` : item.courseCode}
        </Text>
      </View>
      <Text style={[type.detailTitle, { color: c.text }]} selectable accessibilityRole="header">
        {item.title}
      </Text>
      <Text style={[type.meta, { color: c.textSecondary }]}>{when}</Text>
      <View style={[styles.rule, { backgroundColor: c.separator }]} />
      <RichText html={item.body} style={[type.longform, { color: c.text }]} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: space.bottom, gap: 10 },
  headerActions: { flexDirection: 'row', gap: 18 },
  capsule: { alignSelf: 'flex-start', borderRadius: 12, paddingHorizontal: 10, paddingVertical: 3, maxWidth: '100%' },
  rule: { height: StyleSheet.hairlineWidth, marginVertical: 6 },
});
