// Tests scripts/post-social.mjs against a pretend Meta and a pretend website, each case with its own
// throwaway git repository. Nothing reaches the internet. Run: npm run test:social
import { execFileSync, spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import assert from 'node:assert/strict';

const script = resolve('scripts/post-social.mjs');
const KEY = 'SECRET-TEST-KEY';
const day = (offset = 0) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Australia/Sydney' }).format(new Date(Date.now() - offset * 86400000));
const post = (slug, more = {}) => ({ slug, date: day(), sample: false, url: '', social: true, caption: `Caption for ${slug}`, slides: 1, ...more });
const isPublish = (c) => /\/(feed|photo_stories|media_publish)$/.test(c.path);

async function world(posts, { state = {}, username = 'sandwich', autoPost = true, answer = () => null } = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'social-test-'));
  const git = (cwd, ...args) => execFileSync('git', args, { cwd, stdio: 'pipe', encoding: 'utf8' });
  const work = join(dir, 'work');
  git(dir, 'init', '-q', '--bare', '-b', 'main', 'origin.git');
  git(dir, 'clone', '-q', 'origin.git', 'work');
  mkdirSync(join(work, 'src/_data'), { recursive: true });
  cpSync(script, join(work, 'post-social.mjs'));
  const stateFile = join(work, 'src/_data/socialPosts.json');
  writeFileSync(stateFile, JSON.stringify(state));
  writeFileSync(join(work, 'src/_data/site.json'), JSON.stringify({ url: 'http://unused', autoPost, links: { instagram: 'https://www.instagram.com/sandwich/' } }));
  git(work, 'config', 'user.name', 'Test'); git(work, 'config', 'user.email', 'test@example.com');
  git(work, 'checkout', '-q', '-B', 'main'); git(work, 'add', '.'); git(work, 'commit', '-qm', 'start'); git(work, 'push', '-q', '-u', 'origin', 'main');
  const calls = [];
  let n = 100;
  const server = createServer(async (req, res) => {
    const url = new URL(req.url, 'http://x');
    const send = (code, body) => { res.writeHead(code, { 'content-type': 'application/json' }); res.end(JSON.stringify(body)); };
    if (url.pathname === '/studio/manifest.json') return send(200, posts);
    const images = url.pathname.match(/^\/studio\/(.+)\/social\/images\.json$/);
    if (images) {
      const p = posts.find((x) => x.slug === images[1]);
      if (!p.slides) return send(404, {});
      return send(200, { stamp: 's', feed: Array.from({ length: p.slides }, (_, i) => ({ file: `feed-0${i + 1}.jpg`, alt: `Slide ${i + 1}` })), story: { file: 'story.jpg', alt: 'Story' } });
    }
    let body = ''; for await (const c of req) body += c;
    const call = { method: req.method, path: url.pathname, params: Object.fromEntries(new URLSearchParams(body || url.search)) };
    calls.push(call);
    // What GitHub had on record at the moment of this call.
    call.record = JSON.parse(git(dir, '--git-dir=origin.git', 'show', 'main:src/_data/socialPosts.json'));
    if (req.headers.authorization !== `Bearer ${KEY}`) return send(400, { error: { message: `bad key ${KEY}`, code: 190 } });
    const special = answer(call, calls);
    if (special === 'hang up') return req.socket.destroy();
    if (special) return send(special.code, special.body);
    if (url.pathname === '/me') return send(200, { id: 'PAGE', name: 'The Sandwich Carer', instagram_business_account: { id: 'IG', username } });
    if (req.method === 'GET') return send(200, { status_code: 'FINISHED', permalink: `https://www.instagram.com/p${url.pathname}/` });
    n += 1;
    return send(200, { id: String(n), post_id: String(n) });
  });
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
  const base = `http://127.0.0.1:${server.address().port}`;
  return {
    calls, dir, git,
    published: () => calls.filter(isPublish),
    record: () => JSON.parse(git(dir, '--git-dir=origin.git', 'show', 'main:src/_data/socialPosts.json')),
    run: (...args) => new Promise((ok) => {
      const child = spawn(process.execPath, ['post-social.mjs', ...args], { cwd: work, env: { ...process.env, GRAPH_URL: base, SITE_URL: base, META_PAGE_TOKEN: KEY, POLL_MS: '5', GITHUB_STEP_SUMMARY: '', PROBLEMS_FILE: '' } });
      let out = ''; child.stdout.on('data', (d) => { out += d; }); child.stderr.on('data', (d) => { out += d; });
      child.on('close', (code) => { assert(!out.includes(KEY), 'the key was printed'); ok({ code, out }); });
    }),
    end: () => { server.close(); rmSync(dir, { recursive: true, force: true }); },
  };
}

