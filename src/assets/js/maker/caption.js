// The caption checks: CLAUDE.md's caption rules as gentle notes (they don't stop anything), and
// the one thing scripts/export-posts.mjs refuses, a real post's caption with [brackets] still
// in it (the maker refuses it too).
import { chars } from '../slide-filters.js';
import { PLACEHOLDER } from '../slide-check.js';

const TOPIC_TAGS = { disability: '#Disability', ageing: '#AgedCare', 'mental-health': '#MentalHealth' };
const LIGHTS = new Set(['🟢', '🟡', '🔴']);
// Letter-like symbols that are emoji to Unicode but ordinary text in a caption.
const TEXT_SYMBOLS = new Set(['©', '®', '™']);

export const topicTag = (category) => TOPIC_TAGS[category] || '';

// The caption as it's saved: no space at either end, one line break at the end (the way the
// website's posts have it, and caption.txt in the downloads).
export const tidyCaption = (s) => {
  const t = String(s ?? '').replace(/\r\n?/g, '\n').trim();
  return t ? `${t}\n` : '';
};

// { stops: [...], notes: [...] } for a caption of a post of this type and topic.
export function captionNotes(caption, { type, category, sample }) {
  const text = String(caption ?? '').replace(/\r\n?/g, '\n').trim();
  const stops = [];
  const notes = [];
  if (!text) {
    notes.push('No caption yet. It goes under the images when you post them.');
    return { stops, notes };
  }
  if (!sample && PLACEHOLDER.test(text)) stops.push('The caption still has [square brackets] in it: replace them with your words.');

  const first = text.split('\n')[0];
  const n = chars(first);
  if (n >= 125) notes.push(`The first line is ${n} characters. People see about the first 125 before “more”, so the hook works best under that.`);

  const lines = text.split('\n').map((l) => l.trim());
  const hasSource = lines.some((l) => /^Source:\s*\S/.test(l));
  const hasGeneral = lines.some((l) => /General information, not advice for your situation\./.test(l));
  if (!hasSource && !(hasGeneral && (type === 'hottake' || type === 'realtalk'))) {
    notes.push('There’s no “Source: …” line. End with: Source: the source. General information, not advice for your situation.' +
      (type === 'hottake' || type === 'realtalk' ? ' (If the post states no facts, just: General information, not advice for your situation.)' : ''));
  } else if (!hasGeneral) {
    notes.push('Add “General information, not advice for your situation.” after the source.');
  }

  const emoji = [...new Set(text.match(/\p{Extended_Pictographic}/gu) || [])]
    .filter((e) => !TEXT_SYMBOLS.has(e) && !(type === 'breakdown' && LIGHTS.has(e)));
  if (emoji.length) {
    notes.push(`Leave out emoji (${emoji.slice(0, 5).join(' ')}). The one exception is the 🟢 🟡 🔴 lights in an update post.`);
  }

  const tags = text.match(/#[\p{L}\p{N}_]+/gu) || [];
  const has = (tag) => tags.some((t) => t.toLowerCase() === tag.toLowerCase());
  const want = topicTag(category);
  const missing = ['#Carers', want].filter((t) => t && !has(t));
  if (missing.length) notes.push(`Add ${missing.join(' and ')} to the hashtags.`);
  if (tags.length > 3) notes.push(`That’s ${tags.length} hashtags. Keep to #Carers, the topic’s tag${want ? ` (${want})` : ''} and at most one more.`);
  return { stops, notes };
}
