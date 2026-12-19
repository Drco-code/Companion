import { Fragment } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';

import { StatusDot } from '@/components/list';
import type { Deadline } from '@/data/sakai';
import { MATRIX_DAYS, MATRIX_PAST, matrixColumns, type DeadlineState } from '@/lib/deadlines';
import { MS, shortDate } from '@/lib/time';
import { useColors, type Palette } from '@/theme/colors';
import { type } from '@/theme/type';

const ROWS = 4;

function dotColor(state: DeadlineState, c: Palette): string {
  if (state === 'overdue') return c.red;
  if (state === 'soon') return c.amber;
  if (state === 'submitted') return c.textTertiary;
  return c.text;
}

/** Signature view: one column per day, one dot per deadline, today marked. */
export function DotMatrix({ deadlines, now }: { deadlines: Deadline[]; now: Date }) {
  const c = useColors();
  const columns = matrixColumns(deadlines, now);
  const labels = [0, MATRIX_PAST, 14, 21];
  const startMs = now.getTime() - MATRIX_PAST * MS.DAY;
  const dueCount = columns.slice(MATRIX_PAST).flat().filter((s) => s !== 'submitted').length;
  const summary = `${dueCount} due in the next 3 weeks, ${columns.flat().filter((s) => s === 'overdue').length} overdue`;

  return (
    <View accessible accessibilityRole="image" accessibilityLabel={summary} style={styles.matrix}>
      <View style={styles.grid}>
        {columns.map((col, x) => (
          // Today's column sits on a soft pill instead of a line through the dots.
          <View key={startMs + x * MS.DAY} style={[styles.column, x === MATRIX_PAST && { backgroundColor: c.fill }]}>
            {Array.from({ length: ROWS }, (_, y) => {
              const state = col[ROWS - 1 - y];
              return (
                <View
                  key={`r${y}`}
                  style={[styles.cell, { backgroundColor: state ? dotColor(state, c) : c.dotEmpty }]}
                />
              );
            })}
          </View>
        ))}
      </View>
      <View style={styles.axis}>
        {labels.map((day) => {
          const first = day === 0;
          return (
            <Text
              key={day}
              numberOfLines={1}
              style={[
                type.caption,
                // The first label starts at the card edge; the rest are centred under their column.
                first ? styles.axisFirst : [styles.axisLabel, { left: `${((day + 0.5) / MATRIX_DAYS) * 100}%` }],
                { color: day === MATRIX_PAST ? c.text : c.textSecondary },
                day === MATRIX_PAST && { fontWeight: '600' },
              ]}
            >
              {day === MATRIX_PAST ? 'Today' : shortDate(new Date(startMs + day * MS.DAY))}
            </Text>
          );
        })}
      </View>
      <View style={styles.legend}>
        {([
          ['Overdue', c.red],
          ['≤ 48 h', c.amber],
          ['Upcoming', c.text],
          ['Done', c.textTertiary],
        ] as const).map(([label, color]) => (
          <View key={label} style={styles.legendItem}>
            <StatusDot color={color} size={7} />
            <Text style={[type.caption, { color: c.textSecondary }]}>{label}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

/** Segmented progress bar: done segments, overdue segments, then remaining. */
export function SegmentedProgress({
  done,
  overdue = 0,
  total,
  height = 4,
}: {
  done: number;
  overdue?: number;
  total: number;
  height?: number;
}) {
  const c = useColors();
  if (total <= 0) return null;
  return (
    <View
      style={[styles.segments, { height }]}
      accessible
      accessibilityLabel={`${done} of ${total} done${overdue ? `, ${overdue} overdue` : ''}`}
    >
      {Array.from({ length: total }, (_, i) => (
        <View
          key={i}
          style={{
            flex: 1,
            borderRadius: height / 2,
            backgroundColor: i < done ? c.primary : i < done + overdue ? c.red : c.fill,
          }}
        />
      ))}
    </View>
  );
}

/** Three numbers in one strip, separated by hairlines (reference: avg / fastest / slowest). */
export function StatStrip({ items }: { items: { value: string; label: string; color?: string }[] }) {
  const c = useColors();
  return (
    <View style={styles.strip}>
      {items.map((item, i) => (
        <Fragment key={item.label}>
          {i > 0 ? <View style={[styles.stripDivider, { backgroundColor: c.separator }]} /> : null}
          <View style={styles.stripCell} accessible accessibilityLabel={`${item.value} ${item.label}`}>
            <Text style={[type.stat, { color: c.text }]}>{item.value}</Text>
            <View style={styles.stripLabel}>
              {item.color ? <StatusDot color={item.color} size={6} /> : null}
              <Text style={[type.meta, { color: c.textSecondary }]} numberOfLines={1}>
                {item.label}
              </Text>
            </View>
          </View>
        </Fragment>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  matrix: { gap: 6 },
  grid: { flexDirection: 'row' },
  column: { gap: 4, alignItems: 'center', width: `${100 / MATRIX_DAYS}%`, paddingVertical: 4, borderRadius: 6 },
  cell: { width: 7, height: 7, borderRadius: 3.5 },
  axis: { height: 16 },
  axisFirst: { position: 'absolute', left: 0 },
  axisLabel: { position: 'absolute', width: 56, marginLeft: -28, textAlign: 'center' },
  legend: { flexDirection: 'row', flexWrap: 'wrap', gap: 14, paddingTop: 6 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  segments: { flexDirection: 'row', gap: 3 },
  strip: { flexDirection: 'row', alignItems: 'center', paddingVertical: Platform.OS === 'android' ? 2 : 0 },
  stripDivider: { width: StyleSheet.hairlineWidth, alignSelf: 'stretch', marginVertical: 4 },
  // 12 (not 16) so labels like "Due ≤ 48 h" fit a third of a small Android screen.
  stripCell: { flex: 1, paddingHorizontal: 12, gap: 2 },
  stripLabel: { flexDirection: 'row', alignItems: 'center', gap: 5 },
});
