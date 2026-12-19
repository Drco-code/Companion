import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { Row, StatusDot } from '@/components/list';
import type { Deadline } from '@/data/sakai';
import { stateOf, type DeadlineState } from '@/lib/deadlines';
import { formatDue, timeLeft } from '@/lib/time';
import { useColors, type Palette } from '@/theme/colors';
import { type } from '@/theme/type';

export function stateColor(state: DeadlineState, c: Palette): string {
  switch (state) {
    case 'overdue':
      return c.red;
    case 'soon':
      return c.amber;
    case 'submitted':
      return c.green;
    default:
      return c.textTertiary;
  }
}

type Props = {
  deadline: Deadline;
  now: Date;
  /** Hide the course code when the list is already scoped to one course. */
  hideCourse?: boolean;
};

/** Dense deadline row: status dot · title · one meta line · tabular time left. */
export function DeadlineRow({ deadline, now, hideCourse }: Props) {
  const c = useColors();
  const state = stateOf(deadline, now);
  const color = stateColor(state, c);
  const left = timeLeft(deadline.dueAt, state === 'submitted', now);
  const meta = [hideCourse ? null : deadline.courseCode, deadline.kind, formatDue(deadline.dueAt, now)]
    .filter(Boolean)
    .join(' · ');
  return (
    <Row
      onPress={() => router.push({ pathname: '/deadline/[id]', params: { id: deadline.id } })}
      accessibilityLabel={`${deadline.title}, ${meta}, ${left}`}
    >
      <View style={styles.row}>
        <View style={styles.dot}>
          <StatusDot color={color} />
        </View>
        <View style={styles.text}>
          <Text style={[type.body, { color: c.text }]} numberOfLines={2}>
            {deadline.title}
          </Text>
          <Text style={[type.meta, { color: c.textSecondary }]} numberOfLines={1}>
            {meta}
          </Text>
        </View>
        <Text
          style={[type.timeLeft, styles.timeLeft, { color: state === 'upcoming' ? c.textSecondary : color }]}
          numberOfLines={1}
        >
          {left}
        </Text>
      </View>
    </Row>
  );
}

// Centre the dot and the time-left text on the title's first line, whatever the platform's line heights.
const TITLE_LINE = type.body.lineHeight ?? 22;

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  dot: { height: TITLE_LINE, justifyContent: 'center' },
  text: { flex: 1, gap: 2 },
  timeLeft: { minHeight: TITLE_LINE, paddingTop: (TITLE_LINE - (type.timeLeft.lineHeight ?? 20)) / 2 },
});
