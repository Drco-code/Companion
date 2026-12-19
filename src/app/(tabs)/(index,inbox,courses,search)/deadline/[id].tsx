import { createEventInCalendarAsync } from 'expo-calendar/legacy';
import { Stack, useLocalSearchParams } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { Alert, Platform, Pressable, ScrollView, Share, StyleSheet, Text, View } from 'react-native';

import { Button, EmptyState } from '@/components/controls';
import { stateColor } from '@/components/deadline-row';
import { Icon } from '@/components/icon';
import { Card, INSET, Row, Section } from '@/components/list';
import { RichText } from '@/components/rich-text';
import { Toggle } from '@/components/toggle';
import { useNow } from '@/hooks/use-now';
import { stateOf } from '@/lib/deadlines';
import { htmlToText } from '@/lib/html';
import { openLink } from '@/lib/open-link';
import { formatDue, fullDuration, MS } from '@/lib/time';
import { useSakai } from '@/providers/sakai-provider';
import { useSettings } from '@/providers/settings-provider';
import { useColors } from '@/theme/colors';
import { space, type } from '@/theme/type';

function Fact({ icon, label, value, valueColor }: { icon: { ios: string; android: string }; label: string; value: string; valueColor?: string }) {
  const c = useColors();
  return (
    <Row>
      <View style={styles.fact}>
        <Icon ios={icon.ios} android={icon.android} size={20} color={c.textSecondary} />
        {Platform.OS === 'android' ? (
          <View style={styles.flex}>
            <Text style={[type.metaStrong, { color: c.textSecondary }]}>{label}</Text>
            <Text style={[type.body, { color: valueColor ?? c.text }]}>{value}</Text>
          </View>
        ) : (
          <>
            <Text style={[type.body, styles.flex, { color: c.text }]}>{label}</Text>
            <Text style={[type.body, { color: valueColor ?? c.textSecondary, fontVariant: ['tabular-nums'] }]}>{value}</Text>
          </>
        )}
      </View>
    </Row>
  );
}

function extensionOf(name: string): string {
  const match = /\.([a-z0-9]{1,5})$/i.exec(name);
  return match ? match[1].toLowerCase() : '';
}

function fileKind(mime: string | null, name: string): string {
  const ext = extensionOf(name);
  if (mime === 'application/pdf' || ext === 'pdf') return 'PDF';
  if (mime?.startsWith('image/')) return 'Image';
  if (['doc', 'docx'].includes(ext)) return 'Word document';
  if (['ppt', 'pptx'].includes(ext)) return 'Slides';
  if (['xls', 'xlsx', 'csv'].includes(ext)) return 'Spreadsheet';
  if (['zip', 'rar', '7z'].includes(ext)) return 'Archive';
  return ext ? ext.toUpperCase() : 'File';
}

function fileIcon(mime: string | null, name: string): { ios: string; android: string } {
  const kind = fileKind(mime, name);
  if (kind === 'PDF') return { ios: 'doc.richtext', android: 'picture_as_pdf' };
  if (kind === 'Image') return { ios: 'photo', android: 'image' };
  if (kind === 'Slides') return { ios: 'rectangle.on.rectangle', android: 'slideshow' };
  if (kind === 'Spreadsheet') return { ios: 'tablecells', android: 'table_chart' };
  if (kind === 'Archive') return { ios: 'doc.zipper', android: 'folder_zip' };
  return { ios: 'doc.text', android: 'description' };
}

function formatBytes(size: number | null): string {
  if (!size || size <= 0) return '';
  if (size < 1024) return `${size} B`;
  if (size < 1024 * 1024) return `${Math.round(size / 1024)} KB`;
  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
}

type Step ={ state: 'done' | 'now' | 'todo'; title: string; detail: string };

function Timeline({ steps }: { steps: Step[] }) {
  const c = useColors();
  const current = steps.findIndex((s) => s.state === 'now') + 1;
  return (
    <Card style={styles.timeline}>
      {steps.map((step, i) => (
        <View key={step.title} style={styles.step}>
          <View style={styles.rail}>
            {step.state === 'done' ? (
              <Icon ios="checkmark.circle.fill" android="check_circle" size={22} color={c.text} />
            ) : step.state === 'now' ? (
              <View style={[styles.stepNow, { backgroundColor: c.primary }]}>
                <Text style={[type.caption, { color: c.onPrimary, fontWeight: '700' }]}>{current}</Text>
              </View>
            ) : (
              <Icon ios="circle.dashed" android="radio_button_unchecked" size={22} color={c.textTertiary} />
            )}
            {i < steps.length - 1 ? (
              <View style={[styles.connector, { backgroundColor: step.state === 'done' ? c.text : c.separator }]} />
            ) : null}
          </View>
          <View style={[styles.stepText, i === steps.length - 1 && styles.stepTextLast]}>
            <Text style={[step.state === 'now' ? type.headline : type.body, { color: step.state === 'todo' ? c.textSecondary : c.text }]}>
              {step.title}
            </Text>
            <Text style={[type.meta, { color: c.textSecondary }]}>{step.detail}</Text>
          </View>
        </View>
      ))}
    </Card>
  );
}

