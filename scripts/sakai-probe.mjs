// One-off probe: signs in to UG Sakai directly and saves the SHAPE of the API data
// (field names, types, dates, course/assignment titles) with personal details removed.
// Your PIN is only sent to https://sakai.ug.edu.gh and is never written to disk.
// Run from the my-app folder:  node scripts/sakai-probe.mjs
import { writeFileSync } from 'node:fs';
import readline from 'node:readline';

const BASE = 'https://sakai.ug.edu.gh';
const OUT = process.argv[2] ?? 'sakai-probe.json';

function ask(question, hidden = false) {
  return new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    if (hidden) {
      rl._writeToOutput = (s) => {
        if (s.includes(question)) rl.output.write(s);
        else rl.output.write('*');
      };
    }
    rl.question(question, (answer) => {
      rl.close();
      if (hidden) process.stdout.write('\n');
      resolve(answer.trim());
    });
  });
}

const PERSONAL = /(eid|displayid|displayname|firstname|lastname|email|sortname|username|userid|createdby|modifiedby|author|creator|owner|submitter)/i;

function shape(value, key = '', depth = 0) {
  if (value === null || value === undefined) return value;
  if (Array.isArray(value)) {
    return { _array: value.length, _first: value.slice(0, 3).map((v) => shape(v, key, depth + 1)) };
  }
  if (typeof value === 'object') {
    if (depth > 6) return '{…}';
    const out = {};
    for (const [k, v] of Object.entries(value)) out[k] = shape(v, k, depth + 1);
    return out;
  }
  if (typeof value === 'string') {
    if (PERSONAL.test(key)) return `<redacted string ${value.length}>`;
    if (/^\d{8,10}$/.test(value)) return '<redacted id>';
    return value.length > 140 ? `${value.slice(0, 140)}…(${value.length})` : value;
  }
  return value;
}

async function get(path, session) {
  const url = `${BASE}${path}${path.includes('?') ? '&' : '?'}sakai.session=${encodeURIComponent(session)}`;
  try {
    const res = await withRetry(() => fetch(url, { headers: { Accept: 'application/json', Cookie: `JSESSIONID=${session}` } }), 3);
    const text = await res.text();
    let json = null;
    try { json = JSON.parse(text); } catch { /* not JSON */ }
    return { status: res.status, contentType: res.headers.get('content-type'), body: json ? shape(json) : text.slice(0, 200) };
  } catch (error) {
    return { error: String(error) };
  }
}

const studentId = await ask('Student ID: ');
const pin = await ask('PIN (hidden): ', true);

async function withRetry(fn, attempts = 4) {
  for (let i = 1; ; i++) {
    try {
      return await fn();
    } catch (error) {
      const code = error?.cause?.code ?? String(error);
      if (i >= attempts) {
        console.log(`Could not reach Sakai after ${attempts} tries (${code}). Check your connection, VPN or antivirus web shield, then run again.`);
        process.exit(1);
      }
      console.log(`Connection dropped (${code}). Retrying ${i}/${attempts - 1}…`);
      await new Promise((r) => setTimeout(r, 1500 * i));
    }
  }
}

const login = await withRetry(() => fetch(`${BASE}/direct/session`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
  body: new URLSearchParams({ _username: studentId, _password: pin }).toString(),
}));
const sessionText = (await login.text()).trim();
const setCookie = login.headers.get('set-cookie') ?? '';
console.log(`Login: HTTP ${login.status}`);
if (login.status !== 201 && login.status !== 200) {
  writeFileSync(OUT, JSON.stringify({ login: { status: login.status, body: sessionText.slice(0, 200) } }, null, 2));
  console.log(`Sign-in failed. Wrote ${OUT}`);
  process.exit(1);
}
const session = sessionText;

const report = {
  login: { status: login.status, sessionLooksLike: session.replace(/[0-9a-f]/gi, 'x').slice(0, 60), setsCookie: /JSESSIONID/i.test(setCookie) },
  user: await get('/direct/user/current.json', session),
  sites: await get('/direct/site.json?_limit=50', session),
  membership: await get('/direct/membership.json', session),
  assignmentsMy: await get('/direct/assignment/my.json', session),
  announcementsUser: await get('/direct/announcement/user.json?n=20&d=120', session),
  calendarMy: await get('/direct/calendar/my.json', session),
};

// Per-site probes for the first course site: assignment detail + submission, quizzes.
const siteList = report.sites.body?.site_collection?._first ?? [];
const firstSite = siteList.find((s) => s?.type === 'course') ?? siteList[0];
const firstAssignment = report.assignmentsMy.body?.assignment_collection?._first?.[0];
if (firstSite?.id) {
  report.siteAssignments = await get(`/direct/assignment/site/${firstSite.id}.json`, session);
  report.siteQuizzes = await get(`/direct/sam_pub/context/${firstSite.id}.json`, session);
}
if (firstAssignment?.id) {
  report.assignmentItem = await get(`/direct/assignment/item/${firstAssignment.id}.json`, session);
}

await fetch(`${BASE}/direct/session/${encodeURIComponent(session)}`, { method: 'DELETE', headers: { Cookie: `JSESSIONID=${session}` } }).catch(() => {});
writeFileSync(OUT, JSON.stringify(report, null, 2));
console.log(`Done. Wrote ${OUT} (personal fields redacted). Your session was signed out.`);
