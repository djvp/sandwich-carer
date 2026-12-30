#!/usr/bin/env node
// Put the day's post on Facebook and Instagram: the feed images with the caption, then the Story.
// Run by .github/workflows/social.yml after the site deploys. It reads the live website (the post
// list and the JPEGs the export made), so it can only post what's already public there.
//
//   node scripts/post-social.mjs --check    who the access key belongs to and what's due; posts nothing
//   node scripts/post-social.mjs            post what's due
//
// Due: a post dated today or yesterday (Sydney time) with images and a caption, unless it's a
// sample, has `social: false`, or has its `url` filled in (somebody posted it by hand).
//
// Off unless autoPost is true in src/_data/site.json. Nothing is posted twice. src/_data/socialPosts.json records each post on each place, and is
// pushed as "started" BEFORE the call that publishes. If that call's answer is lost, the entry stays
// "started", is never retried, and is reported: look at the account, then either delete that entry
// (it will be tried again) or set it to { "status": "done", "url": "…" }.
//
// Needs META_PAGE_TOKEN: a Page access token for the Facebook Page the Instagram account is linked to.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { appendFileSync, readFileSync, writeFileSync } from 'node:fs';

const check = process.argv.includes('--check');
const TOKEN = (process.env.META_PAGE_TOKEN || '').trim();
const GRAPH = process.env.GRAPH_URL || 'https://graph.facebook.com/v27.0';
const STATE = 'src/_data/socialPosts.json';
const siteData = JSON.parse(readFileSync('src/_data/site.json', 'utf8'));
const SITE = (process.env.SITE_URL || siteData.url).replace(/\/$/, '');
const POLL_MS = Number(process.env.POLL_MS || 5000);
const PLACES = { facebook: 'Facebook', instagram: 'Instagram', facebookStory: 'Facebook Story', instagramStory: 'Instagram Story' };

const lines = [];
const say = (text) => { lines.push(text); console.log(text); };
const problems = [];
const hide = (text) => (TOKEN ? String(text).split(TOKEN).join('[key]') : String(text));
const sleep = (ms) => new Promise((ok) => setTimeout(ok, ms));

class MetaError extends Error {
  // unsure: Meta may have done it anyway (no answer, a server fault, or one it calls temporary).
  constructor(message, unsure) { super(message); this.unsure = unsure; }
}
async function meta(method, path, params = {}) {
  const url = new URL(`${GRAPH}/${path}`);
  const options = { method, headers: { authorization: `Bearer ${TOKEN}` }, signal: AbortSignal.timeout(60000) };
  if (method === 'GET') for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
  else options.body = new URLSearchParams(params);
  let res;
  let body;
  try {
    res = await fetch(url, options);
    body = await res.json();
  } catch (e) {
    throw new MetaError(`no clear answer from Meta (${hide(e.message)})`, true);
  }
  if (!res.ok || body.error) {
    const e = body.error || {};
    const key = e.code === 190 ? ' The access key has stopped working: make a new one (README, "Automatic posting").' : '';
    throw new MetaError(`Meta said: ${hide(e.message || res.status)} (code ${e.code ?? res.status}).${key}`, res.status >= 500 || e.is_transient === true);
  }
  return body;
}
async function live(path) {
  const res = await fetch(`${SITE}${path}?v=${Date.now()}`, { signal: AbortSignal.timeout(30000) });
  if (!res.ok) throw new Error(`${path} on the website answered ${res.status}`);
  return res.json();
}

const state = JSON.parse(readFileSync(STATE, 'utf8'));
const git = (...args) => execFileSync('git', args, { stdio: ['ignore', 'pipe', 'pipe'], encoding: 'utf8' });
// Save the record and push it. Throws if it can't: then nothing may be published.
function save(message) {
  writeFileSync(STATE, `${JSON.stringify(state, null, 2)}\n`);
  git('add', STATE);
  git('commit', '-m', message);
  for (let attempt = 1; ; attempt += 1) {
    try {
      git('pull', '--rebase', 'origin', 'main');
      git('push', 'origin', 'HEAD:main');
      return;
    } catch (e) {
      if (attempt === 3) throw new Error(`Couldn't save the record of what's been posted, so posting stopped. ${hide(e.stderr || e.message)}`);
    }
  }
}

