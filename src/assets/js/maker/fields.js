// The post maker's form: the fields of each kind of post, as the starters in templates/posts/
// have them, with labels in plain English. The hint under each field is the starter's own
// comment for it (parseStarter), and the character limits come from src/_data/charLimits.json,
// so both stay in step with the starters. A field a starter gains that isn't listed here still
// appears, as a plain text box with the starter's comment.

export const KINDS = ['breakdown', 'translation', 'howto', 'hottake', 'tip', 'realtalk'];

const LEVEL_LABELS = { useful: 'Why it matters', watch: 'What to keep an eye on', buried: 'Why it should’ve been up front' };

// kind: 'text' (one line, the default), 'long' (a few lines), 'issue' (digits), 'list' (a list
// of lines) or 'group' (a list of items, each with its own fields). `limit` names the field in
// charLimits.json when it differs from the key. min and max are the starters' counts.
export const FIELDS = {
  breakdown: [
    { key: 'title', label: 'Headline', required: true },
    { key: 'issue', label: 'Issue number', kind: 'issue' },
    { key: 'subtitle', label: 'Line under the headline' },
    {
      key: 'lights', label: 'The lights', kind: 'group', min: 1, max: 3, item: 'Light', add: 'Add a light',
      fields: [
        { key: 'level', label: 'Which light', kind: 'level', required: true },
        { key: 'text', label: 'The change', kind: 'long', required: true },
        { key: 'detail', label: (item) => LEVEL_LABELS[String(item.level || '').toLowerCase()] || 'More about it', kind: 'long' },
      ],
    },
    { key: 'means', label: 'What this means for you', kind: 'long' },
    { key: 'take', label: 'My take', kind: 'long' },
    { key: 'source', label: 'Source', required: true },
  ],
  translation: [
    { key: 'title', label: 'Name for this post', required: true },
    { key: 'jargon', label: 'What they said', kind: 'long', required: true },
    { key: 'meaning', label: 'What it means', kind: 'long', required: true },
    { key: 'points', label: 'What this means for you', kind: 'list', min: 0, max: 4, item: 'Point', add: 'Add a point', fewest: 2 },
    { key: 'next', label: 'What to do next', kind: 'long' },
    { key: 'source', label: 'Source', required: true },
  ],
  howto: [
    { key: 'title', label: 'Name for this post', required: true },
    { key: 'issue', label: 'Issue number', kind: 'issue' },
    { key: 'headline', label: 'The big moment', required: true },
    { key: 'text', label: 'Under the headline', kind: 'long' },
    {
      key: 'steps', label: 'The steps', kind: 'group', min: 1, max: 8, item: 'Step', add: 'Add a step',
      fields: [
        { key: 'title', label: 'The step', required: true },
        { key: 'text', label: 'How to do it', kind: 'long' },
        { key: 'jargon', label: 'Their word for it' },
      ],
    },
    { key: 'checklist', label: 'Checklist for the day', kind: 'list', min: 0, max: 6, item: 'Item', add: 'Add an item' },
    { key: 'source', label: 'Source', required: true },
  ],
  hottake: [
    { key: 'title', label: 'Name for this post', required: true },
    { key: 'quote', label: 'The take', kind: 'long', required: true },
  ],
  tip: [
    { key: 'title', label: 'Name for this post', required: true },
    { key: 'headline', label: 'The tip', kind: 'long', required: true },
    { key: 'text', label: 'Who it’s for, and how to ask', kind: 'long' },
    { key: 'source', label: 'Source', required: true },
  ],
  realtalk: [
    { key: 'title', label: 'Name for this post', required: true },
    { key: 'headline', label: 'The honest line', kind: 'long', required: true },
    { key: 'text', label: 'The kind line under it', kind: 'long' },
  ],
};

// Fields every post has that the form shows elsewhere (the pickers, the caption, the file name
// and the link), and fields only the website uses.
export const OWN_PLACE = new Set(['date', 'category', 'type', 'sam', 'design', 'caption', 'url', 'sample', 'title']);

