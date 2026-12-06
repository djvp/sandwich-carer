// Post studio: flag any slide whose text doesn't fit or whose post isn't finished, and copy
// captions. scripts/export-posts.mjs calls window.studioCheck() before taking the images.
//   data-overflow  the slide's body has more text than room ("Too much text")
//   data-problem   the template found missing or wrong data, or (on a real post, not a
//                  sample) the slide still shows a [placeholder] from the starter template
// Real text rarely has square brackets; a starter's placeholders always do. (If a quoted source
// really has some, type them as round brackets.) The templates' own "[… missing]" fallbacks
// are reported by the templates, so they're left out of this test.
const PLACEHOLDER = /\[[^\]\n]{1,80}\]/;
const FALLBACK = /\[[^\]\n]*missing\]/g;

function studioCheck() {
  let flagged = 0;
  document.querySelectorAll('[data-slide]').forEach((slide) => {
    const body = slide.querySelector('.s-body');
    const tooBig = !!body && (body.scrollHeight > body.clientHeight + 1 || body.scrollWidth > body.clientWidth + 1);
    slide.toggleAttribute('data-overflow', tooBig);

    // Keep the template's own message, so running the check twice doesn't repeat it.
    if (slide.dataset.problemTemplate === undefined) slide.dataset.problemTemplate = slide.dataset.problem || '';
    const problems = slide.dataset.problemTemplate ? [slide.dataset.problemTemplate] : [];
    const isSample = !!slide.querySelector('.s-sample');
    if (!isSample && PLACEHOLDER.test(slide.textContent.replace(FALLBACK, ''))) problems.push('fill in the [brackets]');
    if (problems.length) slide.dataset.problem = problems.join(' · ');
    else slide.removeAttribute('data-problem');

    if (tooBig || problems.length) flagged += 1;
  });

  // Each post in the studio: how many of its images need fixing, and whether a real post's
  // caption still has [brackets] (the export refuses both).
  document.querySelectorAll('[data-post]').forEach((post) => {
    const bad = post.querySelectorAll('[data-slide][data-overflow],[data-slide][data-problem]').length;
    const pre = post.querySelector('.studio-caption pre');
    const captionBad = post.dataset.sample !== 'true' && !!pre && PLACEHOLDER.test(pre.textContent);
    if (pre) pre.classList.toggle('studio-caption-bad', captionBad);
    const status = post.querySelector('.studio-status');
    if (!status) return;
    const parts = [];
    if (bad) parts.push(`${bad} image${bad > 1 ? 's' : ''} to fix`);
    if (captionBad) parts.push('the caption still has [brackets]');
    status.textContent = parts.join(' · ');
    status.hidden = !parts.length;
  });
  return flagged;
}
window.studioCheck = studioCheck;
document.fonts.ready.then(studioCheck);

document.addEventListener('click', async (e) => {
  const btn = e.target.closest('[data-copy]');
  if (!btn) return;
  const text = btn.closest('.studio-caption').querySelector('pre').textContent;
  try {
    await navigator.clipboard.writeText(text);
    btn.textContent = 'Copied';
  } catch {
    btn.textContent = 'Select the caption and copy it';
  }
  setTimeout(() => { btn.textContent = 'Copy caption'; }, 2200);
});

// A post's own page in the studio: its images and caption, to download. The website makes them
// for posts dated in the last 14 days or later, once nothing on them is red, and keeps them
// next to the page: <file name>.zip, feed-01.png…, story.png and caption.txt (see
// .github/workflows/deploy.yml). ?v= changes with every build, so a changed post's new images
// come down, not old ones the browser kept.
const downloads = document.querySelector('[data-downloads]');
if (downloads && !document.documentElement.classList.contains('export')) {
  showDownloads(downloads);
  showNewest(downloads.dataset.stamp);
}

// GitHub Pages lets a browser keep a page for ten minutes, so after a fix the old version (red
// and all) can come back. If the website has a newer build of this page, reload it, once.
async function showNewest(stamp) {
  try {
    const html = await (await fetch(location.pathname, { cache: 'no-store' })).text();
    const newest = (html.match(/data-stamp="([^"]+)"/) || [])[1];
    const key = `studio-reloaded-${newest}`;
    if (newest && newest !== stamp && !sessionStorage.getItem(key)) {
      sessionStorage.setItem(key, '1');
      location.reload();
    }
  } catch { /* offline: keep what's shown */ }
}

async function showDownloads(box) {
  const { key, stamp, caption } = box.dataset;
  const v = `?v=${stamp}`;
  const wait = box.querySelector('[data-dl-wait]');
  let made = false;
  try {
    made = (await fetch(`${key}.zip${v}`, { method: 'HEAD', cache: 'no-store' })).ok;
  } catch { /* offline: same as not made */ }
  if (!made) {
    await document.fonts.ready;
    const red = studioCheck() > 0 || !!document.querySelector('.studio-caption-bad');
    wait.textContent = red
      ? 'No images yet: something below is outlined in red. Fix it in the post’s file (Claude can, if you tell it what the red label says), and the images appear about three minutes after you save it.'
      : 'No images to download yet. The website makes them about three minutes after a post is saved, for posts dated in the last two weeks or later. Reload this page to check again.';
    return;
  }
  const feed = [...document.querySelectorAll('.slides-feed [data-slide]')].map((s) => `${s.dataset.slide.replace(/^feed-(\d)$/, 'feed-0$1')}.png`);
  const story = [...document.querySelectorAll('.slides-story [data-slide]')].map((s) => `${s.dataset.slide}.png`);
  const names = [...feed, ...story, ...(caption === 'true' ? ['caption.txt'] : [])];
  box.querySelector('[data-dl-zip]').href = `${key}.zip${v}`;
  const list = box.querySelector('[data-dl-files]');
  names.forEach((name, i) => {
    const a = document.createElement('a');
    a.href = name + v;
    a.download = name;
    a.textContent = name;
    list.append(a, i < names.length - 1 ? ' ' : '');
  });
  wait.hidden = true;
  box.querySelector('[data-dl]').hidden = false;
  offerShare(box, { feed, story }, v);
}

// Where the browser can share files (most phones): one tap sends the images to Photos, or
// straight to Instagram. They're fetched first, so the tap can share them at once.
async function offerShare(box, groups, v) {
  const probe = new File([''], 'probe.png', { type: 'image/png' });
  if (!navigator.canShare || !navigator.canShare({ files: [probe] })) return;
  for (const [group, names] of Object.entries(groups)) {
    const btn = box.querySelector(`[data-share="${group}"]`);
    if (!btn || !names.length) continue;
    let files;
    try {
      files = await Promise.all(names.map(async (name) => {
        const res = await fetch(name + v, { cache: 'no-store' });
        if (!res.ok) throw new Error(name);
        return new File([await res.blob()], name, { type: 'image/png' });
      }));
    } catch { continue; }
    if (!navigator.canShare({ files })) continue;
    btn.hidden = false;
    btn.addEventListener('click', () => { navigator.share({ files }).catch(() => {}); });
  }
}
