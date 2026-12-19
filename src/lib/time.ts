/**
 * Time formatting in Ghana time (Africa/Accra, GMT all year) with en-GB dates.
 * Duration rules from the design: full "13 h 47 min", compact "13 h left",
 * clock "13:47" only for live countdowns.
 */
const TZ = 'Africa/Accra';
const HOUR = 3_600_000;
const DAY = 86_400_000;

const timeFmt = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: TZ });
const dayFmt = new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: TZ });
const dayYearFmt = new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', timeZone: TZ });
const shortDayFmt = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', timeZone: TZ });

/** Ghana is GMT with no daylight saving, so the UTC calendar day is the local day. */
export function dayIndex(date: Date): number {
  return Math.floor(date.getTime() / DAY);
}

export function clock(iso: string | Date): string {
  return timeFmt.format(new Date(iso));
}

export function shortDate(date: Date): string {
  return shortDayFmt.format(date);
}

export function todayLine(now: Date): string {
  return dayFmt.format(now);
}

/** "Today, 23:59" · "Tomorrow, 12:00" · "Tue 9 Dec, 23:55" */
export function formatDue(iso: string, now: Date = new Date()): string {
  const due = new Date(iso);
  const delta = dayIndex(due) - dayIndex(now);
  const time = clock(due);
  if (delta === 0) return `Today, ${time}`;
  if (delta === 1) return `Tomorrow, ${time}`;
  if (delta === -1) return `Yesterday, ${time}`;
  const sameYear = due.getUTCFullYear() === now.getUTCFullYear();
  return `${(sameYear ? dayFmt : dayYearFmt).format(due)}, ${time}`;
}

/** Compact time-left wording for list rows. */
export function timeLeft(iso: string, submitted: boolean, now: Date = new Date()): string {
  if (submitted) return 'Submitted';
  const diff = new Date(iso).getTime() - now.getTime();
  if (diff < 0) {
    const late = -diff;
    if (late < DAY) return `${Math.max(1, Math.floor(late / HOUR))} h late`;
    const days = Math.floor(late / DAY);
    return `${days} ${days === 1 ? 'day' : 'days'} late`;
  }
  if (diff < 48 * HOUR) return `${Math.max(1, Math.floor(diff / HOUR))} h left`;
  const days = Math.floor(diff / DAY);
  return `${days} days`;
}

/** Live countdown: "13:47" + "h left", or "9 d 13 h" for longer spans. */
export function countdown(iso: string, now: Date = new Date()): { value: string; unit: string } {
  const diff = new Date(iso).getTime() - now.getTime();
  if (diff <= 0) {
    const late = -diff;
    return late < 100 * HOUR
      ? { value: hhmm(late), unit: 'h late' }
      : { value: `${Math.floor(late / DAY)}`, unit: 'days late' };
  }
  if (diff < 100 * HOUR) return { value: hhmm(diff), unit: 'h left' };
  return { value: `${Math.floor(diff / DAY)}`, unit: `days ${Math.floor((diff % DAY) / HOUR)} h left` };
}

function hhmm(ms: number): string {
  const totalMin = Math.floor(ms / 60_000);
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  return `${h}:${String(m).padStart(2, '0')}`;
}

/** Full duration: "9 days 13 h" · "13 h 47 min" */
export function fullDuration(iso: string, now: Date = new Date()): string {
  const diff = Math.abs(new Date(iso).getTime() - now.getTime());
  const days = Math.floor(diff / DAY);
  const hours = Math.floor((diff % DAY) / HOUR);
  const mins = Math.floor((diff % HOUR) / 60_000);
  const body = days > 0 ? `${days} ${days === 1 ? 'day' : 'days'} ${hours} h` : `${hours} h ${mins} min`;
  return new Date(iso).getTime() < now.getTime() ? `${body} late` : body;
}

export function syncedLabel(iso: string | null, now: Date = new Date()): string {
  if (!iso) return 'Not synced yet';
  const synced = new Date(iso);
  return dayIndex(synced) === dayIndex(now) ? `synced ${clock(synced)}` : `synced ${formatDue(iso, now)}`;
}

export function postedLabel(iso: string | null, fallback: string, now: Date = new Date()): string {
  if (!iso) return fallback;
  const posted = new Date(iso);
  const delta = dayIndex(now) - dayIndex(posted);
  if (delta === 0) return clock(posted);
  if (delta === 1) return 'Yesterday';
  if (delta < 7) return dayFmt.format(posted).split(' ')[0];
  return shortDayFmt.format(posted);
}

export const MS = { HOUR, DAY };