export const levelLabel = (level) => LEVEL_LABELS[String(level || '').toLowerCase()];

// ---------- The starters' comments, as hints ----------

// The starters talk to someone editing the file; in a form, "delete the line" means "leave it
// empty". Wording these don't match is shown as the starter has it.
const REWRITES = [
  [/Digits only, or delete the line\./g, 'Digits only, or leave it empty.'],
  [/Delete the line and the slide is skipped\./g, 'Leave it empty and the slide is skipped.'],
  [/Delete the line to skip the slide\./g, 'Leave it empty to skip the slide.'],
  [/Delete the line if there isn't one\./g, 'Leave it empty if there isn’t one.'],
  [/To drop a light, delete its three lines\./g, 'To drop a light, remove it.'],
  [/add or delete "- " lines, or delete points and its lines to skip the slide\./g, 'add or remove points, or remove them all to skip the slide.'],
  [/Delete checklist and its lines for none:/g, 'Remove every item for none:'],
  [/\s*See them all at \/sam\/\./g, ''],
  [/ \(the usual\)/g, ''],
  // Notes about the file or the post studio, in the form's words.
  [/In means and take, ~~two tildes~~ round a word strike it through: jargon only\./g, 'To strike a word through (jargon only), put two ~ on each side: ~~like this~~.'],
  [/ \(the archive\)/g, ''],
  [/, and the post's name in the post studio/g, ''],
  [/The post's name in the post studio/g, 'The post’s name'],
  [/^No source field: /, 'There’s no Source box: '],
  // "Optional" is already beside the box's name.
  [/^Optional[:.]\s+(.)/, (m, c) => c.toUpperCase()],
  // Curly quotes and apostrophes, as the rest of the page has them.
  [/(\w)'(\w)/g, '$1’$2'],
  [/"([^"\n]*)"/g, '“$1”'],
];
const tidy = (s) => REWRITES.reduce((t, [a, b]) => t.replace(a, b), s.replace(/\s+/g, ' ').trim());

// A starter's notes: { intro, hints: { field: { text, sub: { subfield: text } } }, notes, keys,
// values }, where keys are its fields in order and values what js-yaml reads from it.
export function parseStarter(text, load) {
  const lines = text.replace(/\r\n?/g, '\n').split('\n');
  const open = lines.findIndex((l) => l.trim() === '---');
  const close = lines.findIndex((l, i) => i > open && l.trim() === '---');
  const body = lines.slice(open + 1, close === -1 ? undefined : close);
  const out = { intro: '', hints: {}, notes: [], keys: [], values: {} };
  try { out.values = load(body.join('\n')) || {}; } catch { /* a starter that doesn't read is shown without values */ }
  let block = [];
  let header = true;
  for (const line of body) {
    if (line.startsWith('#')) { block.push(line.replace(/^# ?/, '')); continue; }
    if (!line.trim()) {
      if (block.length) {
        if (header) out.intro = introOf(block);
        else out.notes.push(tidy(block.join(' ')));
      }
      block = [];
      header = false;
      continue;
    }
    const m = line.match(/^([A-Za-z_][\w-]*):(.*)$/);
    if (m) {
      header = false;
      out.keys.push(m[1]);
      const inline = (m[2].match(/\s#\s*(.*)$/) || [])[1];
      out.hints[m[1]] = describe(block, inline);
      block = [];
    }
  }
  return out;
}

// The header's first paragraph, from "It becomes…": what the post turns into.
function introOf(block) {
  const end = block.findIndex((l) => !l.trim());
  const first = (end === -1 ? block : block.slice(0, end)).join(' ');
  const at = first.indexOf('It becomes');
  return tidy(at === -1 ? '' : first.slice(at));
}

// A field's comment: its prose, and a table of sub-fields ("  level   useful (…)").
function describe(block, inline) {
  const prose = [];
  const sub = {};
  let current = null;
  for (const line of block) {
    const row = line.match(/^\s{2,}([a-z][\w-]*)\s{2,}(\S.*)$/);
    const more = line.match(/^\s{6,}(\S.*)$/);
    if (row) { current = row[1]; sub[current] = row[2]; } else if (more && current) sub[current] += ` ${more[1]}`;
    else { current = null; prose.push(line); }
  }
  for (const k of Object.keys(sub)) sub[k] = tidy(sub[k]);
  const text = tidy([...prose, inline || ''].join(' '));
  return { text, sub };
}

// ---------- Which field is on which image ----------

// The fields shown on each image of a post, so a red image can point at what to change. Mirrors
// the slide templates (src/_includes/slides/): which slides each kind has, in order.
export function fieldsOnSlides(data) {
  const type = data.type;
  const list = (k) => (Array.isArray(data[k]) ? data[k] : []);
  const each = (k, sub) => list(k).map((_, i) => (sub ? `${k}.${i}.${sub}` : `${k}.${i}`));
  const filled = (v) => String(v ?? '').trim() !== '';
  const map = {};
  if (type === 'breakdown') {
    const lights = list('lights');
    map['feed-1'] = ['title', 'issue', 'subtitle', ...each('lights', 'level'), ...each('lights', 'text'), 'source'];
    lights.forEach((_, i) => { map[`feed-${i + 2}`] = [`lights.${i}.level`, `lights.${i}.text`, `lights.${i}.detail`]; });
    let n = lights.length + 2;
    if (filled(data.means)) map[`feed-${n++}`] = ['means'];
    if (filled(data.take)) map[`feed-${n++}`] = ['take'];
    map[`feed-${n}`] = ['source'];
    map.story = ['title', ...each('lights', 'level'), ...each('lights', 'text')];
  } else if (type === 'translation') {
    const points = typeof data.points === 'string' ? [data.points] : list('points');
    map['feed-1'] = ['jargon', 'meaning', 'source'];
    let n = 2;
    if (points.length) map[`feed-${n++}`] = ['points', ...points.map((_, i) => `points.${i}`)];
    if (filled(data.next)) map[`feed-${n++}`] = ['next'];
    if (n > 2) map[`feed-${n}`] = ['source'];
    map.story = ['jargon', 'meaning'];
  } else if (type === 'howto') {
    const steps = list('steps');
    const items = list('checklist');
    map['feed-1'] = ['headline', 'text', 'issue', 'steps', 'source'];
    steps.forEach((_, i) => {
      map[`feed-${i + 2}`] = [`steps.${i}.title`, `steps.${i}.text`, `steps.${i}.jargon`];
      if (i === steps.length - 1 && !items.length) map[`feed-${i + 2}`].push('source');
    });
    if (items.length) map[`feed-${steps.length + 2}`] = ['checklist', ...items.map((_, i) => `checklist.${i}`), 'source'];
    map.story = ['headline', 'text'];
  } else if (type === 'hottake') {
    map['feed-1'] = ['quote'];
    map.story = ['quote'];
  } else {
    map['feed-1'] = ['headline', 'text', ...(type === 'tip' ? ['source'] : [])];
    map.story = ['headline', 'text'];
  }
  return map;
}

// A template's "Fix this" message (slides.njk, breakdown.njk, …) in the form's words, and the
// field it's about: { path, text } (path is null when no one field is). `slide` is the image's
// id, for messages that don't number the item ("This light has no text" on feed-3 is light 2).
// A message it doesn't know is shown as the template says it.
export function explainProblem(message, slide, data) {
  const type = data.type;
  const label = (key) => ((FIELDS[type] || []).find((f) => f.key === key) || { label: key }).label;
  const fill = (key, more = '') => ({ path: key, text: `Fill in “${label(key)}”${more}.` });
  const light = Number(String(slide).replace('feed-', '')) - 1;
  // A light or step with nothing in it: fill it in, or (if the post can do without it) remove it,
  // so a source with two changes isn't pushed to a third.
  const items = (key) => (Array.isArray(data[key]) ? data[key] : []);
  const empty = (key, i, subs, name) => {
    const item = items(key)[i];
    if (subs.some((k) => String((item && item[k]) ?? '').trim() !== '')) return null;
    const min = ((FIELDS[type] || []).find((f) => f.key === key) || {}).min || 0;
    return { path: `${key}.${i}.${subs[0]}`, text: `${name} ${i + 1} is empty: fill it in${items(key).length > min ? ' or remove it' : ''}.` };
  };
  const emptyLight = (i) => empty('lights', i, ['text', 'detail'], 'Light');
  const rules = [
    [/^No title/, () => fill('title')],
    [/^No topic/, () => ({ path: 'category', text: 'Pick a topic.' })],
    [/^Unknown topic '(.*)'/, (m) => ({ path: 'category', text: `Pick a topic: “${m[1]}” isn’t one of the website’s.` })],
    [/^Unknown type/, () => ({ path: 'type', text: 'Pick the kind of post.' })],
    [/^Unknown Sam '(.*)'/, (m) => ({ path: 'sam', text: `Pick a Sam: there’s no Sam called “${m[1]}”.` })],
    [/^Unknown design '(.*)'/, (m) => ({ path: 'design', text: `Pick a design: there’s no design called “${m[1]}”.` })],
    [/^No source/, () => fill('source', ', so a reader can check it')],
    [/^Issue '/, () => ({ path: 'issue', text: 'The issue number can only be digits (or leave it empty).' })],
    [/^No lights/, () => ({ path: 'lights', text: 'Add a light.' })],
    [/^More than three lights/, () => ({ path: 'lights', text: 'Three lights at most: remove one.' })],
    [/^Light (\d+) has no text/, (m) => emptyLight(m[1] - 1) || ({ path: `lights.${m[1] - 1}.text`, text: `Light ${m[1]}: fill in “The change”.` })],
    [/^Light (\d+):/, (m) => ({ path: `lights.${m[1] - 1}.level`, text: `Light ${m[1]}: pick which light it is.` })],
    [/^This light has no text/, () => emptyLight(light - 1) || ({ path: `lights.${light - 1}.text`, text: `Light ${light}: fill in “The change”.` })],
    [/^(?:Unknown level|No level)/, () => ({ path: `lights.${light - 1}.level`, text: `Light ${light}: pick which light it is.` })],
    [/^No headline/, () => fill('headline')],
    [/^No steps/, () => ({ path: 'steps', text: 'Add a step.' })],
    [/^(\d+) steps:/, (m) => ({ path: 'steps', text: `Eight steps at most: remove ${m[1] - 8}.` })],
    [/^Step (\d+) has no title/, (m) => empty('steps', m[1] - 1, ['title', 'text', 'jargon'], 'Step') || ({ path: `steps.${m[1] - 1}.title`, text: `Step ${m[1]}: fill in “The step”.` })],
    [/^(\d+) checklist items/, (m) => ({ path: 'checklist', text: `Six checklist items at most: remove ${m[1] - 6}.` })],
    [/^Checklist item (\d+) is empty/, (m) => ({ path: `checklist.${m[1] - 1}`, text: `Checklist item ${m[1]} is empty: fill it in or remove it.` })],
    [/^No jargon/, () => fill('jargon', ': the exact words from the source')],
    [/^No meaning/, () => fill('meaning')],
    [/^Points should be a list/, () => ({ path: 'points', text: 'Put each point in its own box.' })],
    [/^Only one point/, () => ({ path: 'points', text: 'Add another point, or remove this one: the slide takes two to four.' })],
    [/^(\d+) points:/, (m) => ({ path: 'points', text: `Four points at most: remove ${m[1] - 4}.` })],
    [/^Point (\d+) is empty/, (m) => ({ path: `points.${m[1] - 1}`, text: `Point ${m[1]} is empty: fill it in or remove it.` })],
    [/^No quote/, () => fill('quote')],
  ];
  for (const [re, f] of rules) {
    const m = message.match(re);
    if (m) return f(m);
  }
  return { path: null, text: /[.!?]$/.test(message) ? message : `${message}.` };
}
