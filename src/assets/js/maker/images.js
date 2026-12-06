// The images, made in the browser: each slide drawn at its real size (1080 wide, one pixel per
// pixel) by modern-screenshot, with the same names scripts/export-posts.mjs gives them
// (feed-01.png … at 1080×1350, story.png at 1080×1920), and a zip of them with caption.txt.
import { domToForeignObjectSvg } from '../../vendor/modern-screenshot.js';

const FAMILIES = ['Baloo 2', 'Atkinson Hyperlegible', 'IBM Plex Mono'];

// feed-1 → feed-01, so the files sort in carousel order (as the export names them).
export const fileName = (id) => `${id.replace(/^feed-(\d)$/, 'feed-0$1')}.png`;

// The brand fonts that didn't load (as the export checks): without them every image is wrong.
export async function missingFonts() {
  await document.fonts.ready;
  const faces = [...document.fonts];
  return FAMILIES.filter((family) => {
    const mine = faces.filter((f) => f.family.replace(/["']/g, '') === family);
    return !mine.length || mine.some((f) => f.status === 'error');
  });
}

// ---------- Fonts, carried inside each image ----------
// An image is drawn on its own, away from the page, so it brings its fonts: the faces from the
// page's Google Fonts stylesheet that cover the characters on the slides, as data.
let sheet = null;
const fontFiles = new Map();

const ranges = (spec) => spec.split(',').map((r) => r.trim().replace(/^U\+/i, '')).map((r) => {
  if (r.includes('?')) return [parseInt(r.replace(/\?/g, '0'), 16), parseInt(r.replace(/\?/g, 'F'), 16)];
  const [a, b] = r.split('-');
  return [parseInt(a, 16), parseInt(b || a, 16)];
});

// A font file's type, from its first four bytes.
const FONT_TYPES = { wOF2: 'font/woff2', wOFF: 'font/woff', OTTO: 'font/otf', '\0\u0001\0\0': 'font/ttf' };

// The type in the data comes from the file itself, never from the server's label: Google Fonts
// sometimes links "kit" files (fonts.gstatic.com/l/font?kit=…) labelled "text/html; charset=utf-8",
// and the space in that label broke the face inside every image (the words came out in another font).
async function asDataUrl(url) {
  if (!fontFiles.has(url)) {
    fontFiles.set(url, (async () => {
      const res = await fetch(url);
      if (!res.ok) throw new Error(`font ${res.status}`);
      const bytes = await res.arrayBuffer();
      const type = FONT_TYPES[String.fromCharCode(...new Uint8Array(bytes.slice(0, 4)))];
      if (!type) throw new Error(`not a font: ${url}`);
      const blob = new Blob([bytes], { type });
      return new Promise((ok, fail) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = fail; r.readAsDataURL(blob); });
    })());
    fontFiles.get(url).catch(() => fontFiles.delete(url));
  }
  return fontFiles.get(url);
}

async function fontCss(text) {
  const link = document.querySelector('link[rel="stylesheet"][href*="fonts.googleapis.com"]');
  if (!link) return '';
  if (!sheet) sheet = fetch(link.href).then((r) => { if (!r.ok) throw new Error(`fonts ${r.status}`); return r.text(); });
  let css;
  try { css = await sheet; } catch (e) { sheet = null; throw e; }
  const used = new Set([...text].map((c) => c.codePointAt(0)));
  const faces = (css.match(/@font-face\s*\{[^}]*\}/g) || []).filter((face) => {
    const m = face.match(/unicode-range:\s*([^;}]+)/);
    if (!m) return true;
    const rs = ranges(m[1]);
    for (const cp of used) if (rs.some(([a, b]) => cp >= a && cp <= b)) return true;
    return false;
  });
  const urlToken = /url\(\s*["']?([^"')]+)["']?\s*\)/g;
  const out = await Promise.all(faces.map(async (face) => {
    const files = await Promise.all([...face.matchAll(urlToken)].map(([, url]) => asDataUrl(url)));
    // Each whole url(…) swapped for a quoted one, so nothing in the data can break the face.
    return face.replace(urlToken, () => `url("${files.shift()}")`);
  }));
  return out.join('\n');
}