// Each place gets ready first (safe to repeat: nothing shows), and hands back the one call that publishes.
async function container(ig, params) {
  const { id } = await meta('POST', `${ig}/media`, params);
  for (let waited = 0; ; waited += POLL_MS) {
    const { status_code: status } = await meta('GET', id, { fields: 'status_code' });
    if (status === 'FINISHED') return id;
    if (status === 'ERROR' || status === 'EXPIRED') throw new Error(`Instagram couldn't use an image (${status})`);
    if (waited >= 300000) throw new Error('Instagram took more than 5 minutes over an image');
    await sleep(POLL_MS);
  }
}
const publishInstagram = (ig, creation) => async () => {
  const { id } = await meta('POST', `${ig}/media_publish`, { creation_id: creation });
  return { id };
};
const prepare = {
  async facebook({ page, post, images }) {
    const params = { message: post.caption };
    for (const [i, image] of images.feed.entries()) {
      const { id } = await meta('POST', `${page.id}/photos`, { url: image.url, published: 'false' });
      params[`attached_media[${i}]`] = JSON.stringify({ media_fbid: id });
    }
    return async () => {
      const { id } = await meta('POST', `${page.id}/feed`, params);
      return { id, url: `https://www.facebook.com/${id}` };
    };
  },
  async instagram({ ig, post, images }) {
    if (images.feed.length === 1) {
      const [image] = images.feed;
      return publishInstagram(ig.id, await container(ig.id, { image_url: image.url, alt_text: image.alt, caption: post.caption }));
    }
    const children = [];
    for (const image of images.feed) {
      children.push(await container(ig.id, { image_url: image.url, alt_text: image.alt, is_carousel_item: 'true' }));
    }
    return publishInstagram(ig.id, await container(ig.id, { media_type: 'CAROUSEL', children: children.join(','), caption: post.caption }));
  },
  async facebookStory({ page, images }) {
    const { id: photo } = await meta('POST', `${page.id}/photos`, { url: images.story.url, published: 'false' });
    return async () => {
      const { post_id: id } = await meta('POST', `${page.id}/photo_stories`, { photo_id: photo });
      return { id: String(id || '') };
    };
  },
  async instagramStory({ ig, images }) {
    return publishInstagram(ig.id, await container(ig.id, { image_url: images.story.url, media_type: 'STORIES' }));
  },
};

