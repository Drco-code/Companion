import { Stack } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { ActivityIndicator, Platform, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';

import { AccountButton, Banner, Button, EmptyState } from '@/components/controls';
import { DotMatrix, StatStrip } from '@/components/data-viz';
import { DeadlineRow } from '@/components/deadline-row';
import { Card, INSET, Section, StatusDot } from '@/components/list';
import type { Deadline } from '@/data/sakai';
import { useNow } from '@/hooks/use-now';
import { countAhead, groupDeadlines, nextDue, stateOf, unreadAnnouncements } from '@/lib/deadlines';
import { countdown, formatDue, syncedLabel, todayLine } from '@/lib/time';
import { useSakai } from '@/providers/sakai-provider';
import { useColors } from '@/theme/colors';
import { space, type } from '@/theme/type';

function NextDueCard({ deadline, now, courseUrl }: { deadline: Deadline; now: Date; courseUrl?: string }) {
  const c = useColors();
  const state = stateOf(deadline, now);
  const { value, unit } = countdown(deadline.dueAt, now);
  return (
    <Card style={styles.nextDue}>
      <View style={[styles.rowCenter, styles.cardLabel]}>
        <StatusDot color={state === 'soon' ? c.amber : c.textTertiary} size={7} />
        <Text style={[type.metaStrong, { color: c.textSecondary }]}>Next due</Text>
        <View style={styles.flex} />
        <Text style={[type.meta, { color: c.textSecondary }]}>{formatDue(deadline.dueAt, now)}</Text>
      </View>
      <Text style={[type.headline, { color: c.text }]} numberOfLines={2}>
        {deadline.title}
      </Text>
      <Text style={[type.meta, { color: c.textSecondary }]} numberOfLines={1}>
        {deadline.courseCode} · {deadline.courseTitle} · {deadline.kind}
      </Text>
      <View style={styles.countdownRow} accessible accessibilityLabel={`${value} ${unit}`}>
        <Text style={[type.countdown, { color: c.text }]}>{value}</Text>
        <Text style={[Platform.OS === 'android' ? type.cardTitle : type.label, { color: c.textSecondary, fontWeight: '400' }]}>
          {unit}
        </Text>
        <View style={styles.flex} />
        <Text style={[type.meta, { color: c.textSecondary }]}>Not submitted</Text>
      </View>
      {courseUrl ? (
        <Button
          label="Open in Sakai"
          size="small"
          icon={{ ios: 'arrow.up.right.square', android: 'open_in_new' }}
          onPress={() => void WebBrowser.openBrowserAsync(courseUrl)}
          style={styles.cardButton}
        />
      ) : null}
    </Card>
  );
}

function FirstSync() {
  const c = useColors();
  return (
    <View style={styles.firstSync}>
      <Card style={styles.syncCard}>
        <View style={styles.rowCenter}>
          <ActivityIndicator color={c.textSecondary} />
          <Text style={[type.body, { color: c.text }]}>Getting your courses from Sakai…</Text>
        </View>
      </Card>
      <Section title="Coming up" inset={INSET.dot}>
        {[200, 150, 230, 180].map((w) => (
          <View key={w} style={styles.redactedRow}>
            <View style={[styles.redact, { width: 8, height: 8, borderRadius: 4, backgroundColor: c.fill }]} />
            <View style={styles.redactText}>
              <View style={[styles.redact, { width: w, backgroundColor: c.fill }]} />
              <View style={[styles.redact, { width: 110, height: 10, backgroundColor: c.fill }]} />
            </View>
          </View>
        ))}
      </Section>
    </View>
  );
}

export default function DeadlinesScreen() {
  const c = useColors();
  const now = useNow();
  const { student, courses, deadlines, announcements, readAnnouncementIds, loading, syncing, error, errorKind, syncedAt, refresh } = useSakai();

  const groups = groupDeadlines(deadlines, now);
  const next = nextDue(deadlines, now);
  const unread = unreadAnnouncements(announcements, readAnnouncementIds).length;
  const courseUrl = next ? courses.find((course) => course.code === next.courseCode)?.url : undefined;
  const hasData = deadlines.length > 0 || courses.length > 0;
  const nothingAhead = groups.overdue.length + groups.next48.length + groups.later.length === 0;

  const header = <Stack.Screen options={{ headerRight: () => <AccountButton name={student?.name} /> }} />;

  if (!hasData && loading) {
    return (
      <ScrollView contentInsetAdjustmentBehavior="automatic" style={{ backgroundColor: c.background }}>
        {header}
        <FirstSync />
      </ScrollView>
    );
  }

  if (!hasData && error) {
    return (
      <ScrollView contentInsetAdjustmentBehavior="automatic" style={{ backgroundColor: c.background }}>
        {header}
        <EmptyState
          icon={{ ios: 'icloud.slash', android: 'cloud_off' }}
          title={errorKind === 'unreachable' ? 'Can’t reach Sakai' : 'Sakai isn’t responding'}
          body={error}
        >
          <Button label="Try again" onPress={() => void refresh(true)} loading={syncing} />
        </EmptyState>
      </ScrollView>
    );
  }

  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      style={{ backgroundColor: c.background }}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={syncing} onRefresh={() => void refresh(true)} tintColor={c.textSecondary} />}
    >
      {header}
      <Text style={[type.meta, styles.subtitle, { color: c.textSecondary }]}>
        {todayLine(now)} · {syncedLabel(syncedAt, now)}
      </Text>

      {error ? (
        <View style={styles.pad}>
          <Banner
            icon={{ ios: 'wifi.slash', android: 'cloud_off' }}
            title={errorKind === 'unreachable' ? 'Can’t reach Sakai right now' : 'Couldn’t refresh'}
            body={`${errorKind === 'unreachable' ? 'Sakai sometimes only works on campus Wi-Fi. ' : ''}Showing what Sakai had ${syncedLabel(syncedAt, now).replace('synced ', 'at ')}. Time left is still counted on this phone.`}
            action={{ label: 'Try again', onPress: () => void refresh(true) }}
          />
        </View>
      ) : null}

      {nothingAhead ? (
        <EmptyState
          icon={{ ios: 'checkmark.circle', android: 'task_alt' }}
          iconColor={c.green}
          title="Nothing due right now"
          body="We’ll check Sakai again whenever you open the app. Lecturers sometimes post late, so pull down to refresh any time."
        />
      ) : (
        <>
          <View style={styles.cards}>
            {next ? <NextDueCard deadline={next} now={now} courseUrl={courseUrl} /> : null}
            <Card style={styles.stripCard}>
              <StatStrip
                items={[
                  { value: String(groups.overdue.length), label: 'Overdue', color: c.red },
                  { value: String(groups.next48.length), label: 'Due ≤ 48 h', color: c.amber },
                  { value: String(unread), label: 'New posts', color: c.text },
                ]}
              />
            </Card>
            <Card style={styles.matrixCard}>
              <View style={styles.rowCenter}>
                <Text style={[type.headline, { color: c.text }]}>Next 3 weeks</Text>
                <View style={styles.flex} />
                <Text style={[type.meta, { color: c.textSecondary }]}>{countAhead(deadlines, 21, now)} due</Text>
              </View>
              <DotMatrix deadlines={deadlines} now={now} />
            </Card>
          </View>

          {groups.overdue.length > 0 ? (
            <Section title="Overdue" count={groups.overdue.length} inset={INSET.dot} footer="Sakai may still accept late work — open it to check.">
              {groups.overdue.map((d) => <DeadlineRow key={d.id} deadline={d} now={now} />)}
            </Section>
          ) : null}
          {groups.next48.length > 0 ? (
            <Section title="Next 48 hours" count={groups.next48.length} inset={INSET.dot}>
              {groups.next48.map((d) => <DeadlineRow key={d.id} deadline={d} now={now} />)}
            </Section>
          ) : null}
          {groups.later.length > 0 ? (
            <Section title="Later" count={groups.later.length} inset={INSET.dot}>
              {groups.later.map((d) => <DeadlineRow key={d.id} deadline={d} now={now} />)}
            </Section>
          ) : null}
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { paddingBottom: space.bottom, gap: space.section },
  subtitle: { paddingHorizontal: space.gutter, marginTop: Platform.OS === 'android' ? 8 : -8, marginBottom: -12 },
  pad: { paddingHorizontal: space.gutter },
  cards: { paddingHorizontal: space.gutter, gap: space.gap },
  // Same 16 padding as every other card; the label gets extra room above the title.
  nextDue: { padding: 16, gap: 2 },
  cardLabel: { marginBottom: 6 },
  rowCenter: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  flex: { flex: 1 },
  countdownRow: { flexDirection: 'row', alignItems: 'baseline', gap: 6, paddingTop: 12, paddingBottom: 12 },
  cardButton: { alignSelf: 'stretch' },
  stripCard: { paddingHorizontal: 0, paddingVertical: 16 },
  matrixCard: { gap: 12 },
  firstSync: { gap: space.section, paddingTop: 8 },
  syncCard: { marginHorizontal: space.gutter },
  redactedRow: { flexDirection: 'row', gap: 12, padding: 16, alignItems: 'flex-start' },
  redactText: { flex: 1, gap: 8 },
  redact: { height: 14, borderRadius: 4 },
});
