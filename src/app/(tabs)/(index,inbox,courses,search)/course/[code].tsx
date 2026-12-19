import { Stack, useLocalSearchParams } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { AnnouncementRow } from '@/components/announcement-row';
import { Button, EmptyState } from '@/components/controls';
import { SegmentedProgress, StatStrip } from '@/components/data-viz';
import { DeadlineRow } from '@/components/deadline-row';
import { Icon } from '@/components/icon';
import { Card, INSET, Section } from '@/components/list';
import { SegmentedControl } from '@/components/segmented-control';
import { useNow } from '@/hooks/use-now';
import { courseProgress } from '@/lib/deadlines';
import { useSakai } from '@/providers/sakai-provider';
import { useColors } from '@/theme/colors';
import { space, type } from '@/theme/type';

type Tab = 'deadlines' | 'announcements';

export default function CourseScreen() {
  const { code } = useLocalSearchParams<{ code: string }>();
  const c = useColors();
  const now = useNow();
  const { courses, deadlines, announcements, readAnnouncementIds } = useSakai();
  const [tab, setTab] = useState<Tab>('deadlines');

  const course = courses.find((item) => item.code === code);
  const mine = deadlines
    .filter((d) => d.courseCode === code)
    .sort((a, b) => new Date(a.dueAt).getTime() - new Date(b.dueAt).getTime());
  const upcoming = mine.filter((d) => new Date(d.dueAt).getTime() >= now.getTime() || d.status === 'overdue');
  const past = mine.filter((d) => !upcoming.includes(d));
  const posts = announcements.filter((a) => a.courseCode === code);
  const unreadPosts = posts.filter((a) => !readAnnouncementIds.includes(a.id)).length;
  const p = courseProgress(code, deadlines, now);
  const pct = p.total ? Math.round((p.done / p.total) * 100) : 0;

  const openInSakai = course?.url ? () => void WebBrowser.openBrowserAsync(course.url) : undefined;

  return (
    <ScrollView contentInsetAdjustmentBehavior="automatic" style={{ backgroundColor: c.background }} contentContainerStyle={styles.content}>
      <Stack.Screen
        options={{
          title: code,
          headerRight: openInSakai
            ? () => (
                <Pressable onPress={openInSakai} accessibilityRole="button" accessibilityLabel="Open course in Sakai" hitSlop={8}>
                  <Icon ios="arrow.up.right.square" android="open_in_new" size={22} color={c.text} />
                </Pressable>
              )
            : undefined,
        }}
      />
      <View style={styles.header}>
        <Text style={[type.detailTitle, { color: c.text }]} accessibilityRole="header">
          {course?.title ?? code}
        </Text>
        <Text style={[type.meta, { color: c.textSecondary }]}>
          {[code, course?.term].filter(Boolean).join(' · ')}
        </Text>
      </View>

      <View style={styles.pad}>
        <Card style={styles.stats}>
          <StatStrip
            items={[
              { value: String(p.due), label: 'Due' },
              { value: String(p.overdue), label: 'Overdue', color: p.overdue ? c.red : undefined },
              { value: String(p.done), label: 'Submitted' },
            ]}
          />
          {p.total > 0 ? (
            <View style={styles.progress}>
              <View style={styles.progressHead}>
                <Text style={[type.meta, styles.flex, { color: c.text }]}>
                  {p.done} of {p.total} submitted
                </Text>
                <Text style={[type.metaStrong, { color: c.text, fontVariant: ['tabular-nums'] }]}>{pct}%</Text>
              </View>
              <SegmentedProgress done={p.done} overdue={p.overdue} total={p.total} height={6} />
            </View>
          ) : null}
        </Card>
      </View>

      <View style={styles.pad}>
        <SegmentedControl<Tab>
          value={tab}
          onChange={setTab}
          options={[
            { value: 'deadlines', label: 'Deadlines' },
            { value: 'announcements', label: unreadPosts ? `Announcements · ${unreadPosts} new` : 'Announcements' },
          ]}
        />
      </View>

      {tab === 'deadlines' ? (
        mine.length === 0 ? (
          <EmptyState icon={{ ios: 'checkmark.circle', android: 'task_alt' }} title="No deadlines" body="Nothing has been set for this course yet." />
        ) : (
          <>
            {upcoming.length ? (
              <Section title="Coming up" count={upcoming.length} inset={INSET.dot}>
                {upcoming.map((d) => <DeadlineRow key={d.id} deadline={d} now={now} hideCourse />)}
              </Section>
            ) : null}
            {past.length ? (
              <Section title="Past" count={past.length} inset={INSET.dot}>
                {past.map((d) => <DeadlineRow key={d.id} deadline={d} now={now} hideCourse />)}
              </Section>
            ) : null}
          </>
        )
      ) : posts.length === 0 ? (
        <EmptyState icon={{ ios: 'megaphone', android: 'campaign' }} title="No announcements" body="Your lecturer hasn’t posted anything yet." />
      ) : (
        <Section inset={INSET.dot}>
          {posts.map((item) => (
            <AnnouncementRow key={item.id} item={item} unread={!readAnnouncementIds.includes(item.id)} now={now} />
          ))}
        </Section>
      )}

      {openInSakai ? (
        <View style={styles.pad}>
          <Button label="Open course in Sakai" variant="secondary" icon={{ ios: 'arrow.up.right.square', android: 'open_in_new' }} onPress={openInSakai} />
        </View>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { paddingBottom: space.bottom, gap: space.section },
  // Same inset and spacing as the deadline detail header.
  header: { paddingHorizontal: 20, paddingTop: 8, gap: 4 },
  pad: { paddingHorizontal: space.gutter },
  stats: { paddingHorizontal: 0, gap: 14 },
  progress: { paddingHorizontal: 16, gap: 6 },
  progressHead: { flexDirection: 'row', alignItems: 'center' },
  flex: { flex: 1 },
});