const cases = {
  async 'one image goes to all four places, once'() {
    const w = await world([post('a')]);
    const first = await w.run();
    assert.equal(first.code, 0, first.out);
    assert.deepEqual(w.published().map((c) => c.path), ['/PAGE/feed', '/IG/media_publish', '/PAGE/photo_stories', '/IG/media_publish']);
    assert.equal(w.published()[0].params.message, 'Caption for a');
    for (const [i, place] of ['facebook', 'instagram', 'facebookStory', 'instagramStory'].entries()) {
      assert.equal(w.published()[i].record.a[place].status, 'started', 'recorded before publishing');
      assert.equal(w.record().a[place].status, 'done');
    }
    assert.match(w.record().a.instagram.url, /instagram\.com\/p/);
    const second = await w.run();
    assert.equal(second.code, 0, second.out);
    assert.equal(w.published().length, 4, 'nothing posted twice');
    return w;
  },
  async 'a carousel keeps its order'() {
    const w = await world([post('a', { slides: 5 })]);
    const r = await w.run();
    assert.equal(r.code, 0, r.out);
    const kids = w.calls.filter((c) => c.params.is_carousel_item);
    assert.deepEqual(kids.map((c) => c.params.image_url.match(/feed-0\d/)[0]), ['feed-01', 'feed-02', 'feed-03', 'feed-04', 'feed-05']);
    const parent = w.calls.find((c) => c.params.media_type === 'CAROUSEL');
    assert.equal(parent.params.children.split(',').length, 5);
    assert.equal(parent.params.caption, 'Caption for a');
    assert.equal(Object.keys(w.published()[0].params).filter((k) => k.startsWith('attached_media')).length, 5);
    return w;
  },
  async 'only the right posts are due'() {
    const w = await world([post('old', { date: day(2) }), post('future', { date: day(-1) }), post('sample', { sample: true }), post('off', { social: false }),
      post('byhand', { url: 'https://instagram.com/p/1' }), post('skipped'), post('yesterday', { date: day(1) })], { state: { skipped: { skip: 'by hand' } } });
    const r = await w.run();
    assert.equal(r.code, 0, r.out);
    assert.deepEqual(Object.keys(w.record()), ['skipped', 'yesterday']);
    return w;
  },
  async 'a lost answer is never tried again'() {
    const w = await world([post('a')], { answer: (c, all) => (c.path === '/IG/media_publish' && all.filter((x) => x.path === c.path).length === 1 ? 'hang up' : null) });
    const first = await w.run();
    assert.equal(first.code, 1); assert.match(first.out, /not sure it reached Instagram/);
    assert.equal(w.record().a.instagram.status, 'started');
    assert.equal(w.record().a.instagramStory.status, 'done', 'the rest still goes');
    const count = w.published().length;
    const second = await w.run();
    assert.equal(second.code, 1, 'still reported'); assert.equal(w.published().length, count);
    return w;
  },
  async 'a clear refusal is tried again'() {
    let refuse = true;
    const w = await world([post('a')], { answer: (c) => (refuse && c.path === '/PAGE/feed' ? { code: 400, body: { error: { message: 'No permission', code: 200 } } } : null) });
    const first = await w.run();
    assert.equal(first.code, 1); assert.equal(w.record().a.facebook, undefined);
    refuse = false;
    const second = await w.run();
    assert.equal(second.code, 0, second.out); assert.equal(w.record().a.facebook.status, 'done');
    assert.equal(w.published().length, 5, 'only Facebook was tried again');
    return w;
  },
  async 'somebody else’s account is refused'() {
    const w = await world([post('a')], { username: 'someone_else' });
    const r = await w.run();
    assert.equal(r.code, 1); assert.match(r.out, /@someone_else/); assert.equal(w.published().length, 0);
    return w;
  },
  async 'a dead key says so'() {
    const w = await world([post('a')], { answer: () => ({ code: 400, body: { error: { message: `Session expired ${KEY}`, code: 190 } } }) });
    const r = await w.run();
    assert.equal(r.code, 1); assert.match(r.out, /make a new one/); assert.equal(w.published().length, 0);
    return w;
  },
  async 'nothing is posted if the record can’t be saved'() {
    const w = await world([post('a')]);
    writeFileSync(join(w.dir, 'origin.git/hooks/pre-receive'), '#!/bin/sh\nexit 1\n', { mode: 0o755 });
    const r = await w.run();
    assert.equal(r.code, 1); assert.match(r.out, /posting stopped/); assert.equal(w.published().length, 0);
    return w;
  },
  async 'a renamed post, or one with no images, stays off'() {
    const w = await world([post('red', { slides: 0 }), post('b', { caption: 'Caption for a' }), post('a')]);
    const r = await w.run();
    assert.equal(r.code, 1); assert.match(r.out, /red: its images/);
    const again = await w.run();
    assert.match(again.out, /b: left alone/);
    assert.deepEqual(Object.keys(w.record()), ['a']);
    return w;
  },
  async 'switched off, it does nothing'() {
    const w = await world([post('a')], { autoPost: false });
    const r = await w.run();
    assert.equal(r.code, 0, r.out); assert.match(r.out, /is off/); assert.equal(w.calls.length, 0);
    return w;
  },
  async 'a check posts nothing'() {
    const w = await world([post('a')]);
    const r = await w.run('--check');
    assert.equal(r.code, 0, r.out); assert.match(r.out, /Due: a/); assert.equal(w.calls.filter((c) => c.method === 'POST').length, 0);
    return w;
  },
};
const results = await Promise.all(Object.entries(cases).map(async ([name, test]) => {
  try { (await test()).end(); console.log(`ok    ${name}`); return true; } catch (e) { console.log(`FAIL  ${name}\n      ${e.message}`); return false; }
}));
process.exit(results.every(Boolean) ? 0 : 1);
