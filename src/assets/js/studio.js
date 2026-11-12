// Post studio: flag any slide whose text doesn't fit, and copy captions.
// scripts/export-posts.mjs calls window.studioCheck() before taking the images.
function studioCheck() {
  let over = 0;
  document.querySelectorAll('[data-slide]').forEach((slide) => {
    const body = slide.querySelector('.s-body');
    const tooBig = !!body && (body.scrollHeight > body.clientHeight + 1 || body.scrollWidth > body.clientWidth + 1);
    slide.toggleAttribute('data-overflow', tooBig);
    if (tooBig) over += 1;
  });
  return over;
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
