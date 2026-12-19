import * as SecureStore from 'expo-secure-store';

import type { Announcement, Deadline, SakaiCourse, SakaiSnapshot, SakaiStudent } from '@/data/sakai';

/**
 * Direct client for UG Sakai's Entity Broker API (sakai.ug.edu.gh/direct).
 * The Student ID and PIN are kept only in this phone's secure storage
 * (iOS Keychain / Android Keystore) and are sent only to sakai.ug.edu.gh.
 *
 * Requests are deliberately few and sequential (one sync = 1 sign-in + 5 reads):
 * UG's network drops bursts of connections, and students share campus IPs.
 */
const BASE = 'https://sakai.ug.edu.gh';
const CREDENTIALS_KEY = 'sakai_credentials';
const REQUEST_TIMEOUT_MS = 25_000;
const SESSION_MAX_AGE_MS = 20 * 60_000;

export class SakaiError extends Error {
  constructor(
    message: string,
    readonly kind: 'unreachable' | 'rejected' | 'server' | 'missing',
  ) {
    super(message);
  }
}

export const MESSAGES = {
  unreachable:
    'Can’t reach Sakai from this network. It sometimes only works on campus Wi-Fi — try student Wi-Fi or mobile data.',
  rejected: 'That Student ID and PIN didn’t work on Sakai. Check them, or reset your PIN on MIS Web — it’s the same PIN.',
  server: 'Sakai answered with an error. This is usually on the university’s side — try again in a few minutes.',
  missing: 'Sign in again to keep syncing.',
};

type Credentials = { studentId: string; pin: string };

let session: { id: string; createdAt: number } | null = null;

// ---------- credentials ----------

export async function hasSavedCredentials(): Promise<boolean> {
  return (await SecureStore.getItemAsync(CREDENTIALS_KEY)) !== null;
}

async function readCredentials(): Promise<Credentials> {
  const raw = await SecureStore.getItemAsync(CREDENTIALS_KEY);
  if (!raw) throw new SakaiError(MESSAGES.missing, 'missing');
  return JSON.parse(raw) as Credentials;
}

// ---------- transport ----------

async function timedFetch(url: string, init?: RequestInit): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } catch {
    throw new SakaiError(MESSAGES.unreachable, 'unreachable');
  } finally {
    clearTimeout(timer);
  }
}

async function createSession({ studentId, pin }: Credentials): Promise<string> {
  const response = await timedFetch(`${BASE}/direct/session`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ _username: studentId, _password: pin }).toString(),
  });
  const text = (await response.text()).trim();
  if (response.status === 201 || response.status === 200) {
    if (/^[\w.-]{8,}$/.test(text)) return text;
    throw new SakaiError(MESSAGES.server, 'server');
  }
  if (response.status === 401 || response.status === 403 || response.status === 400) {
    throw new SakaiError(MESSAGES.rejected, 'rejected');
  }
  throw new SakaiError(MESSAGES.server, 'server');
}

async function ensureSession(): Promise<string> {
  if (session && Date.now() - session.createdAt < SESSION_MAX_AGE_MS) return session.id;
  const id = await createSession(await readCredentials());
  session = { id, createdAt: Date.now() };
  return id;
}

async function getJson<T>(path: string, retried = false): Promise<T> {
  const id = await ensureSession();
  const url = `${BASE}${path}${path.includes('?') ? '&' : '?'}sakai.session=${encodeURIComponent(id)}`;
  const response = await timedFetch(url, { headers: { Accept: 'application/json' } });
  const type = response.headers.get('content-type') ?? '';
  // An expired session comes back as 401/403 or as the HTML login page.
  if (response.status === 401 || response.status === 403 || (response.ok && !type.includes('json'))) {
    session = null;
    if (!retried) return getJson<T>(path, true);
    throw new SakaiError(MESSAGES.missing, 'missing');
  }
  if (!response.ok) throw new SakaiError(MESSAGES.server, 'server');
  return (await response.json()) as T;
}