// Every face carried inside the images must work there, or the words come out in another font:
// read the faces back as the browser reads them and load each one, before any image is made.
async function checkFaces(css) {
  const doc = document.implementation.createHTMLDocument('');
  const style = doc.createElement('style');
  style.textContent = css;
  doc.head.append(style);
  const families = new Set();
  await Promise.all([...style.sheet.cssRules].filter((r) => r instanceof CSSFontFaceRule).map(async (rule) => {
    const src = rule.style.getPropertyValue('src');
    if (!src) throw new Error(`A font face lost its file: ${rule.cssText.slice(0, 120)}`);
    await new FontFace('mk-check', src).load();
    families.add(rule.style.getPropertyValue('font-family').replace(/["']/g, ''));
  }));
  const missing = FAMILIES.filter((family) => !families.has(family));
  if (missing.length) throw new Error(`No working font face for ${missing.join(', ')}`);
}

// Every character the slides show, words and the bits the stylesheets add (::before, ::after).
function slideText(root) {
  let text = root.textContent;
  root.querySelectorAll('*').forEach((el) => {
    for (const pseudo of ['::before', '::after']) {
      const c = getComputedStyle(el, pseudo).content;
      if (c && c !== 'none' && c !== 'normal') text += c;
    }
  });
  return text;
}

// ---------- One slide ----------

// The capture copies each element's laid-out height into the copy it draws. A flex item that
// grows (the translation cover shares its spare room between two) would then grow twice, so
// every flex item is pinned at the size it has on the page first.
function pinFlexItems(root) {
  const pins = [];
  root.querySelectorAll('*').forEach((el) => {
    const parent = el.parentElement;
    if (!parent || !/flex/.test(getComputedStyle(parent).display)) return;
    const cs = getComputedStyle(el);
    if (cs.position === 'absolute' || cs.position === 'fixed' || cs.display === 'none' || cs.transform !== 'none') return;
    const box = el.getBoundingClientRect();
    pins.push([el, getComputedStyle(parent).flexDirection.startsWith('column') ? box.height : box.width]);
  });
  pins.forEach(([el, size]) => { el.style.flex = `0 0 ${size}px`; });
}

const webkit = /AppleWebKit/.test(navigator.userAgent) && !/Chrome|Chromium|Edg\//.test(navigator.userAgent);
const wait = (ms) => new Promise((ok) => setTimeout(ok, ms));

async function capture(slide, cssText) {
  const width = slide.offsetWidth;
  const height = slide.offsetHeight;
  const svg = await domToForeignObjectSvg(slide, { width, height, scale: 1, font: { cssText }, backgroundColor: null });
  const xml = new XMLSerializer().serializeToString(svg).replace(/[\u0000-\u0008\v\f\u000E-\u001F\uD800-\uDFFF\uFFFE\uFFFF]/gu, '');
  const img = new Image();
  img.decoding = 'sync';
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(xml)}`;
  await img.decode();
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(img, 0, 0, width, height);
  // Safari can draw the words before their fonts are ready: draw again (three times at least, a
  // little apart) until two draws in a row come out the same. If they still differ after about
  // 3 seconds, make no image rather than one in the wrong font.
  if (webkit) {
    let last = null;
    for (let i = 1; ; i++) {
      await wait(150);
      ctx.clearRect(0, 0, width, height);
      ctx.drawImage(img, 0, 0, width, height);
      const now = new Uint32Array(ctx.getImageData(0, 0, width, height).data.buffer);
      if (i >= 3 && last && now.every((v, k) => v === last[k])) break;
      if (i >= 20) throw new Error('The image’s fonts didn’t settle.');
      last = now;
    }
  }
  const blob = await new Promise((ok) => canvas.toBlob(ok, 'image/png'));
  if (!blob) throw new Error('The browser couldn’t make the image.');
  return blob;
}

// The images of the slides drawn in `stage` (a copy at real size, never scaled), in order:
// [{ name, blob }]. Assumes the slides were checked and nothing is red.
export async function makeImages(stage, onProgress = () => {}) {
  await document.fonts.ready;
  const slides = [...stage.querySelectorAll('[data-slide]')];
  const cssText = await fontCss(`${slideText(stage)}0123456789`);
  await checkFaces(cssText);
  pinFlexItems(stage);
  const files = [];
  for (const [i, slide] of slides.entries()) {
    onProgress(i + 1, slides.length);
    files.push({ name: fileName(slide.dataset.slide), blob: await capture(slide, cssText) });
  }
  return files;
}

// ---------- The zip ----------
// Stored, not compressed (PNGs are compressed already): the simplest zip there is.
const CRC = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; }
  return t;
})();
function crc32(bytes) {
  let c = 0xFFFFFFFF;
  for (let i = 0; i < bytes.length; i++) c = CRC[(c ^ bytes[i]) & 0xFF] ^ (c >>> 8);
  return (c ^ 0xFFFFFFFF) >>> 0;
}

// [{ name, blob }] → a zip Blob.
export async function zipFiles(files, when = new Date()) {
  const enc = new TextEncoder();
  const time = (when.getHours() << 11) | (when.getMinutes() << 5) | (when.getSeconds() >> 1);
  const date = ((when.getFullYear() - 1980) << 9) | ((when.getMonth() + 1) << 5) | when.getDate();
  const parts = [];
  const central = [];
  let offset = 0;
  for (const f of files) {
    const data = new Uint8Array(await f.blob.arrayBuffer());
    const name = enc.encode(f.name);
    const crc = crc32(data);
    const local = new DataView(new ArrayBuffer(30));
    local.setUint32(0, 0x04034B50, true);
    local.setUint16(4, 20, true);
    local.setUint16(6, 0x0800, true); // names in UTF-8
    local.setUint16(8, 0, true); // stored
    local.setUint16(10, time, true);
    local.setUint16(12, date, true);
    local.setUint32(14, crc, true);
    local.setUint32(18, data.length, true);
    local.setUint32(22, data.length, true);
    local.setUint16(26, name.length, true);
    local.setUint16(28, 0, true);
    const dir = new DataView(new ArrayBuffer(46));
    dir.setUint32(0, 0x02014B50, true);
    dir.setUint16(4, 20, true);
    dir.setUint16(6, 20, true);
    dir.setUint16(8, 0x0800, true);
    dir.setUint16(10, 0, true);
    dir.setUint16(12, time, true);
    dir.setUint16(14, date, true);
    dir.setUint32(16, crc, true);
    dir.setUint32(20, data.length, true);
    dir.setUint32(24, data.length, true);
    dir.setUint16(28, name.length, true);
    dir.setUint32(42, offset, true);
    parts.push(local, name, data);
    central.push(dir, name);
    offset += 30 + name.length + data.length;
  }
  const size = central.reduce((s, p) => s + p.byteLength, 0);
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054B50, true);
  end.setUint16(8, files.length, true);
  end.setUint16(10, files.length, true);
  end.setUint32(12, size, true);
  end.setUint32(16, offset, true);
  return new Blob([...parts, ...central, end], { type: 'application/zip' });
}

// Phones that can share files (to Photos, or straight to Instagram).
export function canShareFiles() {
  try {
    return !!navigator.canShare && navigator.canShare({ files: [new File([''], 'probe.png', { type: 'image/png' })] });
  } catch { return false; }
}
