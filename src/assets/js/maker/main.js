// The post maker (/maker/): make a post's Instagram images in the browser, then send the post's
// file to whoever puts it on the website. The images are drawn by the website's own slide
// templates (precompiled into /maker/slide-templates.js by src/maker/slide-templates.11ty.js)
// with its own filters (slide-filters.js) and styles, checked with the post studio's red checks
// (slide-check.js) and made at real size (images.js). Nothing leaves the browser: the draft is
// kept in this browser's storage.
import * as slideFilters from '../slide-filters.js';
import { checkSlide, PLACEHOLDER } from '../slide-check.js';
import { load } from '../../vendor/js-yaml.js';
import { FIELDS, OWN_PLACE, parseStarter, fieldsOnSlides, explainProblem, levelLabel } from './fields.js';
import { readPost, writePost, PostFileError, slugify, cleanShort, sydneyToday } from './post-file.js';
import { captionNotes, tidyCaption, topicTag } from './caption.js';
import { makeImages, missingFonts, zipFiles, canShareFiles } from './images.js';

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
// Scrolling glides, unless the browser is set to reduce motion.
const glide = () => (matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth');
const DATA = JSON.parse($('#maker-data').textContent);
const { samMoods, charLimits } = DATA;
// The global data the slide templates use (categories, samMoods…), from /maker/slide-templates.js.
const GLOBALS = window.slideGlobals || {};
const STARTERS = Object.fromEntries(DATA.starters.map((s) => [s.type, parseStarter(s.text, load)]));
const PUBLISHED = DATA.posts;
const STORE = 'sandwich-carer-post-maker';

// The slide templates, run as Eleventy runs them: autoescaping on, the website's filters.
const nunjucks = window.nunjucks;
const env = new nunjucks.Environment(new nunjucks.PrecompiledLoader(window.nunjucksPrecompiled || {}), { autoescape: true });
for (const [name, fn] of Object.entries(slideFilters)) if (typeof fn === 'function') env.addFilter(name, fn);

const str = (v) => (v === undefined || v === null ? '' : String(v));
const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v) && !(v instanceof Date);
const allFieldKeys = new Set([...OWN_PLACE, ...Object.values(FIELDS).flat().map((f) => f.key),
  ...Object.values(STARTERS).flatMap((s) => s.keys)]);

// ---------- State ----------

// A new post. dateLine: the post's file has its date written in (a post that came with one keeps
// it); a new one leaves date: empty, as the starters do. day: that line's date when it isn't the
// file name's (the website goes by the line), kept until she picks a day. origin: the website's
// post this one replaces ({ key, title }), if any. touched: the boxes and pickers she has filled
// in and left; tried: she has pressed "Make the images" (or opened a post). Until then an empty
// box is "still to fill in", not red.
const blank = () => ({
  data: { title: '', category: '', type: '', sam: '', design: 'classic', caption: '', url: '', sample: false },
  date: sydneyToday(), dateLine: false, day: '', short: '', shortTouched: false, captionTouched: false, origin: null,
  touched: [], tried: false,
});
let state = blank();
let version = 0;
const touch = (path) => { if (path && !state.touched.includes(path)) state.touched.push(path); };
// A problem with this box shows red: she's been there, or pressed "Make the images".
const shown = (path) => state.tried || !path || state.touched.includes(path);

const getPath = (obj, path) => path.split('.').reduce((o, k) => (o == null ? undefined : o[k]), obj);
function setPath(obj, path, value) {
  const keys = path.split('.');
  let o = obj;
  keys.slice(0, -1).forEach((k, i) => { if (o[k] == null) o[k] = /^\d+$/.test(keys[i + 1]) ? [] : {}; o = o[k]; });
  o[keys.at(-1)] = value;
}

const fieldsOf = (type) => {
  const known = FIELDS[type] || [];
  const starter = STARTERS[type];
  // A field the starter has that the form doesn't know yet: a plain text box.
  const extra = (starter ? starter.keys : []).filter((k) => !OWN_PLACE.has(k) && !known.some((f) => f.key === k))
    .map((key) => ({ key, label: key.replace(/[-_]/g, ' ').replace(/^./, (c) => c.toUpperCase()), kind: 'long', extra: true }));
  return [...known, ...extra];
};
const limitKey = (f, parent) => (parent ? `${parent.key}[].${f.key}` : f.kind === 'list' ? `${f.key}[]` : f.key);

// The post as the website will read it: what's drawn, and what goes in the post file.
function postData() {
  const d = state.data;
  const type = d.type;
  const out = { title: str(d.title).trim() };
  if (str(d.category)) out.category = d.category;
  out.type = type;
  if (str(d.sam)) out.sam = d.sam;
  if (str(d.design)) out.design = d.design;
  for (const f of fieldsOf(type)) {
    const v = d[f.key];
    if (f.kind === 'group') {
      const items = Array.isArray(v) ? v : [];
      if (!items.length) continue;
      out[f.key] = items.map((item) => {
        const o = {};
        for (const sf of f.fields) {
          const x = str(isObj(item) ? item[sf.key] : '').trim();
          if (x || sf.required) o[sf.key] = x;
        }
        if (isObj(item)) for (const [k, x] of Object.entries(item)) if (!(k in o) && !f.fields.some((sf) => sf.key === k)) o[k] = x;
        return o;
      });
    } else if (f.kind === 'list') {
      const items = Array.isArray(v) ? v : (str(v).trim() ? [v] : []);
      if (items.length) out[f.key] = items.map((x) => str(x).trim());
    } else if (typeof v === 'number') {
      out[f.key] = v;
    } else if (str(v).trim() || f.required) {
      out[f.key] = str(v).trim();
    }
  }
  // Fields no kind of post has (from a pasted file): kept as they were.
  for (const [k, v] of Object.entries(d)) if (!allFieldKeys.has(k) && v !== undefined) out[k] = v;
  const caption = tidyCaption(d.caption);
  if (caption) out.caption = caption;
  out.url = str(d.url).trim();
  out.sample = !!d.sample;
  return out;
}

const fileKey = () => `${state.date}-${state.short || 'new-post'}`;
const fileOk = () => /^\d{4}-\d{2}-\d{2}$/.test(state.date) && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(state.short);

function postOrder(type) {
  const keys = [...((STARTERS[type] && STARTERS[type].keys) || ['title', 'date', 'category', 'type', 'sam', 'caption', 'url', 'sample'])];
  if (!keys.includes('design')) keys.splice((keys.indexOf('sam') + 1) || (keys.indexOf('type') + 1), 0, 'design');
  return keys;
}
// The file's name goes in as its first line (# 2026-11-03-plan-review-tips.md, which the website
// skips), so a copy pasted into an email, or renamed on the way, still opens as this post.
const postFile = () => writePost(postData(), postOrder(state.data.type),
  { date: state.dateLine ? state.day || state.date : '', name: fileOk() ? fileKey() : '' });

function renderContext() {
  const data = postData();
  return { ...GLOBALS, post: { data: { ...GLOBALS, ...data }, inputPath: `./src/posts/${fileKey()}.md` } };
}

// ---------- Draft, kept in this browser ----------