/** Turns a relative Sakai link ("/access/content/…") into a full https URL. */
export function resolveSakaiUrl(href: string): string {
  const trimmed = href.trim();
  if (trimmed.startsWith('//')) return `https:${trimmed}`;
  if (trimmed.startsWith('/')) return `${BASE}${trimmed}`;
  return trimmed;
}

/**
 * Sakai files (/access/…) need a signed-in session. Adds this phone's current
 * session so the file can open without signing in again in the browser; if that
 * isn't possible (offline, signed out) the plain link is returned and Sakai asks
 * for a sign-in instead.
 */
export async function withSakaiSession(url: string): Promise<string> {
  if (!url.startsWith(`${BASE}/access/`)) return url;
  try {
    const id = await ensureSession();
    return `${url}${url.includes('?') ? '&' : '?'}sakai.session=${encodeURIComponent(id)}`;
  } catch {
    return url;
  }
}

// ---------- sign in / out ----------

/** Verifies the Student ID + PIN against Sakai, then stores them on this phone only. */
export async function signIn(studentId: string, pin: string): Promise<void> {
  const credentials = { studentId: studentId.trim(), pin };
  const id = await createSession(credentials);
  session = { id, createdAt: Date.now() };
  await SecureStore.setItemAsync(CREDENTIALS_KEY, JSON.stringify(credentials));
}

export async function signOut(): Promise<void> {
  const current = session;
  session = null;
  await SecureStore.deleteItemAsync(CREDENTIALS_KEY);
  if (current) {
    await timedFetch(`${BASE}/direct/session/${encodeURIComponent(current.id)}?sakai.session=${encodeURIComponent(current.id)}`, {
      method: 'DELETE',
    }).catch(() => {});
  }
}

// ---------- raw API shapes (only the fields we use) ----------

type Epoch = { epochSecond: number } | null;
type RawUser = { displayId?: string; eid?: string; displayName?: string; email?: string | null };
type RawSite = { id: string; title: string; type: string; shortDescription?: string | null; description?: string | null; published?: boolean };
type RawSubmission = {
  userSubmission?: boolean;
  submitted?: boolean;
  draft?: boolean;
  dateSubmittedEpochSeconds?: number | null;
  late?: boolean;
  graded?: boolean;
  returned?: boolean;
  grade?: string | null;
};
type RawAssignment = {
  id: string;
  title: string;
  context: string;
  dueTime: Epoch;
  instructions?: string | null;
  draft?: boolean;
  maxGradePoint?: string | null;
  submissions?: RawSubmission[] | null;
  attachments?: { name?: string | null; url?: string | null; size?: number | null; type?: string | null }[] | null;
};
type RawAnnouncement = { id: string; title: string; body?: string | null; createdOn?: number | null; siteId?: string; createdByDisplayName?: string | null };
type RawEvent = { title: string; type: string; assignmentId?: string | null; siteId?: string; siteName?: string; firstTime?: { time: number } | null; eventId: string; description?: string | null };

// ---------- mapping ----------

function fileNameOf(url: string): string {
  const last = url.split('?')[0].split('/').pop() ?? '';
  try {
    return decodeURIComponent(last) || 'File';
  } catch {
    return last || 'File';
  }
}

const SITE_TITLE = /^([A-Z]{2,5})\s?(\d{3})\s+\S+\s+S(\d)-(\d{2})(\d{2})$/i;

type Term = { year: number; semester: number };

function parseSite(site: RawSite): { code: string; term: Term | null } {
  const match = SITE_TITLE.exec(site.title.trim());
  if (!match) return { code: site.title, term: null };
  return { code: `${match[1].toUpperCase()} ${match[2]}`, term: { year: 2000 + Number(match[5]), semester: Number(match[3]) } };
}

function termLabel(term: Term | null): string | null {
  if (!term) return null;
  const start = term.year - 1;
  return `${term.semester === 1 ? 'First' : 'Second'} semester ${start}/${String(term.year).slice(2)}`;
}