async function run() {
  if (!check && siteData.autoPost !== true) { say('Automatic posting is off (autoPost in src/_data/site.json).'); return; }
  const day = (offset) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Australia/Sydney' }).format(new Date(Date.now() - offset * 86400000));
  const days = [day(0), day(1)];
  const hash = (text) => createHash('sha256').update(text.trim()).digest('hex').slice(0, 16);
  const left = (slug) => Object.keys(PLACES).filter((p) => (state[slug] || {})[p] === undefined);

  // Interrupted between "started" and an answer, now or on an earlier run.
  for (const [slug, entry] of Object.entries(state)) {
    for (const place of Object.keys(PLACES)) {
      if (entry[place]?.status === 'started') problems.push(`${slug}: not sure it reached ${PLACES[place]}. Look at the account, then fix its entry in ${STATE}.`);
    }
  }

  const due = [];
  for (const post of (await live('/studio/manifest.json')).reverse()) {
    if (!days.includes(post.date) || post.sample || post.social === false || post.url) continue;
    if (state[post.slug]?.skip || !left(post.slug).length) continue;
    // The same post under another file name.
    const twin = Object.keys(state).find((slug) => slug !== post.slug && state[slug].caption === hash(post.caption))
      || due.find((d) => hash(d.post.caption) === hash(post.caption))?.post.slug;
    if (twin) { say(`${post.slug}: left alone, because ${twin} has the same caption.`); continue; }
    if (!post.caption.trim()) { problems.push(`${post.slug}: has no caption, so it wasn't posted.`); continue; }
    if ([...post.caption].length > 2200) { problems.push(`${post.slug}: the caption is over Instagram's 2,200 characters, so it wasn't posted.`); continue; }
    let images;
    try {
      images = await live(`/studio/${post.slug}/social/images.json`);
    } catch (e) {
      problems.push(`${post.slug}: its images aren't on the website (${e.message}), so it wasn't posted. Its page in the post studio says why.`);
      continue;
    }
    const at = (image) => ({ ...image, url: `${SITE}/studio/${post.slug}/social/${image.file}?v=${images.stamp}` });
    due.push({ post, images: { feed: images.feed.map(at), story: at(images.story) } });
  }

  if (!due.length && !check) { say('Nothing new to post.'); return; }
  if (!TOKEN) throw new Error('META_PAGE_TOKEN is missing (README, "Automatic posting").');

  const page = await meta('GET', 'me', { fields: 'id,name,instagram_business_account{id,username}' });
  const ig = page.instagram_business_account;
  if (!ig) throw new Error(`"${page.name}" has no Instagram professional account linked, or the key can't see it.`);
  // The key must belong to the account the website links to: never post to somebody's other account.
  const expected = (siteData.links.instagram.match(/instagram\.com\/([^/?#]+)/) || [])[1];
  if (!expected) throw new Error('Set links.instagram in src/_data/site.json first: posting only goes to that account.');
  if (expected.toLowerCase() !== String(ig.username).toLowerCase()) throw new Error(`The key is for @${ig.username}, but the website links to @${expected}.`);
  say(`Facebook Page: ${page.name}. Instagram: @${ig.username}.`);

  if (check) {
    for (const { post, images } of due) say(`Due: ${post.slug} (${images.feed.length} feed image${images.feed.length > 1 ? 's' : ''} and a Story) to ${left(post.slug).map((p) => PLACES[p]).join(', ')}.`);
    if (!due.length) say('Nothing is due.');
    say('This was a check: nothing was posted.');
    return;
  }

  for (const { post, images } of due) {
    for (const place of left(post.slug)) {
      let publish;
      try {
        publish = await prepare[place]({ page, ig, post, images });
      } catch (e) {
        problems.push(`${post.slug}: didn't go on ${PLACES[place]}. ${e.message} It will be tried again.`);
        continue;
      }
      state[post.slug] = { ...state[post.slug], caption: hash(post.caption), [place]: { status: 'started', at: new Date().toISOString() } };
      save(`Posting ${post.slug} to ${PLACES[place]}`);
      try {
        const done = await publish();
        if (place === 'instagram') {
          // The link is only for "View post" on the website: the post is up either way.
          try { done.url = (await meta('GET', done.id, { fields: 'permalink' })).permalink; } catch { say(`${post.slug}: is on Instagram, but its link couldn't be read.`); }
        }
        state[post.slug][place] = { status: 'done', at: new Date().toISOString(), ...done };
        say(`${post.slug}: is on ${PLACES[place]}${done.url ? `: ${done.url}` : '.'}`);
      } catch (e) {
        if (e.unsure === false) {
          delete state[post.slug][place];
          if (!Object.keys(PLACES).some((p) => state[post.slug][p])) delete state[post.slug];
          problems.push(`${post.slug}: didn't go on ${PLACES[place]}. ${e.message} It will be tried again.`);
        } else {
          problems.push(`${post.slug}: not sure it reached ${PLACES[place]}: ${e.message}. It won't be tried again by itself. Look at the account, then fix its entry in ${STATE}.`);
          continue;
        }
      }
      save(`Record ${post.slug} on ${PLACES[place]}`);
    }
  }
}

try { await run(); } catch (e) { problems.push(hide(e.message)); }
for (const p of problems) console.error(`PROBLEM: ${p}`);
const report = [...lines, ...problems.map((p) => `- **Problem:** ${p}`)].join('\n\n');
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${report}\n`);
if (process.env.PROBLEMS_FILE && problems.length) writeFileSync(process.env.PROBLEMS_FILE, `${problems.map((p) => `- ${p}`).join('\n')}\n`);
process.exit(problems.length ? 1 : 0);
