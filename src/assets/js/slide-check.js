// The red checks on the Instagram slides, shared by the post studio (studio.js, whose
// window.studioCheck() scripts/export-posts.mjs calls before taking the images) and the post
// maker (/maker/), so both refuse the same things. A slide gets:
//   data-overflow  its body has more text than room ("Too much text")
//   data-problem   the template found missing or wrong data, or (on a real post, not a
//                  sample) the slide still shows a [placeholder] from the starter template
// Real text rarely has square brackets; a starter's placeholders always do. (If a quoted source
// really has some, type them as round brackets.) The templates' own "[… missing]" fallbacks
// are reported by the templates, so they're left out of this test.
export const PLACEHOLDER = /\[[^\]\n]{1,80}\]/;
const FALLBACK = /\[[^\]\n]*missing\]/g;

// Checks one slide (measured at its real size: zoom is fine, a transform is ignored by layout),
// marks it and says what's wrong: { id, tooBig, problems }.
export function checkSlide(slide) {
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
  return { id: slide.dataset.slide, tooBig, problems };
}

// Every slide under root, checked: how many are red.
export function checkSlides(root = document) {
  let flagged = 0;
  root.querySelectorAll('[data-slide]').forEach((slide) => {
    const { tooBig, problems } = checkSlide(slide);
    if (tooBig || problems.length) flagged += 1;
  });
  return flagged;
}