const saved = $('#mk-saved');
const say = (el, text) => { if (el.textContent !== text) el.textContent = text; };
let saveTimer = 0;
let savePending = false;
function saveNow() {
  clearTimeout(saveTimer);
  savePending = false;
  try {
    localStorage.setItem(STORE, JSON.stringify({ v: 1, ...state, savedAt: Date.now() }));
    say(saved, 'Your post is saved in this browser as you go, so you can close the page and come back to it.');
  } catch {
    say(saved, 'This browser won’t keep your post (it may be in private mode): download the post file (step 6) to keep your work.');
  }
}
function save() {
  clearTimeout(saveTimer);
  savePending = true;
  saveTimer = setTimeout(saveNow, 400);
}
// Closing the page, reloading it or switching to another app keeps the last few words too.
addEventListener('pagehide', () => { if (savePending) saveNow(); });
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden' && savePending) saveNow(); });
function restore() {
  try {
    const s = JSON.parse(localStorage.getItem(STORE) || 'null');
    if (!s || s.v !== 1 || !isObj(s.data)) return null;
    return { ...blank(), ...s, data: { ...blank().data, ...s.data }, touched: Array.isArray(s.touched) ? s.touched : [] };
  } catch { return null; }
}
const hasContent = () => {
  const d = state.data;
  return !!(str(d.title).trim() || state.captionTouched || fieldsOf(d.type).some((f) => {
    const v = d[f.key];
    return Array.isArray(v) ? v.some((x) => (isObj(x) ? Object.entries(x).some(([k, y]) => k !== 'level' && str(y).trim()) : str(x).trim())) : str(v).trim();
  }));
};

// ---------- Starting ----------