/** "DCIT401 SOFTWARE ENGINEERING MAIN CAMPUS: FULL-TIME FIRST SEMESTER 2025" → "Software Engineering" */
function courseName(site: RawSite, code: string): string {
  const raw = (site.shortDescription ?? site.description ?? '').replace(/<[^>]+>/g, '').trim();
  const compactCode = code.replace(/\s+/g, '');
  let name = raw.replace(new RegExp(`^${compactCode}\\s*`, 'i'), '');
  name = name.replace(/\s+(MAIN|CITY|ACCRA|DISTANCE|LEGON|KORLE|OBUASI|KUMASI|TAKORADI)\b.*$/i, '').trim();
  if (!name) return code;
  const small = new Set(['and', 'of', 'in', 'to', 'for', 'the', 'a', 'on', 'with']);
  return name
    .toLowerCase()
    .split(/\s+/)
    .map((word, i) => (i > 0 && small.has(word) ? word : /^(i{1,3}|iv|v|vi{0,3})$/.test(word) ? word.toUpperCase() : word.charAt(0).toUpperCase() + word.slice(1)))
    .join(' ');
}

function isLater(a: Term, b: Term): boolean {
  return a.year > b.year || (a.year === b.year && a.semester > b.semester);
}

function mySubmission(assignment: RawAssignment): RawSubmission | undefined {
  const list = assignment.submissions ?? [];
  return list.find((s) => s.userSubmission) ?? list[0];
}

function codeFromSiteId(siteId: string): string {
  const m = /^([A-Z]{2,5})-(\d{3})/i.exec(siteId);
  return m ? `${m[1].toUpperCase()} ${m[2]}` : siteId;
}

function cleanTitle(title: string): string {
  return title.replace(/''\s*(.+?)\s*''/g, '“$1”').replace(/\s+/g, ' ').trim();
}

function siteFromAnnouncementId(id: string): string {
  return id.split(':')[0] ?? '';
}

function sortDesc<T>(items: T[], key: (t: T) => number): T[] {
  return [...items].sort((a, b) => key(b) - key(a));
}

// ---------- sync ----------

/**
 * One full sync: sign-in (reused for 20 min) + user, sites, assignments,
 * announcements, calendar — strictly one request at a time.
 */
export type RawData = {
  user: RawUser;
  sites: RawSite[];
  assignments: RawAssignment[];
  announcements: RawAnnouncement[];
  events: RawEvent[];
};

export async function fetchSnapshot(): Promise<SakaiSnapshot> {
  const user = await getJson<RawUser>('/direct/user/current.json');
  const sitesRaw = await getJson<{ site_collection: RawSite[] }>('/direct/site.json?_limit=200');
  const assignmentsRaw = await getJson<{ assignment_collection: RawAssignment[] }>('/direct/assignment/my.json');
  const announcementsRaw = await getJson<{ announcement_collection: RawAnnouncement[] }>('/direct/announcement/user.json?n=60&d=120');
  const eventsRaw = await getJson<{ calendar_collection: RawEvent[] }>('/direct/calendar/my.json');
  return mapSnapshot({
    user,
    sites: sitesRaw.site_collection ?? [],
    assignments: assignmentsRaw.assignment_collection ?? [],
    announcements: announcementsRaw.announcement_collection ?? [],
    events: eventsRaw.calendar_collection ?? [],
  });
}

