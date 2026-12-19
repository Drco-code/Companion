import { mock, test, expect } from 'bun:test';
mock.module('expo-secure-store', () => ({ getItemAsync: async () => null, setItemAsync: async () => {}, deleteItemAsync: async () => {} }));
const probe = require('../sakai-probe.json');
const unwrap = (v: any): any => (v && typeof v === 'object' ? ('_array' in v ? v._first.map(unwrap) : Object.fromEntries(Object.entries(v).map(([k, x]) => [k, unwrap(x)]))) : v);

test('maps real Sakai data', async () => {
  const { mapSnapshot } = await import('../src/services/sakai-direct');
  const raw = {
    user: unwrap(probe.user.body),
    sites: unwrap(probe.sites.body.site_collection),
    assignments: unwrap(probe.assignmentsMy.body.assignment_collection),
    announcements: unwrap(probe.announcementsUser.body.announcement_collection).map((a: any) => ({ ...a, siteId: 'DCIT-401-1-S1-2627' })),
    events: unwrap(probe.calendarMy.body.calendar_collection),
  };
  const snap = mapSnapshot(raw, Date.parse('2026-12-19T10:00:00Z'));
  console.log(JSON.stringify(snap.courses, null, 1));
  console.log(JSON.stringify(snap.deadlines.map((d) => ({ code: d.courseCode, title: d.title, kind: d.kind, due: d.dueAt, status: d.status, grade: d.grade, max: d.maxPoints, late: d.late, sub: d.submittedAt })), null, 1));
  console.log(JSON.stringify(snap.announcements.map((a) => ({ code: a.courseCode, title: a.title, posted: a.postedAt })), null, 1));
  expect(snap.courses[0].code).toBe('CBAS 210');
  expect(snap.courses[0].title).toBe('Academic Writing II');
  expect(snap.courses[0].term).toBe('First semester 2024/25');
  expect(snap.announcements[0].title).toBe('Edited Assignment: Open Date for “DCIT 401 Week 4 Film Report: The Social Network”');
  expect(snap.deadlines.every((d) => d.status === 'submitted')).toBe(true);
  expect(snap.announcements[0].courseCode).toBe('DCIT 401');
});

test('maps assignments while they are current', async () => {
  const { mapSnapshot } = await import('../src/services/sakai-direct');
  const raw = {
    user: unwrap(probe.user.body),
    sites: unwrap(probe.sites.body.site_collection),
    assignments: unwrap(probe.assignmentsMy.body.assignment_collection),
    announcements: [],
    events: unwrap(probe.calendarMy.body.calendar_collection),
  };
  const snap = mapSnapshot(raw, Date.parse('2025-01-10T10:00:00Z'));
  console.log(JSON.stringify(snap.deadlines.map((d) => ({ code: d.courseCode, title: d.title, kind: d.kind, due: d.dueAt, status: d.status, grade: d.grade, max: d.maxPoints, late: d.late, sub: d.submittedAt, instr: (d.instructions ?? '').length })), null, 1));
  expect(snap.deadlines.length).toBe(3);
  expect(snap.deadlines.every((d) => d.status === 'submitted' && d.courseCode === 'CBAS 210')).toBe(true);
  expect(snap.courses.find((c) => c.code === 'CBAS 210')?.term).toBe('First semester 2024/25');
});
