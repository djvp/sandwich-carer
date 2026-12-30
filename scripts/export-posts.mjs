#!/usr/bin/env node
// Export posts as Instagram-ready images: one PNG per feed slide (1080×1350), one story
// frame (1080×1920) and the caption, for each post in src/posts/.
//
//   npm run export                       every post
//   npm run export -- plan-review        only posts whose name contains "plan-review"
//
// Options: --out <dir> (default exports/), --site <dir> (use an already-built site
// instead of building one). Needs Google Chrome, Chromium, Edge or Brave installed;
// set CHROME_PATH to point at another one. Exits non-zero, naming the slide, if any slide
// has too much text or a post isn't finished (missing data, or an unfilled [placeholder]
// in a real post's slides or caption).
//
// The website runs it after every build (.github/workflows/deploy.yml) with two more options:
//   --recent <days>   only posts dated in the last <days> days (Sydney time) or later, and samples
//   --zip             also put each post's images and caption in <file name>.zip; a post with
//                     something to fix gets no images at all, so nobody posts a red one. Those
//                     posts are reported, but the exit code is 0: non-zero means the export
//                     itself broke (no Chrome, the fonts didn't load, a page timed out). It also
//                     makes social/: the same images as JPEGs (all Instagram takes from an app),
//                     with their words as alt text, for scripts/post-social.mjs.
// A site built for a sub-path (PATH_PREFIX=/sandwich-carer/) is served as it would be online.
import { spawnSync } from 'node:child_process';
import { createServer } from 'node:http';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { extname, join, relative, resolve, sep } from 'node:path';
import puppeteer from 'puppeteer-core';

const args = process.argv.slice(2);
const option = (name) => {
  const i = args.indexOf(name);
  if (i === -1) return null;
  const value = args[i + 1];
  args.splice(i, 2);
  return value;
};
const flag = (name) => {
  const i = args.indexOf(name);
  if (i === -1) return false;
  args.splice(i, 1);
  return true;
};
const siteArg = option('--site');
const outDir = resolve(option('--out') || 'exports');
const recent = option('--recent');
const zip = flag('--zip');
const filters = args.filter((a) => !a.startsWith('--'));
if (recent !== null && !/^\d+$/.test(recent)) {
  console.error('--recent needs a number of days, e.g. --recent 14');
  process.exit(1);
}

const root = resolve(siteArg || '_site');
if (!siteArg) {
  console.log('Building the site…');
  const eleventy = resolve('node_modules/@11ty/eleventy/cmd.cjs');
  const build = spawnSync(process.execPath, [eleventy, '--quiet'], { stdio: 'inherit' });
  if (build.status !== 0) process.exit(build.status || 1);
}
const manifestFile = join(root, 'studio', 'manifest.json');
if (!existsSync(manifestFile)) {
  console.error(`No post list at ${manifestFile}. Build the site first.`);
  process.exit(1);
}
const manifest = JSON.parse(readFileSync(manifestFile, 'utf8'));
let chosen = filters.length ? manifest.filter((m) => filters.some((f) => m.slug.includes(f))) : manifest;
if (!chosen.length) {
  console.error(`No post matches "${filters.join(' ')}". Posts: ${manifest.map((m) => m.slug).join(', ')}`);
  process.exit(1);
}
if (recent !== null) {
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Australia/Sydney' }).format(new Date());
  const from = new Date(`${today}T00:00:00Z`);
  from.setUTCDate(from.getUTCDate() - Number(recent));
  const fromDay = from.toISOString().slice(0, 10);
  chosen = chosen.filter((m) => m.sample || m.date >= fromDay);
  if (!chosen.length) {
    console.log(`No posts dated ${fromDay} or later: no images to make.`);
    process.exit(0);
  }
}

// Serve the built site locally so fonts, styles and Sam load exactly as they do online. A site
// built for a sub-path asks for /sandwich-carer/assets/…, which is served from the site's root.
const prefix = `/${(process.env.PATH_PREFIX || '').replace(/^\/+|\/+$/g, '')}/`.replace('//', '/');
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript',
  '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2',
};
const server = createServer((req, res) => {
  let path = decodeURIComponent(new URL(req.url, 'http://local').pathname);
  if (prefix !== '/' && `${path}/`.startsWith(prefix)) path = path.slice(prefix.length - 1) || '/';
  let file = join(root, path);
  if (file !== root && !file.startsWith(root + sep)) { res.writeHead(403).end(); return; }
  if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html');
  if (!existsSync(file)) { res.writeHead(404).end('Not found'); return; }
  res.writeHead(200, { 'content-type': TYPES[extname(file)] || 'application/octet-stream' });
  res.end(readFileSync(file));
});
await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
const base = `http://127.0.0.1:${server.address().port}`;

const browsers = [
  process.env.CHROME_PATH,
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Chromium.app/Contents/MacOS/Chromium',
  '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
  '/Applications/Brave Browser.app/Contents/MacOS/Brave Browser',
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser',
].filter(Boolean);
const executablePath = browsers.find((p) => existsSync(p));
if (!executablePath) {
  console.error('Couldn\'t find Chrome. Install Google Chrome, or set CHROME_PATH to a Chromium-based browser.');
  server.close();
  process.exit(1);
}