/** Pure mapping from Sakai API data to the app snapshot (unit-testable). */
export function mapSnapshot(raw: RawData, now = Date.now()): SakaiSnapshot {
  const { user } = raw;
  const courseSites = raw.sites.filter((s) => s.type === 'course');
  const parsed = courseSites.map((site) => ({ site, ...parseSite(site) }));
  const latest = parsed.reduce<Term | null>((best, p) => (p.term && (!best || isLater(p.term, best)) ? p.term : best), null);

  const courses: SakaiCourse[] = parsed.map(({ site, code, term }) => ({
    site_id: site.id,
    code,
    title: courseName(site, code),
    term: termLabel(term),
    current: !!term && !!latest && term.year === latest.year && term.semester === latest.semester,
    url: `${BASE}/portal/site/${encodeURIComponent(site.id)}`,
  }));
  const bySite = new Map(courses.map((c) => [c.site_id, c]));
  const courseOf = (siteId: string) => bySite.get(siteId);

  // Keep the current semester plus anything still ahead or recently past.
  const horizonPast = now - 120 * 86_400_000;
  const deadlines: Deadline[] = [];
  for (const a of raw.assignments) {
    if (a.draft || !a.dueTime) continue;
    const dueMs = a.dueTime.epochSecond * 1000;
    const course = courseOf(a.context);
    if (dueMs < horizonPast && !course?.current) continue;
    const sub = mySubmission(a);
    const submitted = !!sub && !!sub.submitted && !sub.draft;
    deadlines.push({
      id: a.id,
      assignmentId: a.id,
      siteId: a.context,
      courseCode: course?.code ?? codeFromSiteId(a.context),
      courseTitle: course?.title ?? a.context,
      title: cleanTitle(a.title),
      kind: 'Assignment',
      dueAt: new Date(dueMs).toISOString(),
      status: submitted ? 'submitted' : dueMs < now ? 'overdue' : 'upcoming',
      instructions: a.instructions ?? null,
      submittedAt: sub?.dateSubmittedEpochSeconds ? new Date(sub.dateSubmittedEpochSeconds * 1000).toISOString() : null,
      late: !!sub?.late,
      grade: sub?.graded && sub.returned && sub.grade ? sub.grade : null,
      maxPoints: a.maxGradePoint ?? null,
      url: `${BASE}/portal/site/${encodeURIComponent(a.context)}`,
      attachments: (Array.isArray(a.attachments) ? a.attachments : []).flatMap((file) => {
        const fileUrl = file?.url;
        if (!fileUrl) return [];
        return [
          {
            name: file.name?.trim() || fileNameOf(fileUrl),
            url: fileUrl,
            size: typeof file.size === 'number' ? file.size : null,
            type: file.type ?? null,
          },
        ];
      }),
    });
  }

  // Tests & quizzes appear only as calendar "Deadline" events without an assignment.
  const assignmentIds = new Set(deadlines.map((d) => d.assignmentId));
  for (const e of raw.events) {
    if (e.type !== 'Deadline' || (e.assignmentId && assignmentIds.has(e.assignmentId)) || e.assignmentId || !e.firstTime) continue;
    const dueMs = e.firstTime.time;
    if (dueMs < horizonPast) continue;
    const siteId = e.siteId ?? '';
    const course = courseOf(siteId);
    deadlines.push({
      id: `event:${e.eventId}`,
      assignmentId: null,
      siteId,
      courseCode: course?.code ?? parseSite({ id: siteId, title: e.siteName ?? siteId, type: 'course' }).code,
      courseTitle: course?.title ?? e.siteName ?? '',
      title: e.title.replace(/^Due\s+/i, '').trim(),
      kind: 'Quiz or exam',
      dueAt: new Date(dueMs).toISOString(),
      status: dueMs < now ? 'overdue' : 'upcoming',
      instructions: e.description ?? null,
      submittedAt: null,
      late: false,
      grade: null,
      maxPoints: null,
      url: `${BASE}/portal/site/${encodeURIComponent(siteId)}`,
    });
  }

  const announcements: Announcement[] = sortDesc(raw.announcements, (a) => a.createdOn ?? 0).map((a) => {
    const siteId = a.siteId && a.siteId.includes('-') ? a.siteId : siteFromAnnouncementId(a.id);
    const body = a.body ?? '';
    return {
      id: a.id,
      courseCode: courseOf(siteId)?.code ?? codeFromSiteId(siteId),
      title: cleanTitle(a.title),
      preview: body,
      body,
      time: a.createdOn ? new Date(a.createdOn).toISOString() : '',
      postedAt: a.createdOn ? new Date(a.createdOn).toISOString() : null,
      siteId,
      author: a.createdByDisplayName ?? null,
    };
  });

  const student: SakaiStudent = {
    student_id: user.displayId ?? user.eid ?? '',
    name: user.displayName ?? '',
    email: user.email ?? null,
  };

  return { student, courses, deadlines, announcements, syncedAt: new Date(now).toISOString() };
}
