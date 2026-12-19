import type { Announcement, Deadline } from '@/data/sakai';
import { dayIndex, MS } from '@/lib/time';

export type DeadlineState = 'overdue' | 'soon' | 'upcoming' | 'submitted';

export function stateOf(deadline: Deadline, now: Date = new Date()): DeadlineState {
  if (deadline.status === 'submitted') return 'submitted';
  const diff = new Date(deadline.dueAt).getTime() - now.getTime();
  if (deadline.status === 'overdue' || diff < 0) return 'overdue';
  if (diff < 48 * MS.HOUR) return 'soon';
  return 'upcoming';
}

const byDue = (a: Deadline, b: Deadline) => new Date(a.dueAt).getTime() - new Date(b.dueAt).getTime();

export type DeadlineGroups = {
  overdue: Deadline[];
  next48: Deadline[];
  later: Deadline[];
};

/** Timeline groups used on Home: Overdue → Next 48 hours → Later. */
export function groupDeadlines(deadlines: Deadline[], now: Date = new Date()): DeadlineGroups {
  const groups: DeadlineGroups = { overdue: [], next48: [], later: [] };
  for (const deadline of [...deadlines].sort(byDue)) {
    const state = stateOf(deadline, now);
    const dueMs = new Date(deadline.dueAt).getTime();
    if (state === 'overdue') groups.overdue.push(deadline);
    else if (state === 'soon') groups.next48.push(deadline);
    else if (state === 'submitted') {
      if (dueMs >= now.getTime()) groups.later.push(deadline);
    } else groups.later.push(deadline);
  }
  return groups;
}

/** The single next deadline that still needs work. */
export function nextDue(deadlines: Deadline[], now: Date = new Date()): Deadline | undefined {
  return [...deadlines]
    .filter((d) => d.status !== 'submitted' && new Date(d.dueAt).getTime() >= now.getTime())
    .sort(byDue)[0];
}

export const MATRIX_DAYS = 28;
export const MATRIX_PAST = 7;

/** Dot matrix: one column per day (7 days back, 21 ahead), one state per item. */
export function matrixColumns(deadlines: Deadline[], now: Date = new Date()): DeadlineState[][] {
  const start = dayIndex(now) - MATRIX_PAST;
  const columns: DeadlineState[][] = Array.from({ length: MATRIX_DAYS }, () => []);
  for (const deadline of deadlines) {
    const col = dayIndex(new Date(deadline.dueAt)) - start;
    if (col >= 0 && col < MATRIX_DAYS) columns[col].push(stateOf(deadline, now));
  }
  const order: Record<DeadlineState, number> = { overdue: 0, soon: 1, upcoming: 2, submitted: 3 };
  return columns.map((col) => col.sort((a, b) => order[a] - order[b]));
}

export function countAhead(deadlines: Deadline[], days: number, now: Date = new Date()): number {
  const limit = now.getTime() + days * MS.DAY;
  return deadlines.filter((d) => {
    const due = new Date(d.dueAt).getTime();
    return d.status !== 'submitted' && due >= now.getTime() && due <= limit;
  }).length;
}

export type CourseProgress = { done: number; total: number; overdue: number; due: number };

export function courseProgress(courseCode: string, deadlines: Deadline[], now: Date = new Date()): CourseProgress {
  const mine = deadlines.filter((d) => d.courseCode === courseCode);
  let done = 0;
  let overdue = 0;
  let due = 0;
  for (const d of mine) {
    const state = stateOf(d, now);
    if (state === 'submitted') done += 1;
    else if (state === 'overdue') overdue += 1;
    else due += 1;
  }
  return { done, total: mine.length, overdue, due };
}

export function unreadAnnouncements(announcements: Announcement[], readIds: string[]): Announcement[] {
  const read = new Set(readIds);
  return announcements.filter((a) => !read.has(a.id));
}
