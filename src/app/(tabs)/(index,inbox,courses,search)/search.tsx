import { router, Stack } from 'expo-router';
import { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { AnnouncementRow } from '@/components/announcement-row';
import { EmptyState } from '@/components/controls';
import { CourseBadge } from '@/components/course-badge';
import { DeadlineRow } from '@/components/deadline-row';
import { INSET, Row, Section } from '@/components/list';
import { SegmentedControl } from '@/components/segmented-control';
import { useNow } from '@/hooks/use-now';
import { htmlToText } from '@/lib/html';
import { useSakai } from '@/providers/sakai-provider';
import { useColors } from '@/theme/colors';
import { space, type } from '@/theme/type';

type Scope = 'all' | 'deadlines' | 'announcements' | 'courses';

const matches = (q: string, ...fields: (string | null | undefined)[]) =>
  fields.some((f) => f?.toLowerCase().includes(q));

/** Searches the on-device cache, so it is instant and works offline. */
export default function SearchScreen() {
  const c = useColors();
  const now = useNow(60_000);
  const { deadlines, announcements, courses, readAnnouncementIds } = useSakai();
  const [query, setQuery] = useState('');
  const [scope, setScope] = useState<Scope>('all');
  const q = query.trim().toLowerCase();

  const results = useMemo(() => {
    if (!q) return { deadlines: [], announcements: [], courses: [] };
    return {
      deadlines: deadlines.filter((d) => matches(q, d.title, d.courseCode, d.courseTitle, d.kind)),
      announcements: announcements.filter((a) => matches(q, a.title, a.courseCode, htmlToText(a.body))),
      courses: courses.filter((co) => matches(q, co.title, co.code)),
    };
  }, [q, deadlines, announcements, courses]);

  const show = (s: Exclude<Scope, 'all'>) => scope === 'all' || scope === s;
  const total =
    (show('deadlines') ? results.deadlines.length : 0) +
    (show('announcements') ? results.announcements.length : 0) +
    (show('courses') ? results.courses.length : 0);

  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      style={{ backgroundColor: c.background }}
      contentContainerStyle={styles.content}
    >
      <Stack.SearchBar placeholder="Deadlines, announcements, courses" onChangeText={(e) => setQuery(e.nativeEvent.text)} autoCapitalize="none" />

      <View style={styles.pad}>
        <SegmentedControl<Scope>
          value={scope}
          onChange={setScope}
          options={[
            { value: 'all', label: 'All' },
            { value: 'deadlines', label: 'Deadlines' },
            { value: 'announcements', label: 'Posts' },
            { value: 'courses', label: 'Courses' },
          ]}
        />
      </View>

      {!q ? (
        <EmptyState
          icon={{ ios: 'magnifyingglass', android: 'search' }}
          title="Search everything"
          body="Find a deadline, an old announcement or a course. Searches what’s saved on this phone, so it works offline."
        />
      ) : total === 0 ? (
        <EmptyState icon={{ ios: 'magnifyingglass', android: 'search_off' }} title={`No results for “${query.trim()}”`} body="Try a course code like DCIT 402, or a word from the title." />
      ) : (
        <>
          {show('deadlines') && results.deadlines.length > 0 ? (
            <Section title="Deadlines" count={results.deadlines.length} inset={INSET.dot}>
              {results.deadlines.map((d) => <DeadlineRow key={d.id} deadline={d} now={now} />)}
            </Section>
          ) : null}
          {show('announcements') && results.announcements.length > 0 ? (
            <Section title="Announcements" count={results.announcements.length} inset={INSET.dot}>
              {results.announcements.map((a) => (
                <AnnouncementRow key={a.id} item={a} unread={!readAnnouncementIds.includes(a.id)} now={now} />
              ))}
            </Section>
          ) : null}
          {show('courses') && results.courses.length > 0 ? (
            <Section title="Courses" count={results.courses.length} inset={INSET.badge}>
              {results.courses.map((co) => (
                <Row key={co.site_id} onPress={() => router.push({ pathname: '/course/[code]', params: { code: co.code } })}>
                  <View style={styles.course}>
                    <CourseBadge code={co.code} />
                    <Text style={[type.body, styles.flex, { color: c.text }]} numberOfLines={2}>
                      {co.title}
                    </Text>
                  </View>
                </Row>
              ))}
            </Section>
          ) : null}
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  // 12 below the search bar so the scope control isn't pressed against it.
  content: { paddingBottom: space.bottom, gap: space.section, paddingTop: 12 },
  pad: { paddingHorizontal: space.gutter },
  course: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  flex: { flex: 1 },
});
