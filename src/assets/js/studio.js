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