// GitHub's machines (CI is set there) don't let Chrome use its sandbox. The pages are our own.
const launchArgs = ['--hide-scrollbars', ...(process.env.CI ? ['--no-sandbox'] : [])];
const browser = await puppeteer.launch({ executablePath, headless: true, args: launchArgs });
const page = await browser.newPage();
await page.setViewport({ width: 1080, height: 1920, deviceScaleFactor: 1 });

// feed-1 → feed-01, so the files sort in carousel order.
const fileName = (id) => id.replace(/^feed-(\d)$/, 'feed-0$1');

let problems = 0;
try {
  for (const post of chosen) {
    await page.goto(`${base}/studio/${post.slug}/?export=1`, { waitUntil: 'networkidle0' });
    await page.evaluate(() => document.fonts.ready);
    // Without the brand fonts every image would be wrong: stop rather than make them.
    const fontsMissing = await page.evaluate(() => {
      const faces = [...document.fonts];
      return ['Baloo 2', 'Atkinson Hyperlegible', 'IBM Plex Mono'].filter((family) => {
        const mine = faces.filter((f) => f.family.replace(/["']/g, '') === family);
        return !mine.length || mine.some((f) => f.status === 'error');
      });
    });
    if (fontsMissing.length) throw new Error(`The fonts didn't load (${fontsMissing.join(', ')}), so no images were made.`);
    await page.evaluate(() => window.studioCheck && window.studioCheck());

    const dir = join(outDir, post.slug);
    mkdirSync(dir, { recursive: true });
    // Clear the last export of this post, so a slide that's gone doesn't linger.
    for (const f of readdirSync(dir)) if (/^(feed-\d+|story)\.png$|^caption\.txt$/.test(f)) rmSync(join(dir, f));
    const socialDir = join(dir, 'social');
    rmSync(socialDir, { recursive: true, force: true });
    if (zip) mkdirSync(socialDir);
    const names = [];
    const social = [];
    for (const el of await page.$$('[data-slide]')) {
      const id = await el.evaluate((e) => e.dataset.slide);
      const name = fileName(id);
      await el.screenshot({ path: join(dir, `${name}.png`) });
      names.push(name);
      if (zip) {
        await el.screenshot({ path: join(socialDir, `${name}.jpg`), type: 'jpeg', quality: 95 });
        const alt = (await el.evaluate((e) => e.innerText)).replace(/\s+/g, ' ').trim();
        social.push({ file: `${name}.jpg`, alt: [...alt].slice(0, 1000).join('') });
      }
    }
    if (post.caption) writeFileSync(join(dir, 'caption.txt'), `${post.caption.trim()}\n`);

    const over = (await page.$$eval('[data-slide][data-overflow]', (els) => els.map((e) => e.dataset.slide))).map(fileName);
    const bad = await page.$$eval('[data-slide][data-problem]', (els) => els.map((e) => [e.dataset.slide, e.dataset.problem]));
    const shown = dir.startsWith(process.cwd() + sep) ? relative(process.cwd(), dir) : dir;
    console.log(`${shown}/  ${names.join(', ')}${post.caption ? ', caption.txt' : ''}${post.sample ? '  (sample: marked, not for posting)' : ''}`);
    let stop = false;
    if (over.length) {
      stop = true;
      console.warn(`  Too much text on ${over.join(', ')}. Shorten it in the post's file and export again.`);
    }
    for (const [slide, problem] of bad) {
      stop = true;
      console.warn(`  Fix this on ${fileName(slide)}: ${problem}`);
    }
    if (!post.sample && /\[[^\]\n]{1,80}\]/.test(post.caption || '')) {
      stop = true;
      console.warn('  The caption still has [brackets] to fill in.');
    }
    if (!post.sample && !(post.caption || '').trim()) console.warn('  No caption yet: add one to the post\'s file (caption:).');
    // Longer than its starter's limit: it fits (or it'd be red), but may look crowded.
    for (const w of post.warnings || []) console.warn(`  Check it doesn't look crowded: ${w}`);
    if (zip) {
      const zipFile = join(dir, `${post.slug}.zip`);
      const files = [...names.map((n) => `${n}.png`), ...(post.caption ? ['caption.txt'] : [])];
      rmSync(zipFile, { force: true });
      if (stop) {
        // Not ready: no images at all, so nobody posts one with a red mark on it.
        for (const f of files) rmSync(join(dir, f), { force: true });
        rmSync(socialDir, { recursive: true, force: true });
      } else {
        writeFileSync(join(socialDir, 'images.json'), JSON.stringify({
          stamp: Date.now().toString(36),
          feed: social.filter((i) => i.file.startsWith('feed-')),
          story: social.find((i) => i.file === 'story.jpg'),
        }));
        const made = spawnSync('zip', ['-q', '-j', zipFile, ...files.map((f) => join(dir, f))], { stdio: 'inherit' });
        if (made.status !== 0) {
          stop = true;
          console.warn(`  Couldn't make ${post.slug}.zip (is zip installed?).`);
        }
      }
    }
    if (stop) problems += 1;
  }
} finally {
  await browser.close();
  server.close();
}
if (problems) {
  const kept = zip ? 'Their images were left out.' : 'The images are saved anyway, with the problem marked in red.';
  console.warn(`\n${problems} post${problems > 1 ? 's' : ''} not ready: see above. ${kept}`);
}
process.exit(problems && !zip ? 1 : 0);
