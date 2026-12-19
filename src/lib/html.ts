const ENTITIES: Record<string, string> = {
  '&nbsp;': ' ',
  '&amp;': '&',
  '&lt;': '<',
  '&gt;': '>',
  '&quot;': '"',
  '&#39;': "'",
  '&rsquo;': '’',
  '&lsquo;': '‘',
  '&ldquo;': '“',
  '&rdquo;': '”',
  '&ndash;': '–',
  '&mdash;': '—',
};

/** Sakai announcement and instruction bodies arrive as HTML; render them as plain paragraphs. */
export function htmlToText(html: string): string {
  return html
    .replace(/<\s*br\s*\/?>/gi, '\n')
    .replace(/<\/\s*(p|div|li|h[1-6])\s*>/gi, '\n\n')
    .replace(/<\s*li[^>]*>/gi, '• ')
    .replace(/<[^>]+>/g, '')
    .replace(/&[a-z#0-9]+;/gi, (entity) => ENTITIES[entity.toLowerCase()] ?? entity.replace(/&#(\d+);/, (_, code) => String.fromCharCode(Number(code))))
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/** A run of text; `href` is set when it should open something when tapped. */
export type RichSegment = { text: string; href?: string };

// Private-use markers survive htmlToText (no "<", no "&"), so links keep their place in the text.
const LINK = /\uE000([^\uE001]*)\uE001([^\uE002]*)\uE002/g;
// Bare web addresses and emails typed straight into the text, without an <a> tag.
const BARE = /(https?:\/\/[^\s<>"'()]+[^\s<>"'().,;:!?])|(www\.[^\s<>"'()]+[^\s<>"'().,;:!?])|([\w.+-]+@[\w-]+(?:\.[\w-]+)+)/gi;

function autolink(text: string, out: RichSegment[]) {
  let last = 0;
  for (const m of text.matchAll(BARE)) {
    const index = m.index ?? 0;
    if (index > last) out.push({ text: text.slice(last, index) });
    const [match, web, www, email] = m;
    out.push({ text: match, href: web ?? (www ? `https://${www}` : `mailto:${email}`) });
    last = index + match.length;
  }
  if (last < text.length) out.push({ text: text.slice(last) });
}

/**
 * Like htmlToText, but keeps lecturers' links (<a href>) and detects bare URLs and
 * emails, so instructions and announcements can show them as tappable text.
 */
export function htmlToRich(html: string): RichSegment[] {
  const marked = html.replace(
    /<a\b[^>]*?\bhref\s*=\s*(["'])(.*?)\1[^>]*>([\s\S]*?)<\/a\s*>/gi,
    (_match, _quote, href: string, inner: string) => {
      const label = inner.replace(/<[^>]+>/g, '').trim();
      return `\uE000${href}\uE001${label || href}\uE002`;
    },
  );
  const text = htmlToText(marked);
  const segments: RichSegment[] = [];
  let last = 0;
  for (const m of text.matchAll(LINK)) {
    const index = m.index ?? 0;
    autolink(text.slice(last, index), segments);
    const href = m[1].trim();
    if (href && !/^javascript:/i.test(href)) segments.push({ text: m[2], href });
    else segments.push({ text: m[2] });
    last = index + m[0].length;
  }
  autolink(text.slice(last), segments);
  return segments;
}

export function previewText(html: string, max = 160): string {
  const text = htmlToText(html).replace(/\s+/g, ' ');
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
}