export default function DeadlineScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const c = useColors();
  const now = useNow();
  const { deadlines } = useSakai();
  const { prefs, permission, toggleMuted } = useSettings();
  const deadline = deadlines.find((d) => d.id === id);

  if (!deadline) {
    return (
      <View style={[styles.flex, { backgroundColor: c.background }]}>
        <EmptyState
          icon={{ ios: 'questionmark.circle', android: 'help' }}
          title="Deadline not found"
          body="It may have been removed in Sakai since the last sync."
        />
      </View>
    );
  }

  const state = stateOf(deadline, now);
  const submitted = deadline.status === 'submitted';
  const url = deadline.url;
  const graded = deadline.grade !== null;
  const muted = prefs.mutedIds.includes(deadline.id);
  const remindersOn = permission === 'granted' && !muted && (prefs.remind24h || prefs.remind1h);
  const dueText = formatDue(deadline.dueAt, now);
  const timeLeftText = submitted ? '—' : fullDuration(deadline.dueAt, now);
  const instructions = deadline.instructions ? htmlToText(deadline.instructions) : '';
  const files = deadline.attachments ?? [];
  const submittedText = deadline.submittedAt
    ? `${formatDue(deadline.submittedAt, now)}${deadline.late ? ' · late' : ''}`
    : 'Submitted in Sakai';
  const gradeText = graded ? `${deadline.grade}${deadline.maxPoints ? ` / ${Number(deadline.maxPoints)}` : ''}` : null;

  const steps: Step[] = [
    {
      state: remindersOn ? 'done' : 'todo',
      title: 'Reminders',
      detail: remindersOn
        ? [prefs.remind24h && '24 h', prefs.remind1h && '1 h'].filter(Boolean).join(' and ') + ' before'
        : muted ? 'Off for this deadline' : 'Turn on notifications in Settings',
    },
    {
      state: submitted ? 'done' : 'now',
      title: state === 'overdue' ? 'Was due' : 'Due',
      detail: submitted ? dueText : `${dueText} · ${timeLeftText}${state === 'overdue' ? '' : ' left'}`,
    },
    {
      state: submitted ? 'done' : 'todo',
      title: 'Submitted',
      detail: submitted ? submittedText : 'Not yet — submit in Sakai',
    },
    {
      state: graded ? 'done' : 'todo',
      title: 'Graded',
      detail: gradeText ? `${gradeText} points` : submitted ? 'Waiting for your lecturer' : 'After you submit',
    },
  ];

  const addToCalendar = async () => {
    try {
      const due = new Date(deadline.dueAt);
      await createEventInCalendarAsync({
        title: `${deadline.courseCode}: ${deadline.title}`,
        startDate: new Date(due.getTime() - MS.HOUR),
        endDate: due,
        notes: url ? `Open in Sakai: ${url}` : undefined,
        url,
      });
    } catch {
      Alert.alert('Couldn’t open your calendar', 'Check that a calendar app is installed and try again.');
    }
  };

  return (
    <ScrollView contentInsetAdjustmentBehavior="automatic" style={{ backgroundColor: c.background }} contentContainerStyle={styles.content}>
      <Stack.Screen
        options={{
          headerRight: () => (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Share"
              hitSlop={8}
              onPress={() => void Share.share({ message: `${deadline.courseCode} · ${deadline.title} — due ${dueText}${url ? `\n${url}` : ''}` })}
            >
              <Icon ios="square.and.arrow.up" android="share" size={22} color={c.text} />
            </Pressable>
          ),
        }}
      />
      <View style={styles.header}>
        <View style={[styles.capsule, { backgroundColor: c.fill }]}>
          <Icon ios={deadline.kind === 'Assignment' ? 'doc.text' : 'list.bullet.clipboard'} android={deadline.kind === 'Assignment' ? 'assignment' : 'quiz'} size={13} color={c.text} />
          <Text style={[type.metaStrong, { color: c.text }]}>{deadline.kind}</Text>
        </View>
        <Text style={[type.detailTitle, { color: c.text }]} selectable>
          {deadline.title}
        </Text>
        <Text style={[type.meta, { color: c.textSecondary }]}>
          {deadline.courseCode} · {deadline.courseTitle}
        </Text>
      </View>

      <Section inset={INSET.icon}>
        <Fact icon={{ ios: 'calendar', android: 'event' }} label="Due" value={dueText} />
        <Fact
          icon={{ ios: 'clock', android: 'schedule' }}
          label={state === 'overdue' ? 'Late by' : 'Time left'}
          value={timeLeftText}
          valueColor={state === 'overdue' || state === 'soon' ? stateColor(state, c) : undefined}
        />
        <Fact
          icon={submitted ? { ios: 'checkmark.circle', android: 'check_circle' } : { ios: 'circle.dashed', android: 'radio_button_unchecked' }}
          label="Status"
          value={submitted ? 'Submitted' : 'Not submitted'}
          valueColor={submitted ? c.green : undefined}
        />
        {gradeText ? <Fact icon={{ ios: 'star', android: 'grade' }} label="Grade" value={gradeText} /> : deadline.maxPoints ? <Fact icon={{ ios: 'star', android: 'grade' }} label="Points" value={String(Number(deadline.maxPoints))} /> : null}
      </Section>

      <View style={styles.actions}>
        {url ? (
          <Button label="Open in Sakai" size="small" style={styles.flex} onPress={() => void WebBrowser.openBrowserAsync(url)} />
        ) : null}
        {Platform.OS !== 'web' ? (
          <Button label="Add to calendar" size="small" variant="secondary" style={styles.flex} onPress={() => void addToCalendar()} />
        ) : null}
      </View>

      <Section title="Progress" count={`Step ${Math.min(steps.filter((s) => s.state === 'done').length + 1, steps.length)} of ${steps.length}`}>
        <Timeline steps={steps} />
      </Section>

      <Section title="Instructions">
        <Card>
          {instructions ? (
            <RichText html={deadline.instructions ?? ''} style={[type.longform, { color: c.text }]} />
          ) : (
            <Text style={[type.meta, { color: c.textSecondary }]}>No instructions were posted for this item.</Text>
          )}
        </Card>
      </Section>

      {files.length > 0 ? (
        <Section title="Files" count={files.length} inset={INSET.icon} footer="Files open from Sakai, so you need a connection.">
          {files.map((file) => {
            const icon = fileIcon(file.type, file.name);
            const meta = [fileKind(file.type, file.name), formatBytes(file.size)].filter(Boolean).join(' · ');
            return (
              <Row key={file.url} onPress={() => void openLink(file.url)} accessibilityLabel={`${file.name}, ${meta}. Opens in Sakai`}>
                <View style={styles.fact}>
                  <Icon ios={icon.ios} android={icon.android} size={20} color={c.textSecondary} />
                  <View style={styles.flex}>
                    <Text style={[type.body, { color: c.text }]} numberOfLines={2}>
                      {file.name}
                    </Text>
                    {meta ? <Text style={[type.meta, { color: c.textSecondary }]}>{meta}</Text> : null}
                  </View>
                  <Icon ios="arrow.down.circle" android="download" size={20} color={c.textTertiary} />
                </View>
              </Row>
            );
          })}
        </Section>
      ) : null}

      <Section title="Reminders"footer="Scheduled on this phone after each sync, so they work without data.">
        <Row>
          <View style={styles.fact}>
            <Icon ios="bell" android="notifications" size={20} color={c.textSecondary} />
            <Text style={[type.body, styles.flex, { color: c.text }]}>Remind me</Text>
            <Toggle value={!muted} onChange={() => void toggleMuted(deadline.id)} label="Remind me" />
          </View>
        </Row>
      </Section>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { paddingBottom: space.bottom, gap: space.section },
  flex: { flex: 1 },
  header: { paddingHorizontal: 20, gap: 8, paddingTop: 8 },
  capsule: { flexDirection: 'row', alignItems: 'center', gap: 5, alignSelf: 'flex-start', borderRadius: 12, paddingHorizontal: 10, height: 24 },
  fact: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  actions: { flexDirection: 'row', gap: space.gap, paddingHorizontal: space.gutter },
  // Equal 16 top and bottom: the last step drops its own bottom spacing.
  timeline: { padding: 16, gap: 0 },
  step: { flexDirection: 'row', gap: 12 },
  rail: { width: 24, alignItems: 'center' },
  stepNow: { width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  connector: { width: 2, flex: 1, minHeight: 14, marginVertical: 2 },
  stepText: { flex: 1, gap: 2, paddingBottom: 16 },
  stepTextLast: { paddingBottom: 0 },
});
