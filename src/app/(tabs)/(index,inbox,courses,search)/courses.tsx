import { router, Stack } from 'expo-router';
import { Platform, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';

import { AccountButton, EmptyState } from '@/components/controls';
import { CourseBadge } from '@/components/course-badge';
import { SegmentedProgress } from '@/components/data-viz';
import { Icon } from '@/components/icon';
import { INSET, Row, Section } from '@/components/list';
import { useNow } from '@/hooks/use-now';
import { courseProgress, unreadAnnouncements } from '@/lib/deadlines';
import { useSakai } from '@/providers/sakai-provider';
import { useColors } from '@/theme/colors';
import { space, type } from '@/theme/type';

export default function CoursesScreen() {
  const c = useColors();
  const now = useNow(60_000);
  const { student, courses, deadlines, announcements, readAnnouncementIds, refresh, syncing } = useSakai();
  const current = courses.filter((course) => course.current);
  const list = current.length > 0 ? current : courses;
  const unread = unreadAnnouncements(announcements, readAnnouncementIds);
  const term = list.find((course) => course.term)?.term;

  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      style={{ backgroundColor: c.background }}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={syncing} onRefresh={() => void refresh(true)} tintColor={c.textSecondary} />}
    >
      <Stack.Screen options={{ headerRight: () => <AccountButton name={student?.name} /> }} />
      <Text style={[type.meta, styles.subtitle, { color: c.textSecondary }]}>
        {[term, `${list.length} ${list.length === 1 ? 'course' : 'courses'}`].filter(Boolean).join(' · ')}
      </Text>

      {list.length === 0 ? (
        <EmptyState
          icon={{ ios: 'books.vertical', android: 'school' }}
          title="No courses yet"
          body="Your Sakai sites for this semester will appear here after the next sync."
        />
      ) : (
        <Section inset={INSET.badge} footer="Courses come from your Sakai sites for this semester.">
          {list.map((course) => {
            const p = courseProgress(course.code, deadlines, now);
            const hasNew = unread.some((a) => a.courseCode === course.code);
            return (
              <Row
                key={course.site_id}
                onPress={() => router.push({ pathname: '/course/[code]', params: { code: course.code } })}
                accessibilityLabel={`${course.code} ${course.title}. ${p.due} due, ${p.overdue} overdue, ${p.done} of ${p.total} done${hasNew ? ', new announcement' : ''}`}
              >
                <View style={styles.row}>
                  <CourseBadge code={course.code} />
                  <View style={styles.text}>
                    <Text style={[type.body, { color: c.text }]} numberOfLines={2}>
                      {course.title}
                    </Text>
                    {p.total > 0 ? (
                      <View style={styles.progress}>
                        <View style={styles.bar}>
                          <SegmentedProgress done={p.done} overdue={p.overdue} total={p.total} />
                        </View>
                        <Text style={[type.caption, { color: c.textSecondary }]}>
                          {p.done} of {p.total} done
                        </Text>
                      </View>
                    ) : (
                      <Text style={[type.meta, { color: c.textSecondary }]}>No deadlines yet</Text>
                    )}
                  </View>
                  <View style={styles.trailing}>
                    {p.overdue > 0 ? (
                      <View style={styles.status}>
                        <Icon ios="exclamationmark.circle" android="error" size={14} color={c.red} />
                        <Text style={[type.timeLeft, { color: c.red }]}>{p.overdue} overdue</Text>
                      </View>
                    ) : p.due > 0 ? (
                      <Text style={[type.timeLeft, { color: c.textSecondary }]}>{p.due} due</Text>
                    ) : null}
                    {hasNew ? (
                      <View style={[styles.newPill, { backgroundColor: c.primary }]}>
                        <Text style={[type.caption, { color: c.onPrimary, fontWeight: '600' }]}>New</Text>
                      </View>
                    ) : null}
                  </View>
                </View>
              </Row>
            );
          })}
        </Section>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { paddingBottom: space.bottom, gap: space.section },
  subtitle: { paddingHorizontal: space.gutter, marginTop: Platform.OS === 'android' ? 8 : -8, marginBottom: -12 },
  row: { flexDirection: 'row', gap: 12, alignItems: 'center' },
  text: { flex: 1, gap: 6 },
  progress: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  bar: { width: 110 },
  trailing: { alignItems: 'flex-end', gap: 6 },
  status: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  newPill: { borderRadius: 9, paddingHorizontal: 7, paddingVertical: 1 },
});
