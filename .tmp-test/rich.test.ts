import { expect, test } from 'bun:test';
import { htmlToRich } from '../src/lib/html';

test('keeps <a> links, bare URLs and emails', () => {
  const s = htmlToRich('<p>Read <a href="https://sakai.ug.edu.gh/access/content/x.pdf">the brief</a> and www.turnitin.com/quiz.</p><p>Questions: lecturer@ug.edu.gh or https://ug.edu.gh/a?b=1&amp;c=2.</p>');
  const links = s.filter((x) => x.href);
  expect(links.map((l) => [l.text, l.href])).toEqual([
    ['the brief', 'https://sakai.ug.edu.gh/access/content/x.pdf'],
    ['www.turnitin.com/quiz', 'https://www.turnitin.com/quiz'],
    ['lecturer@ug.edu.gh', 'mailto:lecturer@ug.edu.gh'],
    ['https://ug.edu.gh/a?b=1&c=2', 'https://ug.edu.gh/a?b=1&c=2'],
  ]);
  expect(s.map((x) => x.text).join('')).toBe('Read the brief and www.turnitin.com/quiz.\n\nQuestions: lecturer@ug.edu.gh or https://ug.edu.gh/a?b=1&c=2.');
});

test('plain text has no links', () => {
  expect(htmlToRich('<p>Submit by Friday.</p>')).toEqual([{ text: 'Submit by Friday.' }]);
});
