// A post's file, read and written the way the website reads it: front matter between two ---
// lines (nothing after), read with js-yaml, the same version Eleventy uses, so what the maker
// shows is what the website will draw.
import { load } from '../../vendor/js-yaml.js';

// 2026-11-03-plan-review-tips.md: the day it goes up, then a short name.
export const FILE_NAME = /(\d{4}-\d{2}-\d{2})-([a-z0-9]+(?:-[a-z0-9]+)*)\.md\b/;
const POST_NAME = /^(\d{4}-\d{2}-\d{2})-([a-z0-9]+(?:-[a-z0-9]+)*)$/;
const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/;

// A post's file name → { date, short }, or null. A copy renamed by a browser, a phone or a computer
// is the same post: "… (1).md", "…(1).md", "… 2.md", "… copy.md", "… - Copy (2).md",
// "Copy of ….md", and any of them as .txt (a phone shares the file as text).
function nameOf(fileName) {
  let s = String(fileName ?? '').split(/[\\/]/).pop().trim().replace(/(?:\.(?:md|markdown|txt))+$/i, '');
  for (let was = ''; was !== s;) {
    was = s;
    s = s.replace(/^copy of\s+/i, '').replace(/\s*\(\d+\)$/, '').replace(/\s+(?:-\s+)?copy(?:\s+\d+)?$/i, '')
      .replace(/\s+\d+$/, '').trim();
  }
  const m = s.match(POST_NAME);
  return m ? { date: m[1], short: m[2] } : null;
}

// The front matter of `lines` (from `from` up to `to`) read with js-yaml: { data } or { error },
// with `open` (it has an opening --- line), `start`, where its first line is, `end`, its closing
// --- line (`to` if none), and `nbsp`: a line looks indented with no-break spaces (the maker's own
// lines start with a letter, a # or two plain spaces). It opens on the first --- line and closes
// on the next line that starts with --- (as the website reads a post: a caption's own "  ---" line
// is caption). What an email or a paste put in front of every line ("> ", or an indent) goes,
// judged by the opening line. spaces: read no-break spaces at the start of a line (U+00A0, U+2007,
// U+202F, as an email program leaves them in a copied post) as plain spaces.
const NO_BREAK = /[\u00A0\u2007\u202F]/g;
function frontMatter(lines, from, to, spaces) {
  const src = spaces ? lines.map((l) => l.replace(/^[\s>]+/, (lead) => lead.replace(NO_BREAK, ' '))) : lines;
  const OPEN = /^([\s>]*)---\s*$/;
  const open = src.findIndex((l, i) => i >= from && i < to && OPEN.test(l));
  let start = from;
  let end = to;
  let body = src.slice(from, to);
  if (open !== -1) {
    const lead = src[open].match(OPEN)[1];
    start = open + 1;
    body = [];
    for (let i = start; i < to; i += 1) {
      const l = src[i].startsWith(lead) ? src[i].slice(lead.length) : src[i].trimEnd() === lead.trimEnd() ? '' : src[i];
      if (l.startsWith('---')) { end = i; break; }
      body.push(l);
    }
  } else if (!body.some((l) => /^type\s*:/.test(l))) {
    throw new PostFileError('This doesn’t look like a post. A post starts with a line of three dashes (---), then title:, date:, category: and so on.');
  }
  const at = { open: open !== -1, start, end, lines: src, nbsp: body.some((l) => /^ ?[\u00A0\u2007\u202F]/.test(l)) };
  try {
    return { ...at, data: load(body.join('\n')) };
  } catch (error) {
    return { ...at, error };
  }
}

// Not a post's fields: nothing, a list, or keys that start with a space (an indent gone wrong).
const notFields = (d) => !d || typeof d !== 'object' || Array.isArray(d) || Object.keys(d).some((k) => /^\s/.test(k));

// What to do about a post that can't be read, without guessing where it came from.
const FIX = 'If Claude wrote it, ask Claude to check it. If it was copied out of an email, use “Open a post file” with the file attached to the email instead.';

// The line js-yaml stopped at, in plain words: its first words and its number.
function unreadable(e, lines, start) {
  let i = e && e.mark && Number.isInteger(e.mark.line) ? Math.min(start + e.mark.line, lines.length - 1) : -1;
  while (i > start && !lines[i].trim()) i -= 1;
  const words = i >= 0 ? lines[i].trim() : '';
  if (!words) return new PostFileError(`The post couldn’t be read. ${FIX}`);
  const cut = [...words];
  const shown = cut.length > 60 ? `${cut.slice(0, 60).join('').trimEnd()}…` : words;
  return new PostFileError(`The post couldn’t be read: something on the line that starts “${shown}” (line ${i + 1}) isn’t set out the way a post needs. Every caption line starts with two spaces, and a text in "double quotes" can’t have a straight " inside it. ${FIX.replace('check it', 'check that line')}`);
}