// What a new post of this kind starts with: the starter's lists (lights, steps) with its levels
// but none of its [placeholders], and its caption with the topic's hashtag.
function starterLists(type) {
  const values = (STARTERS[type] && STARTERS[type].values) || {};
  const out = {};
  for (const f of fieldsOf(type)) {
    if (f.kind !== 'group' || !(f.min > 0)) continue;
    const items = Array.isArray(values[f.key]) && values[f.key].length ? values[f.key] : [{}];
    out[f.key] = items.map((item) => Object.fromEntries(f.fields.map((sf) => {
      const v = str(isObj(item) ? item[sf.key] : '');
      return [sf.key, sf.kind === 'level' && !PLACEHOLDER.test(v) ? v : ''];
    })));
  }
  return out;
}
function captionStart() {
  const values = (STARTERS[state.data.type] && STARTERS[state.data.type].values) || {};
  const tag = topicTag(state.data.category);
  const caption = str(values.caption);
  return tag ? caption.replace(/#\[[^\]\n]*\]/, tag) : caption;
}

function setType(type) {
  state.data.type = type;
  for (const [k, v] of Object.entries(starterLists(type))) {
    if (!Array.isArray(state.data[k]) || !state.data[k].length) state.data[k] = v;
  }
  if (!state.captionTouched) state.data.caption = captionStart();
}

// A post read from a file or pasted: { data, date, short, dated } (post-file.js). It's a sample
// only if it says so (sample: true), or (from the website) when asked to keep its sample mark.
function loadPost({ data, date, short, dated, day }, { origin = null, sample = data.sample === true } = {}) {
  const s = blank();
  const d = { design: '', ...data };
  for (const k of ['title', 'category', 'type', 'sam', 'design', 'url']) if (k in d) d[k] = str(d[k]);
  for (const f of fieldsOf(d.type)) {
    if (f.kind === 'list' && d[f.key] != null && !Array.isArray(d[f.key])) d[f.key] = [d[f.key]];
    if (f.kind === 'group' && d[f.key] != null && !Array.isArray(d[f.key])) d[f.key] = [];
  }
  if (typeof d.caption !== 'string') d.caption = str(d.caption);
  s.data = { ...s.data, ...d, sample };
  s.date = date || sydneyToday();
  s.dateLine = !!dated;
  s.day = dated && day && day !== s.date ? day : '';
  s.short = short || slugify(s.data.title);
  s.shortTouched = !!short;
  s.captionTouched = true;
  s.tried = true;
  s.origin = origin;
  if (!origin) {
    // The website's post with this file name, or (pasted with no file name) this date and name:
    // this one replaces it, so it keeps that file name.
    const same = PUBLISHED.find((p) => p.key === `${s.date}-${s.short}`)
      || (!short && PUBLISHED.find((p) => p.key.startsWith(`${s.date}-`) && p.title === s.data.title));
    if (same) {
      s.origin = { key: same.key, title: same.title };
      s.short = same.key.slice(11);
      s.shortTouched = true;
    }
  }
  state = s;
  renderAll();
  return s;
}

function startPublished(key, { keepSample = false } = {}) {
  const p = PUBLISHED.find((x) => x.key === key);
  if (!p) throw new PostFileError('That post isn’t on the website any more.');
  const read = readPost(p.text, `${p.key}.md`);
  return loadPost(read, { origin: { key: p.key, title: p.title }, sample: keepSample ? p.sample : false });
}

const dialog = $('#mk-confirm');
function confirmFirst(message, ok) {
  if (!hasContent()) return Promise.resolve(true);
  return new Promise((resolve) => {
    $('#mk-confirm-text').textContent = message;
    $('#mk-confirm-ok').textContent = ok;
    dialog.returnValue = '';
    dialog.addEventListener('close', () => resolve(dialog.returnValue === 'ok'), { once: true });
    dialog.showModal();
  });
}
const REPLACE = 'This replaces the post you’re working on, and it can’t be undone. To keep that one, download its post file first (step 6).';

const startError = $('#mk-start-error');
function showStartError(e) {
  startError.textContent = e instanceof PostFileError ? e.message : 'That didn’t work. Check it’s a post file, and try again.';
  startError.hidden = false;
  if (!(e instanceof PostFileError)) console.error(e);
}
const startedNote = $('#mk-started');
// A post that came without its day and file name (only the post's box copied, or its words pasted
// out of an email) gets today and a name made from its own: said plainly, with the two boxes linked.
const UNNAMED = 'but it didn’t say which day it goes up or what its file is called, so it’s set for today, with a file name made from the post’s name.';
function started(message, where = '#fill', { unnamed = false } = {}) {
  startError.hidden = true;
  $$('.mk-panel').forEach((p) => { p.hidden = true; });
  $$('[aria-controls^="mk-panel-"]').forEach((b) => b.setAttribute('aria-expanded', 'false'));
  startedNote.textContent = message;
  startedNote.className = unnamed ? 'mk-warn' : 'mk-note';
  if (unnamed) startedNote.insertAdjacentHTML('beforeend', ' Check <a href="#f-date" data-focus="date">“The day it goes up”</a> and <a href="#f-short" data-focus="short">“Short name for the file”</a> at the end of step 2.');
  startedNote.hidden = !message;
  $(where).scrollIntoView({ behavior: glide(), block: 'start' });
}

document.addEventListener('click', async (e) => {
  const btn = e.target.closest('[data-start]');
  if (!btn) return;
  const what = btn.dataset.start;
  if (what === 'new') {
    if (!(await confirmFirst('Start a new post? ' + REPLACE, 'Start a new post'))) return;
    state = blank();
    renderAll();
    started('', '#pick-type');
    $('input[name="type"]').focus({ preventScroll: true });
  } else if (what === 'paste' || what === 'published') {
    const panel = $(`#mk-panel-${what}`);
    const open = panel.hidden;
    $$('.mk-panel').forEach((p) => { p.hidden = true; });
    $$('[aria-controls^="mk-panel-"]').forEach((b) => b.setAttribute('aria-expanded', 'false'));
    panel.hidden = !open;
    btn.setAttribute('aria-expanded', String(open));
    if (open) {
      $('textarea, select', panel).focus({ preventScroll: true });
      // All of it in view, its button too: on a phone, clear of the bar at the bottom.
      panel.scrollIntoView({ behavior: glide(), block: 'nearest' });
    }
  } else if (what === 'paste-go') {
    const text = $('#mk-paste-text').value;
    if (!text.trim()) { showStartError(new PostFileError('Paste the post into the box first.')); return; }
    try {
      const read = readPost(text);
      if (!(await confirmFirst(REPLACE, 'Use the pasted post'))) return;
      loadPost(read);
      $('#mk-paste-text').value = '';
      const unnamed = !read.date && !state.origin;
      started(state.origin ? `Pasted. It’s the website’s “${state.origin.title}”, so it keeps that post’s file name and replaces it.`
        : unnamed ? `Pasted, ${UNNAMED}` : 'Pasted. Check the images, then download them.', '#fill', { unnamed });
    } catch (err) { showStartError(err); }
  } else if (what === 'published-go') {
    try {
      if (!(await confirmFirst(REPLACE, 'Start from this post'))) return;
      const p = startPublished($('#mk-published-list').value);
      started(`A copy of “${p.origin.title}”. It keeps that post’s file name, so it replaces the website’s copy.${PUBLISHED.find((x) => x.key === p.origin.key).sample ? ' It’s a real post now, not a sample: the “Sample” ribbon comes off, and anything in [square brackets] needs your words.' : ''}`);
    } catch (err) { showStartError(err); }
  }
});

$('#mk-open').addEventListener('change', async (e) => {
  const file = e.target.files && e.target.files[0];
  e.target.value = '';
  if (!file) return;
  try {
    const read = readPost(await file.text(), file.name);
    if (!(await confirmFirst(REPLACE, 'Open this post'))) return;
    loadPost(read);
    const unnamed = !read.date && !state.origin;
    started(state.origin ? `Opened ${file.name}: the website’s “${state.origin.title}”, which this replaces.`
      : unnamed ? `Opened ${file.name}, ${UNNAMED}` : `Opened ${file.name}.`, '#fill', { unnamed });
  } catch (err) { showStartError(err); }
});

// ---------- The pickers (kind, topic, design, Sam) ----------

function renderPickers() {
  const d = state.data;
  $$('input[name="type"]').forEach((r) => { r.checked = r.value === d.type; });
  $$('input[name="category"]').forEach((r) => { r.checked = r.value === d.category; });
  const design = str(d.design).toLowerCase() || 'classic';
  $$('input[name="design"]').forEach((r) => { r.checked = r.value === design; });
  $$('input[name="sam"]').forEach((r) => { r.checked = r.value === str(d.sam); });
  // A Sam or design the website doesn't know (from a pasted file) leaves every choice unpicked,
  // and the images say what to fix.
  const usual = samMoods.defaults[d.type];
  const mood = samMoods.moods[usual];
  $('#mk-usual-name').textContent = d.type ? (mood ? mood.name : 'No Sam') : 'Pick a kind first';
  const use = $('#mk-usual-sam use');
  if (mood) use.setAttribute('href', `#${mood.symbol}`); else use.removeAttribute('href');
  $('#mk-usual-sam').classList.toggle('mk-sam-empty', !mood);
}

document.addEventListener('change', (e) => {
  const r = e.target;
  if (r.dataset && r.dataset.path) {
    // She's filled in a box and left it (or picked a light): from now on, if it's wrong it's red.
    touch(r.dataset.path);
    showChecks();
    showCaption();
    save();
    return;
  }
  if (r.type !== 'radio' || !['type', 'category', 'design', 'sam'].includes(r.name)) return;
  touch(r.name);
  if (r.name === 'type') {
    setType(r.value);
    renderForm();
  } else {
    state.data[r.name] = r.value;
    if (r.name === 'category' && !state.captionTouched) {
      state.data.caption = captionStart();
      $('#f-caption').value = state.data.caption;
    }
  }
  renderPickers();
  changed();
});

// ---------- The form ----------

const fieldsBox = $('#mk-fields');
const esc = (s) => str(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const idOf = (path) => `f-${path.replace(/\./g, '-')}`;
const hintOf = (key, sub) => {
  const h = STARTERS[state.data.type] && STARTERS[state.data.type].hints[key];
  return h ? (sub ? h.sub[sub] || '' : h.text) : '';
};

function inputHtml(f, path, value, parent) {
  const id = idOf(path);
  const key = f.limitKey || limitKey(f, parent);
  const lim = slideFilters.limitFor(state.data, charLimits, key);
  const described = `${id}-hint ${id}-count ${id}-problem`;
  const attrs = `id="${id}" data-path="${path}" aria-describedby="${described}"${lim ? ` data-limit-key="${key}"` : ''}`;
  if (f.kind === 'level') {
    const v = str(value);
    const options = [['', 'Pick one'], ['useful', 'Useful'], ['watch', 'Watch'], ['buried', 'Buried']];
    if (v && !options.some(([k]) => k === v)) options.push([v, v]);
    return `<select ${attrs}>${options.map(([k, label]) => `<option value="${esc(k)}"${k === v ? ' selected' : ''}>${esc(label)}</option>`).join('')}</select>`;
  }
  if (f.kind === 'long') {
    const rows = lim && lim > 100 ? 4 : lim && lim > 50 ? 3 : 2;
    return `<textarea ${attrs} rows="${rows}">${esc(value)}</textarea>`;
  }
  if (f.kind === 'issue') return `<input ${attrs} inputmode="numeric" autocomplete="off" value="${esc(value)}">`;
  return `<input ${attrs} autocomplete="off" value="${esc(value)}">`;
}

function fieldHtml(f, path, value, { label, hint, parent, item } = {}) {
  const id = idOf(path);
  const name = label || (typeof f.label === 'function' ? f.label(item || {}) : f.label);
  return `<div class="mk-field" data-field-path="${path}">
    <div class="mk-label-row"><label for="${id}">${esc(name)}${f.required ? '' : ' <span class="mk-opt">(optional)</span>'}</label><span class="mk-count" id="${id}-count"></span></div>
    ${hint ? `<p class="mk-hint" id="${id}-hint">${esc(hint)}</p>` : `<span id="${id}-hint" hidden></span>`}
    ${inputHtml(f, path, value, parent)}
    <p class="mk-problem" id="${id}-problem" hidden></p>
  </div>`;
}

function itemTools(f, i, n) {
  const what = `${f.item.toLowerCase()} ${i + 1}`;
  return `<div class="mk-tools">
    <button type="button" class="mk-tool" data-move="${f.key}.${i}" data-by="-1" aria-label="Move ${what} up"${i === 0 ? ' disabled' : ''}><span aria-hidden="true">↑</span></button>
    <button type="button" class="mk-tool" data-move="${f.key}.${i}" data-by="1" aria-label="Move ${what} down"${i === n - 1 ? ' disabled' : ''}><span aria-hidden="true">↓</span></button>
    <button type="button" class="mk-tool mk-remove" data-remove="${f.key}.${i}" aria-label="Remove ${what}"${n <= (f.min || 0) ? ' disabled' : ''}>Remove</button>
  </div>`;
}

function groupHtml(f) {
  const items = Array.isArray(state.data[f.key]) ? state.data[f.key] : [];
  const h = STARTERS[state.data.type] && STARTERS[state.data.type].hints[f.key];
  const count = f.max ? `${items.length} of up to ${f.max}` : `${items.length}`;
  const rows = items.map((item, i) => {
    const path = `${f.key}.${i}`;
    const inner = f.kind === 'group'
      ? f.fields.map((sf) => fieldHtml(sf, `${path}.${sf.key}`, isObj(item) ? item[sf.key] : '', { hint: i === 0 && h ? h.sub[sf.key] : '', parent: f, item: isObj(item) ? item : {} })).join('')
      : fieldHtml({ ...f, kind: 'long', required: true, limitKey: `${f.key}[]` }, path, item, { label: `${f.item} ${i + 1}` });
    return `<li class="mk-item" data-item="${path}">
      <div class="mk-item-head"><span class="mk-item-name">${esc(f.item)} ${i + 1}</span>${itemTools(f, i, items.length)}</div>
      ${inner}
    </li>`;
  }).join('');
  return `<fieldset class="mk-group" data-field-path="${f.key}">
    <legend>${esc(f.label)}${f.min ? '' : ' <span class="mk-opt">(optional)</span>'} <span class="mk-group-count">${count}</span></legend>
    ${h && h.text ? `<p class="mk-hint">${esc(h.text)}</p>` : ''}
    <ol class="mk-items">${rows}</ol>
    <button type="button" class="btn btn-secondary btn-sm mk-add" data-add="${f.key}"${f.max && items.length >= f.max ? ' disabled' : ''}>${esc(f.add)}</button>
    <p class="mk-problem" id="${idOf(f.key)}-problem" hidden></p>
  </fieldset>`;
}

function renderForm() {
  const type = state.data.type;
  const starter = STARTERS[type];
  $('#mk-intro').textContent = type ? (starter && starter.intro) || '' : '';
  $('#mk-fill-empty').hidden = !!type;
  $('#mk-fill-body').hidden = !type;
  // The pieces shown outside the list: its date, file name, link and caption (set even with no
  // kind picked, so "Start a new post" clears the last post's).
  $('#f-date').value = state.day || state.date;
  $('#f-short').value = state.short;
  $('#f-url').value = str(state.data.url);
  $('#f-url-hint').textContent = hintOf('url') ? `${hintOf('url').replace(/^./, (c) => c.toUpperCase())}.` : '';
  $('#f-caption').value = str(state.data.caption);
  $('#f-caption-hint').textContent = hintOf('caption');
  const note = starter && starter.notes.find((n) => /source/i.test(n));
  $('#mk-caption-note').textContent = note || '';
  $('#mk-caption-note').hidden = !note;
  if (!type) { fieldsBox.innerHTML = ''; return; }
  fieldsBox.innerHTML = fieldsOf(type).map((f) => {
    if (f.kind === 'group' || f.kind === 'list') return groupHtml(f);
    const value = state.data[f.key];
    return fieldHtml(f, f.key, value, { hint: hintOf(f.key) });
  }).join('');
  $$('[data-path]', fieldsBox).forEach(updateCount);
}

function updateCount(el) {
  const out = $(`#${el.id}-count`);
  if (!out) return;
  const key = el.dataset.limitKey;
  if (!key) { out.textContent = ''; return; }
  const lim = slideFilters.limitFor(state.data, charLimits, key);
  const n = slideFilters.chars(el.value);
  out.textContent = `${n} / ${lim}`;
  out.classList.toggle('mk-over', n > lim);
  out.title = n > lim ? 'Longer than its limit: it may still fit, but check it doesn’t look crowded.' : '';
}

fieldsBox.addEventListener('click', (e) => {
  const add = e.target.closest('[data-add]');
  const move = e.target.closest('[data-move]');
  const remove = e.target.closest('[data-remove]');
  if (!add && !move && !remove) return;
  const f = fieldsOf(state.data.type).find((x) => x.key === (add ? add.dataset.add : (move || remove).dataset[move ? 'move' : 'remove'].split('.')[0]));
  if (!f) return;
  const items = Array.isArray(state.data[f.key]) ? [...state.data[f.key]] : [];
  let focus = null;
  if (add) {
    if (f.max && items.length >= f.max) return;
    items.push(f.kind === 'group' ? Object.fromEntries(f.fields.map((sf) => [sf.key, ''])) : '');
    focus = f.kind === 'group' ? `${f.key}.${items.length - 1}.${f.fields.find((sf) => sf.kind !== 'level').key}` : `${f.key}.${items.length - 1}`;
  } else if (move) {
    const i = Number(move.dataset.move.split('.')[1]);
    const j = i + Number(move.dataset.by);
    if (j < 0 || j >= items.length) return;
    [items[i], items[j]] = [items[j], items[i]];
    focus = { move: `${f.key}.${j}`, by: move.dataset.by };
  } else {
    const i = Number(remove.dataset.remove.split('.')[1]);
    if (items.length <= (f.min || 0)) return;
    items.splice(i, 1);
    focus = { add: f.key };
  }
  state.data[f.key] = items;
  renderForm();
  if (typeof focus === 'string') $(`#${idOf(focus)}`)?.focus();
  else if (focus && focus.move) {
    // The same arrow on the item's new place, or (at the top or bottom, where it's off) the other.
    const same = $(`[data-move="${focus.move}"][data-by="${focus.by}"]`);
    (same && !same.disabled ? same : $(`[data-item="${focus.move}"] .mk-tool:not(:disabled)`))?.focus();
  }
  else if (focus && focus.add) $(`[data-add="${focus.add}"]`)?.focus();
  changed();
});

document.addEventListener('input', (e) => {
  const el = e.target;
  if (el.id === 'mk-paste-text' || el.type === 'radio' || el.type === 'file') return;
  if (el.id === 'f-date') { state.date = el.value; state.day = ''; changed(); return; }
  if (el.id === 'f-short') {
    const clean = cleanShort(el.value);
    if (clean !== el.value) { const at = el.selectionStart - (el.value.length - clean.length); el.value = clean; el.setSelectionRange(at, at); }
    state.short = clean;
    state.shortTouched = !!clean;
    changed();
    return;
  }
  const path = el.dataset.path;
  if (!path) return;
  setPath(state.data, path, el.value);
  // The post's link isn't on the images, so images already made stay made.
  if (path === 'url') { showSend(); save(); return; }
  if (path === 'title' && !state.shortTouched) { state.short = slugify(el.value); $('#f-short').value = state.short; }
  if (path === 'caption') state.captionTouched = true;
  if (/\.level$/.test(path)) {
    // The detail's label follows the light ("Why it matters" for useful…).
    const label = $(`label[for="${idOf(path.replace(/level$/, 'detail'))}"]`);
    if (label) label.firstChild.textContent = levelLabel(el.value) || 'More about it';
  }
  updateCount(el);
  if (path === 'headline' && state.data.type === 'howto') updateCount($('#f-text') || el);
  changed();
});
$('#f-short').addEventListener('blur', (e) => { e.target.value = state.short = state.short.replace(/-+$/, ''); changed(); });

// ---------- See it: the images, live ----------

const preview = $('#mk-preview');
const statusBox = $('#mk-status');
const problemsBox = $('#mk-problems');
const todoBox = $('#mk-todo');
const dock = $('#mk-dock');
let lastCheck = [];
let renderTimer = 0;
// What the images still need: how many are red, how many things are still to fill in, and the
// first of them (named when she presses "Make the images" too soon).
let tally = { bad: 0, todo: 0, first: null };

function renderPreview() {
  const type = state.data.type;
  if (!type) {
    preview.innerHTML = '<p class="mk-empty">Pick the kind of post, and its images appear here.</p>';
    lastCheck = [];
    showChecks();
    return;
  }
  try {
    preview.innerHTML = env.render('slides/slides.njk', renderContext());
  } catch (err) {
    console.error(err);
    preview.innerHTML = '<p class="mk-empty">The images couldn’t be drawn. Reload the page; if it happens again, email the post file (step 6) to the person who looks after the website.</p>';
  }
  check();
}
function check() {
  lastCheck = $$('[data-slide]', preview).map(checkSlide);
  showChecks();
}
document.fonts.addEventListener('loadingdone', () => { if (state.data.type) check(); });

const imageName = (id) => (id === 'story' ? 'the Story image' : `image ${id.replace('feed-', '')}`);
const fieldName = (path) => {
  const parts = path.split('.');
  const pickers = { category: 'the topic', type: 'the kind of post', sam: 'Sam', design: 'the design' };
  if (pickers[path]) return pickers[path];
  const f = fieldsOf(state.data.type).find((x) => x.key === parts[0]);
  if (!f) return path;
  if (parts.length === 1) return f.label;
  const n = Number(parts[1]) + 1;
  if (parts.length === 2) return `${f.item} ${n}`;
  const sf = f.fields.find((x) => x.key === parts[2]);
  const item = (state.data[f.key] || [])[parts[1]] || {};
  return `${f.item} ${n}: ${sf ? (typeof sf.label === 'function' ? sf.label(item) : sf.label).toLowerCase() : parts[2]}`;
};
const fieldTarget = (path) => {
  if (['category', 'type', 'sam', 'design'].includes(path)) return $(`input[name="${path}"]`);
  return $(`#${idOf(path)}`) || $(`[data-field-path="${path}"] input, [data-field-path="${path}"] textarea, [data-field-path="${path}"] select, [data-field-path="${path}"] button`);
};
const fieldBox = (path) => (['category', 'type', 'sam', 'design'].includes(path) ? $(`#pick-${path}`) : $(`[data-field-path="${path}"]`));

function markField(path, message) {
  const box = fieldBox(path);
  if (!box) return false;
  box.classList.add('mk-bad');
  const p = $(`#${idOf(path)}-problem`) || $('.mk-problem', box);
  if (p) {
    p.hidden = false;
    if (!p.textContent.includes(message)) p.textContent = p.textContent ? `${p.textContent} ${message}` : message;
  }
  return true;
}

function linkTo(path) {
  return `<a href="#${idOf(path)}" data-focus="${esc(path)}">${esc(fieldName(path))}</a>`;
}

// Fields longer than their limits: [{ path, n, lim }].
function overFields(data) {
  const out = [];
  const test = (path, key, v) => {
    const lim = slideFilters.limitFor(data, charLimits, key);
    const n = slideFilters.chars(v);
    if (lim && n > lim) out.push({ path, n, lim });
  };
  for (const f of fieldsOf(data.type)) {
    const v = data[f.key];
    if (f.kind === 'group') (Array.isArray(v) ? v : []).forEach((item, i) => f.fields.forEach((sf) => test(`${f.key}.${i}.${sf.key}`, `${f.key}[].${sf.key}`, isObj(item) ? item[sf.key] : '')));
    else if (f.kind === 'list') (Array.isArray(v) ? v : []).forEach((item, i) => test(`${f.key}.${i}`, `${f.key}[]`, item));
    else test(f.key, f.key, v);
  }
  return out;
}

function showChecks() {
  // The caption's mark is showCaption's: only the form's and the pickers' are redone here.
  $$('#mk-fields .mk-bad, .mk-pick.mk-bad').forEach((b) => b.classList.remove('mk-bad'));
  $$('.mk-problem').forEach((p) => { p.hidden = true; p.textContent = ''; });
  const data = postData();
  const onSlide = fieldsOnSlides(data);
  const flagged = lastCheck.filter((r) => r.tooBig || r.problems.length);
  const order = (id) => lastCheck.findIndex((r) => r.id === id);
  const where = (ids) => (ids.length === lastCheck.length && ids.length > 1 ? 'Every image' : ids.map(imageName).join(', ').replace(/^./, (c) => c.toUpperCase()));
  // The boxes on an image that have words in them.
  const filledOn = (id) => (onSlide[id] || []).filter((p) => str(getPath(data, p)).trim() && !/\.level$/.test(p) && p !== 'issue');
  // An image with nothing typed on it that overflows only shows the template's "[… missing]"
  // words: it's still to fill in, not too long.
  const big = (r) => r.tooBig && !(r.problems.length && !filledOn(r.id).length);
  // Each image's messages in the form's words, then said once for every image that has them
  // ("Every image: Pick a topic."), each light and step under its own number.
  const groups = new Map();
  for (const r of flagged) for (const msg of r.problems.join(' · ').split(' · ').filter(Boolean)) {
    if (msg === 'fill in the [brackets]') {
      const paths = (onSlide[r.id] || []).filter((p) => PLACEHOLDER.test(str(getPath(data, p))));
      if (!groups.has('[]')) groups.set('[]', { brackets: true, paths: [], ids: [] });
      const g = groups.get('[]');
      g.ids.push(r.id);
      paths.forEach((p) => { if (!g.paths.includes(p)) g.paths.push(p); });
      continue;
    }
    const { path, text } = explainProblem(msg, r.id, data);
    const key = `${path}|${text}`;
    if (!groups.has(key)) groups.set(key, { path, text, ids: [] });
    if (!groups.get(key).ids.includes(r.id)) groups.get(key).ids.push(r.id);
  }
  const red = []; // real problems: too long, [brackets], or a box she's been to and left wrong
  const todo = []; // still to fill in
  for (const g of groups.values()) {
    if (g.brackets) {
      // Square brackets are always someone's words (a new post starts without any): red.
      g.paths.forEach((p) => markField(p, 'Replace the [square brackets] with your words.'));
      red.push({ order: order(g.ids[0]), ids: g.ids, path: g.paths[0] || null,
        text: `Replace the [square brackets]${g.paths.length ? ` in ${g.paths.map(fieldName).join(', ')}` : ''}.`,
        html: `replace the [square brackets]${g.paths.length ? ` in ${g.paths.map(linkTo).join(', ')}` : ''}.` });
      continue;
    }
    const item = { order: order(g.ids[0]), ids: g.ids, path: g.path, text: g.text,
      html: g.path ? `<a href="#${idOf(g.path)}" data-focus="${esc(g.path)}">${esc(g.text)}</a>` : esc(g.text) };
    if (shown(g.path)) {
      if (g.path) markField(g.path, g.text);
      red.push(item);
    } else todo.push(item);
  }
  const long = overFields(data).map((o) => o.path);
  for (const r of flagged.filter(big)) {
    const here = filledOn(r.id);
    const pick = here.some((p) => long.includes(p)) ? here.filter((p) => long.includes(p)) : here;
    pick.forEach((p) => markField(p, `Too long for ${imageName(r.id)}: cut some words.`));
    red.push({ order: order(r.id) + 0.5, ids: [r.id], path: pick[0] || null,
      text: `Too much text on ${imageName(r.id)}: cut some words${pick.length ? ` from ${pick.map(fieldName).join(', ')}` : ''}.`,
      html: `too much text. Cut some words from ${pick.length ? pick.map(linkTo).join(', ') : 'it'}.` });
  }
  red.sort((a, b) => a.order - b.order);
  todo.sort((a, b) => a.order - b.order);
  // One image named: a link that brings it into view (on a phone it can be off the end of the strip).
  const label = (ids) => (ids.length === 1 ? `<a href="#mk-preview" data-slide-to="${esc(ids[0])}">${esc(where(ids))}</a>` : esc(where(ids)));
  problemsBox.innerHTML = red.map((i) => `<li><b>${label(i.ids)}:</b> ${i.html}</li>`).join('');
  problemsBox.hidden = !red.length;
  $('#mk-todo-list').innerHTML = todo.map((i) => `<li>${i.html}</li>`).join('');
  todoBox.hidden = !todo.length;
  // An image with nothing but things still to fill in isn't outlined in red.
  const redIds = new Set(red.flatMap((i) => i.ids));
  const flaggedIds = new Set(flagged.map((r) => r.id));
  $$('[data-slide]', preview).forEach((el) => el.classList.toggle('mk-slide-todo', flaggedIds.has(el.dataset.slide) && !redIds.has(el.dataset.slide)));
  tally = { bad: redIds.size, todo: todo.length, first: red[0] || todo[0] || null };

  // Longer than its limit but still fitting: a warning, not red.
  const over = state.data.type ? overFields(data).filter((o) => !fieldBox(o.path)?.classList.contains('mk-bad')) : [];
  const overBox = $('#mk-over');
  overBox.hidden = !over.length;
  overBox.innerHTML = over.length ? `Longer than its limit, so check it doesn’t look crowded: ${over.map((o) => `${linkTo(o.path)} (${o.n} of ${o.lim})`).join(', ')}.` : '';
  showDownload();
}

// The line above the images (and, on a phone, the bar at the bottom): green only when "Make the
// images" would really work, caption included.
function showStatus() {
  const n = lastCheck.length;
  const images = `${n} image${n > 1 ? 's' : ''}`;
  const fresh = made && made.version === version;
  let text = '';
  let tone = '';
  let link = 'See the images';
  let href = '#see';
  if (!state.data.type) text = '';
  else if (fresh) { text = `${images} made: save them (step 5)`; tone = 'good'; link = 'Save them'; href = '#download'; }
  else if (tally.bad) { text = `${tally.bad} image${tally.bad > 1 ? 's' : ''} to fix`; tone = 'bad'; }
  else if (tally.todo) text = `${tally.todo} thing${tally.todo > 1 ? 's' : ''} still to fill in`;
  else if (captionStops().length) { text = 'Images all clear. The caption still has [square brackets] (step 4)'; tone = 'warn'; link = 'Go to the caption'; href = '#caption'; }
  else { text = `All clear: ${images}, ready to make.`; tone = 'good'; link = 'Make them'; href = '#download'; }
  if (statusBox.textContent !== text) statusBox.textContent = text;
  statusBox.dataset.tone = tone;
  say($('#mk-dock-text'), text);
  say($('#mk-dock-link'), link);
  dock.dataset.tone = tone;
  dock.setAttribute('href', href);
  dock.hidden = !state.data.type;
  zoom.hidden = !state.data.type;
}

document.addEventListener('click', (e) => {
  const a = e.target.closest('[data-slide-to]');
  if (!a) return;
  e.preventDefault();
  const slide = $(`[data-slide="${a.dataset.slideTo}"]`, preview);
  if (slide) slide.scrollIntoView({ behavior: glide(), block: 'nearest', inline: 'center' });
});

document.addEventListener('click', (e) => {
  const a = e.target.closest('[data-focus]');
  if (!a) return;
  e.preventDefault();
  const target = fieldTarget(a.dataset.focus);
  if (target) { target.focus({ preventScroll: true }); target.scrollIntoView({ behavior: glide(), block: 'center' }); }
});

const zoom = $('#mk-zoom');
zoom.addEventListener('click', () => {
  const big = !preview.classList.contains('mk-big');
  zoom.textContent = big ? 'Smaller images' : 'Bigger images';
  preview.classList.toggle('mk-big', big);
  fit();
});
// The slides keep their real size (so the checks measure what the images will be) and are
// shown scaled to fit the column.
function fit() {
  const w = preview.clientWidth - 8; // less its padding
  if (w <= 0) return;
  const big = preview.classList.contains('mk-big');
  const gap = 14;
  // A phone shows a strip to swipe along (the next image peeking in); a laptop two to a row.
  const each = matchMedia('(max-width: 899px)').matches ? (big ? w : Math.min(w * 0.8, 340)) : big ? w : (w - gap) / 2;
  preview.style.setProperty('--s', String(Math.max(0.1, Math.floor((each / 1080) * 1000) / 1000)));
}
new ResizeObserver(fit).observe(preview);

// ---------- Caption ----------

const captionNotesBox = $('#mk-caption-notes');
const captionStops = () => captionNotes(state.data.caption, { type: state.data.type, category: state.data.category, sample: !!state.data.sample }).stops;
function showCaption() {
  const d = state.data;
  const { stops, notes } = captionNotes(d.caption, { type: d.type, category: d.category, sample: !!d.sample });
  // The starter's [brackets] are still to fill in until she's been to the caption: then red.
  const red = shown('caption');
  captionNotesBox.innerHTML = [...stops.map((s) => `<li${red ? ' class="mk-stop"' : ''}>${esc(s)}</li>`), ...notes.map((s) => `<li>${esc(s)}</li>`)].join('');
  captionNotesBox.hidden = !(stops.length || notes.length);
  $('#f-caption').closest('.mk-field').classList.toggle('mk-bad', !!stops.length && red);
  const first = str(d.caption).replace(/\r\n?/g, '\n').trim().split('\n')[0];
  const n = slideFilters.chars(first);
  const line = $('#mk-firstline');
  line.textContent = first ? `First line: ${n} characters (people see about 125 before “more”)` : '';
  line.classList.toggle('mk-over', n >= 125);
  return stops;
}

async function copyText(text, status, done, { keep = false } = {}) {
  try {
    await navigator.clipboard.writeText(text);
    status.textContent = done;
  } catch {
    const t = document.createElement('textarea');
    t.value = text;
    t.setAttribute('readonly', '');
    t.style.position = 'fixed';
    t.style.opacity = '0';
    document.body.append(t);
    t.select();
    const ok = document.execCommand && document.execCommand('copy');
    t.remove();
    status.textContent = ok ? done : 'Couldn’t copy it here: select the words and copy them yourself.';
  }
  if (!keep) setTimeout(() => { if (status.textContent === done) status.textContent = ''; }, 4000);
}
// Copy caption: in step 4, and again after the images are made.
for (const id of ['mk-copy-caption', 'mk-copy-caption-2']) {
  $(`#${id}`).addEventListener('click', () => {
    const text = str(state.data.caption).trim();
    const status = $(`#${id}-status`);
    if (!text) { status.textContent = 'There’s no caption to copy yet.'; return; }
    const stops = captionStops();
    copyText(text, status, stops.length ? 'Copied, but it still has [square brackets]: replace them before you post it.' : 'Copied. Paste it under the images.', { keep: !!stops.length });
  });
}

// ---------- Download the images ----------

const makeBtn = $('#mk-make');
const makeStatus = $('#mk-make-status');
const filesBox = $('#mk-files');
let made = null; // { version, urls: [] }
let making = false;

function blockers() {
  const out = [];
  if (!state.data.type) out.push('Pick the kind of post first (step 1).');
  const { bad, todo } = tally;
  if (bad) out.push(`${bad} image${bad > 1 ? 's are' : ' is'} red (step 3): fix ${bad > 1 ? 'them' : 'it'} first, so nothing broken gets posted.`);
  if (todo) out.push(`${todo} thing${todo > 1 ? 's' : ''} still to fill in: the list above the images (step 3) says what.`);
  out.push(...captionStops().map((s) => `${s} (step 4)`));
  return out;
}

// Why "Make the images" didn't: the first thing to do, named, with a link to it.
function refusal() {
  if (!state.data.type) return { text: 'Pick the kind of post first (step 1).', path: 'type' };
  if (tally.first) return { text: tally.first.text, path: tally.first.path };
  const stop = captionStops()[0];
  return stop ? { text: `${stop} (step 4)`, path: 'caption' } : null;
}
function setMakeStatus(text, refused = null) {
  makeStatus.classList.toggle('mk-refuse', !!refused);
  if (refused) {
    makeStatus.dataset.refused = refused.text;
    makeStatus.innerHTML = `Not yet: ${refused.path ? `<a href="#${idOf(refused.path)}" data-focus="${esc(refused.path)}">${esc(refused.text)}</a>` : esc(refused.text)}`;
  } else {
    delete makeStatus.dataset.refused;
    makeStatus.textContent = text;
  }
}

function showDownload() {
  const why = blockers();
  const box = $('#mk-dl-why');
  box.innerHTML = why.map((w) => `<li>${esc(w)}</li>`).join('');
  box.hidden = !why.length;
  // Once what stopped the images is sorted, the line saying so goes.
  if (makeStatus.dataset.refused !== undefined) {
    const r = refusal();
    if (!r || r.text !== makeStatus.dataset.refused) setMakeStatus('');
  }
  makeBtn.setAttribute('aria-disabled', String(!!why.length || making));
  $('#mk-sample-note').hidden = !state.data.sample;
  $('#mk-sample-off').hidden = !state.data.sample;
  const fresh = made && made.version === version;
  filesBox.hidden = !fresh;
  $('#mk-stale').hidden = !made || fresh;
  showStatus();
  showSend();
}

function clearMade() {
  if (made) made.urls.forEach((u) => URL.revokeObjectURL(u));
  made = null;
}

async function buildImages(onProgress = () => {}) {
  const missing = await missingFonts();
  if (missing.length) throw new Error('The website’s fonts didn’t load, so no images were made. Check the internet connection, reload the page and try again.');
  const stage = $('#mk-stage');
  stage.innerHTML = env.render('slides/slides.njk', renderContext());
  try {
    await document.fonts.ready;
    const red = $$('[data-slide]', stage).map(checkSlide).filter((r) => r.tooBig || r.problems.length);
    if (red.length) throw new Error(`Something is red on ${red.map((r) => imageName(r.id)).join(', ')}: fix it in step 3 first.`);
    let files;
    try {
      files = await makeImages(stage, onProgress);
    } catch (err) {
      console.error(err);
      throw new Error('The images couldn’t be made. Check the internet connection, reload the page and try again. If it keeps happening, email the post file (step 6) to the person who looks after the website.');
    }
    const caption = tidyCaption(state.data.caption);
    if (caption) files.push({ name: 'caption.txt', blob: new Blob([caption], { type: 'text/plain;charset=utf-8' }) });
    return files;
  } finally {
    stage.innerHTML = '';
  }
}

makeBtn.addEventListener('click', async () => {
  if (making) return;
  if (blockers().length) {
    // Everything still to fill in turns red, and the line under the button names the first.
    if (!state.tried) { state.tried = true; showChecks(); showCaption(); save(); }
    setMakeStatus('', refusal());
    return;
  }
  making = true;
  setMakeStatus('');
  makeBtn.setAttribute('aria-disabled', 'true');
  const at = version;
  clearMade();
  try {
    const files = await buildImages((i, n) => { setMakeStatus(`Making image ${i} of ${n}…`); });
    const zip = await zipFiles(files);
    const key = fileKey();
    const urls = [];
    const link = (blob, name) => { const u = URL.createObjectURL(blob); urls.push(u); return u; };
    const zipLink = $('#mk-zip');
    zipLink.href = link(zip, `${key}.zip`);
    zipLink.download = `${key}.zip`;
    const list = $('#mk-file-links');
    list.innerHTML = '';
    files.forEach((f, i) => {
      const a = document.createElement('a');
      a.href = link(f.blob, f.name);
      a.download = f.name;
      a.textContent = f.name;
      list.append(a, i < files.length - 1 ? ' ' : '');
    });
    made = { version: at, urls, files };
    offerShare(files);
    const n = files.filter((f) => f.name.endsWith('.png')).length;
    setMakeStatus(at === version ? `Made ${n} image${n > 1 ? 's' : ''}${files.some((f) => f.name === 'caption.txt') ? ' and the caption' : ''}.` : 'The post changed while the images were being made: make them again.');
  } catch (err) {
    console.error(err);
    setMakeStatus(err.message || 'The images couldn’t be made. Reload the page and try again.');
  } finally {
    making = false;
    showDownload();
  }
});

// A phone (a touch screen): sharing puts the images in Photos or Instagram, and the post file in
// an email, so the share buttons come first there. A computer downloads.
const onPhone = () => matchMedia('(pointer: coarse)').matches;

function offerShare(files) {
  const groups = { feed: files.filter((f) => /^feed-/.test(f.name)), story: files.filter((f) => f.name === 'story.png') };
  for (const [group, list] of Object.entries(groups)) {
    const btn = $(`[data-share="${group}"]`);
    btn.hidden = true;
    if (!list.length || !canShareFiles()) continue;
    const asFiles = list.map((f) => new File([f.blob], f.name, { type: 'image/png' }));
    if (!navigator.canShare({ files: asFiles })) continue;
    btn.hidden = false;
    btn.onclick = () => { navigator.share({ files: asFiles }).catch(() => {}); };
  }
  const feed = $('[data-share="feed"]');
  const zipLink = $('#mk-zip');
  const main = onPhone() && !feed.hidden;
  feed.classList.toggle('btn-primary', main);
  feed.classList.toggle('btn-secondary', !main);
  zipLink.classList.toggle('btn-primary', !main);
  zipLink.classList.toggle('btn-secondary', main);
  (main ? feed : zipLink).parentNode.prepend(main ? feed : zipLink);
  // On a phone the Story button comes straight after, and the zip (no use there) last.
  if (main) feed.after($('[data-share="story"]'));
  $('#mk-share-hint').hidden = !main;
}

$('#mk-sample-off').addEventListener('click', () => {
  state.data.sample = false;
  renderAll();
  $('#mk-make').focus();
});

// ---------- Send it for the website ----------

function showSend() {
  const ok = fileOk() && !!state.data.type;
  const name = `${fileKey()}.md`;
  $('#mk-filename').textContent = ok ? name : '';
  $('#mk-file-missing').hidden = ok;
  $('#mk-file-missing').textContent = !state.data.type ? 'Pick the kind of post first (step 1).'
    : !/^\d{4}-\d{2}-\d{2}$/.test(state.date) ? 'Give the post the day it goes up (step 2).'
      : 'Give the post a name, or a short name for the file (step 2).';
  $('#mk-download-file').setAttribute('aria-disabled', String(!ok));
  $('#mk-share-file').setAttribute('aria-disabled', String(!ok));
  $('#mk-copy-post').setAttribute('aria-disabled', String(!ok));
  const replace = $('#mk-replace');
  if (state.origin) {
    replace.hidden = false;
    replace.textContent = state.origin.key === fileKey()
      ? `This replaces the website’s copy of “${state.origin.title}”: it keeps that post’s file name.`
      : `You started from “${state.origin.title}”, but the date or short name has changed, so this will be a new post. The old one stays on the website unless you ask the person who looks after the website to take it down.`;
  } else replace.hidden = true;
  $('#mk-send-red').hidden = !(state.data.type && (tally.bad || tally.todo));
  if (!$('#mk-file-view').open) return;
  $('#mk-file-text').textContent = state.data.type ? postFile() : '';
}
$('#mk-file-view').addEventListener('toggle', showSend);

$('#mk-download-file').addEventListener('click', () => {
  if (!fileOk() || !state.data.type) { $('#mk-send-status').textContent = $('#mk-file-missing').textContent; return; }
  const a = document.createElement('a');
  const url = URL.createObjectURL(new Blob([postFile()], { type: 'text/markdown;charset=utf-8' }));
  a.href = url;
  a.download = `${fileKey()}.md`;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
  $('#mk-send-status').textContent = `Downloaded ${fileKey()}.md. Attach it to an email to the person who looks after the website.`;
});
$('#mk-copy-post').addEventListener('click', () => {
  if (!fileOk() || !state.data.type) { $('#mk-send-status').textContent = $('#mk-file-missing').textContent; return; }
  copyText(postFile(), $('#mk-send-status'), 'Copied. If you can, attach the post file instead: it can’t get mangled.', { keep: true });
});

// Share the post file: where the browser can share a file. Phones won't share a .md file, so it
// goes as text (<file name>.txt, which "Open a post file" opens too). On a phone it's the main
// button: the share sheet opens her email app with the file attached.
const canShareText = () => {
  try { return !!navigator.share && !!navigator.canShare && navigator.canShare({ files: [new File([''], 'post.txt', { type: 'text/plain' })] }); } catch { return false; }
};
function setUpSend() {
  const share = $('#mk-share-file');
  const download = $('#mk-download-file');
  const can = canShareText();
  const main = can && onPhone();
  share.hidden = !can;
  share.className = main ? 'btn btn-primary' : 'btn btn-secondary btn-sm';
  download.className = main ? 'btn btn-secondary btn-sm' : 'btn btn-primary';
  if (main) download.before(share);
  $('#mk-send-how').textContent = main ? 'Share it and choose your email app: the post file goes in attached.' : 'Download it, then attach it to an email.';
}
$('#mk-share-file').addEventListener('click', async () => {
  const status = $('#mk-send-status');
  if (!fileOk() || !state.data.type) { status.textContent = $('#mk-file-missing').textContent; return; }
  const file = new File([postFile()], `${fileKey()}.txt`, { type: 'text/plain' });
  try {
    await navigator.share({ files: [file], title: `Post for the website: ${str(state.data.title).trim() || fileKey()}` });
    status.textContent = 'Shared. If you picked your email app, send it to the person who looks after the website.';
  } catch (err) {
    if (err && err.name === 'AbortError') return; // she closed the share sheet
    status.textContent = 'Couldn’t share it here: download the post file, then attach it to an email.';
  }
});

// ---------- Every change ----------

function changed() {
  version += 1;
  clearTimeout(renderTimer);
  renderTimer = setTimeout(renderPreview, 160);
  showCaption();
  showDownload();
  save();
}

function renderAll() {
  version += 1;
  clearMade();
  setMakeStatus('');
  renderPickers();
  renderForm();
  renderPreview();
  showCaption();
  fit();
  save();
}

// A test hook (the parity checks drive the maker through it); not used by the page itself.
window.maker = {
  state: () => JSON.parse(JSON.stringify(state)),
  data: postData,
  fileText: postFile,
  fileName: () => `${fileKey()}.md`,
  published: () => PUBLISHED.map((p) => p.key),
  loadPublished: (key, opts) => { startPublished(key, opts); return postData(); },
  loadText: (text, name) => { loadPost(readPost(text, name)); return postData(); },
  // A sample keeps its "Sample · not for posting" ribbon (and its [placeholders] aren't flagged).
  setSample: (on) => { state.data.sample = !!on; renderAll(); return postData(); },
  checks: () => { clearTimeout(renderTimer); renderPreview(); return lastCheck; },
  images: () => buildImages(),
  zip: async () => zipFiles(await buildImages()),
};

const draft = restore();
if (draft) state = draft;
setUpSend();
renderAll();
if (draft && hasContent()) {
  clearTimeout(saveTimer);
  savePending = false;
  say(saved, 'Welcome back: here’s the post you were working on, saved in this browser. To start another, use “Start a new post”.');
}
document.documentElement.classList.add('mk-ready');