// Fields the website treats specially (a page of its own, a layout): never taken from a pasted
// file, so a post can only ever be a post.
const SPECIAL = new Set(['permalink', 'layout', 'tags', 'pagination', 'eleventyExcludeFromCollections',
  'eleventyComputed', 'eleventyNavigation', 'eleventyImport', 'eleventyDataSchema', 'dynamicPermalink',
  'permalinkBypassOutputDir']);

export class PostFileError extends Error {}

// Today in Sydney, as 2026-12-06.
export const sydneyToday = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Australia/Sydney' }).format(new Date());

// A short name for the file from a title: lower case, a–z and 0–9, up to five words.
export function slugify(title) {
  return String(title ?? '')
    .normalize('NFKD').replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[’'`]/g, '')
    .replace(/&/g, ' and ')
    .split(/[^a-z0-9]+/)
    .filter(Boolean)
    .slice(0, 5)
    .join('-');
}

// What someone types as a short name, kept to a–z, 0–9 and single hyphens.
export const cleanShort = (s) => String(s ?? '').toLowerCase().replace(/[’'`]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+/, '');

// Text pasted from Claude (the file on its own, or in a code block, or the whole reply), from an
// email, or a post file → { data, date, short, dated, day }. date and short come from the file's
// name (allowing for a renamed copy), else from a name in the text (Claude's reply, or the note the
// maker writes at the top of the file), else date from the post's date: field. dated: the post's
// date: line has a date in it (written back the same way, so the website reads the same post);
// day: that date ('' if none), the one the website uses when it differs from the name's.
export function readPost(text, fileName = '') {
  const all = String(text ?? '').replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  const lines = all.split('\n');
  let from = 0;
  let to = lines.length;
  // In a code block (``` … ```): the first one that holds a ---. Not in a post file itself (it
  // starts with ---), whose caption can have a line of backticks.
  const first = lines.find((l) => l.trim() !== '');
  if (!first || first.trim() !== '---') {
    const fences = lines.map((l, i) => (/^\s*(`{3,}|~{3,})/.test(l) ? i : -1)).filter((i) => i >= 0);
    for (let f = 0; f + 1 < fences.length; f += 2) {
      if (lines.slice(fences[f] + 1, fences[f + 1]).some((l) => l.trim() === '---')) { from = fences[f] + 1; to = fences[f + 1]; break; }
    }
  }
  // As it is first, so a post reads exactly as the website reads it; with no-break spaces as
  // plain spaces when it only reads that way, or looks indented with them.
  const ok = (r) => !r.error && !notFields(r.data);
  let read = frontMatter(lines, from, to, false);
  if (!ok(read) || read.nbsp) {
    const spaced = frontMatter(lines, from, to, true);
    if (ok(spaced) || (!ok(read) && !read.error)) read = spaced;
  }
  if (read.error) throw unreadable(read.error, read.lines, read.start);
  const { data } = read;
  if (notFields(data)) {
    throw new PostFileError('This doesn’t look like a post: there’s nothing between its --- lines.');
  }
  const given = nameOf(fileName);
  // A name in the text: the note the maker writes as the first line (# 2026-11-03-plan-review-tips.md),
  // or one outside the post (Claude's reply naming the file), never one in the post's own words.
  const found = (read.open && lines[read.start] || '').match(/^[\s>]*#\s*(\d{4}-\d{2}-\d{2})-([a-z0-9]+(?:-[a-z0-9]+)*)\.md\s*$/)
    || [...lines.slice(0, read.open ? read.start - 1 : from), ...lines.slice(read.open ? read.end + 1 : to)].join('\n').match(FILE_NAME);
  const inText = found ? { date: found[1], short: found[2] } : null;
  let named = given || inText;
  // Safari names a second download "…-1.md": the same post when the file's own note names it
  // without the -1, or (a file with no note) when its title makes the rest of the name.
  const base = given && given.short.match(/^(.+)-\d+$/);
  if (base && (inText ? inText.date === given.date && inText.short === base[1] : slugify(data.title) === base[1])) {
    named = { date: given.date, short: base[1] };
  }
  let date = named ? named.date : '';
  const d = data.date;
  const day = d instanceof Date && !Number.isNaN(d.getTime()) ? d.toISOString().slice(0, 10)
    : typeof d === 'string' && ISO_DAY.test(d.trim()) ? d.trim() : '';
  if (!date) date = day;
  delete data.date;
  for (const k of Object.keys(data)) if (SPECIAL.has(k)) delete data[k];
  return { data, date, short: named ? named.short : '', dated: !!day, day };
}

// ---------- Writing ----------

// Characters a YAML file can't hold as they are (js-yaml refuses them): escaped in quotes.
const UNPRINTABLE = /[\x00-\x08\x0B\x0C\x0E-\x1F\x7F-\x84\x86-\x9F\uFEFF\uFFFE\uFFFF]|[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?:[^\uD800-\uDBFF]|^)[\uDC00-\uDFFF]/;
const PLAIN = /^[a-z][a-z0-9-]*$/;
const RESERVED = new Set(['true', 'false', 'null', 'yes', 'no', 'on', 'off', 'y', 'n']);
// Fields written bare, as the starters have them (category: ageing), when they're simple words.
const BARE = new Set(['category', 'type', 'sam', 'design', 'level']);

// A string in double quotes, escaped so js-yaml reads back exactly the same string.
export function quoted(s) {
  let out = '"';
  for (const ch of String(s)) {
    const c = ch.codePointAt(0);
    if (ch === '"') out += '\\"';
    else if (ch === '\\') out += '\\\\';
    else if (c === 0x0A) out += '\\n';
    else if (c === 0x09) out += '\\t';
    else if (c < 0x20 || (c >= 0x7F && c <= 0x9F) || c === 0x2028 || c === 0x2029 || c === 0xFEFF || c === 0xFFFE || c === 0xFFFF || (c >= 0xD800 && c <= 0xDFFF)) {
      out += `\\u${c.toString(16).padStart(4, '0')}`;
    } else out += ch;
  }
  return `${out}"`;
}

function scalar(v, key) {
  if (v === null || v === undefined) return '';
  if (typeof v === 'boolean') return String(v);
  if (typeof v === 'number' && Number.isFinite(v)) return String(v);
  if (typeof v === 'string') return BARE.has(key) && PLAIN.test(v) && !RESERVED.has(v) ? v : quoted(v);
  if (v instanceof Date) return quoted(v.toISOString());
  // Anything else (a list or a map where the maker expects text) as JSON, which YAML reads too.
  return JSON.stringify(v).replace(/[\x7F-\x9F\u2028\u2029\uFEFF\uFFFE\uFFFF]/g, (c) => `\\u${c.charCodeAt(0).toString(16).padStart(4, '0')}`);
}

// The caption, as the starters have it: `caption: |` and every line indented two spaces.
function literal(key, s) {
  const text = String(s);
  // A character a block can't hold as it is (or a line break other than \n): in quotes instead.
  if (UNPRINTABLE.test(text) || /[\r\x85\u2028\u2029]/.test(text)) return [`${key}: ${quoted(text)}`];
  const body = text.replace(/\n+$/, '');
  const trailing = text.length - body.length;
  const chomp = trailing === 0 ? '-' : trailing === 1 ? '' : '+';
  const lines = body.split('\n');
  // A first line that starts with a space needs the indent said outright.
  const first = lines.find((l) => l.trim() !== '') ?? '';
  const indent = /^\s/.test(first) || lines.findIndex((l) => l.trim() !== '') > 0 ? '2' : '';
  return [`${key}: |${indent}${chomp}`, ...lines.map((l) => (l === '' ? '' : `  ${l}`)), ...Array(Math.max(0, trailing - 1)).fill('')];
}

function entry(key, v) {
  if (key === 'caption' && typeof v === 'string') return literal(key, v);
  if (Array.isArray(v)) {
    if (!v.length) return [`${key}: []`];
    const out = [`${key}:`];
    for (const item of v) {
      if (item && typeof item === 'object' && !Array.isArray(item) && !(item instanceof Date)) {
        const pairs = Object.entries(item).filter(([, x]) => x !== undefined);
        if (!pairs.length) out.push('  - {}');
        pairs.forEach(([k, x], j) => out.push(`${j ? '    ' : '  - '}${k}: ${scalar(x, k)}`.trimEnd()));
      } else out.push(`  - ${scalar(item)}`.trimEnd());
    }
    return out;
  }
  return [`${key}: ${scalar(v, key)}`.trimEnd()];
}

// The post's file: front matter only, its fields in the starter's order (`order`), then any
// others it has. `date:` stays empty, as in the starters (the website takes the date from the
// file's name), unless `date` is given: a post that had its date written in keeps it. `name`, the
// file's name, goes in as a note the website skips (# 2026-11-03-plan-review-tips.md), so a copy
// renamed on the way, or pasted out of an email, still opens as the same post.
export function writePost(data, order, { date = '', name = '' } = {}) {
  const keys = [...order.filter((k) => k === 'date' || k in data), ...Object.keys(data).filter((k) => !order.includes(k) && k !== 'date')];
  const out = ['---'];
  const own = nameOf(name);
  if (own) out.push(`# ${own.date}-${own.short}.md`);
  for (const key of keys) {
    if (key === 'date') out.push(ISO_DAY.test(date) ? `date: ${date}` : 'date:');
    else out.push(...entry(key, data[key]));
  }
  out.push('---', '');
  return out.join('\n');
}
