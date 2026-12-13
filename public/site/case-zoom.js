// Zoom the same original at the point chosen by the reader. Keep the controls
// outside the artwork and let the browser scroll, pan and handle Escape.
const dialog = document.createElement('dialog');
dialog.className = 'case-zoom';
dialog.innerHTML = '<nav><button aria-label="Zoom out">−</button><button aria-label="Zoom in">+</button><button aria-label="Close" autofocus>×</button></nav><div tabindex="0"></div>';
const [smaller, larger, close] = dialog.querySelectorAll('button');
const pane = dialog.querySelector('div');
const frame = document.createElement('figure');
let detail, original, step, inset;

function setScale(level, x, y) {
  const fit = Math.min(pane.clientWidth * (1 - 2 * inset), pane.clientHeight * original.naturalWidth / original.naturalHeight);
  const columns = Number(original.dataset.zoomColumns);
  const max = Math.max(fit * 2, original.naturalWidth);
  const levels = [fit];
  let initial;
  if (columns) {
    // Open a whole panel on narrow screens. A wide screen can show the
    // complete diagram first, with further magnification still available.
    const first = Math.min(fit * columns, max);
    levels.push(first);
    if (max > first) levels.push(max);
    levels.push(max * 2);
    initial = fit >= 1100 && fit > original.clientWidth * 1.1 ? 0 : 1;
    if (level == null && initial > 0) {
      const column = Math.min(columns - 1, Math.max(0, Math.ceil(x * columns) - 1));
      x = (column + .5) / columns;
    }
  } else {
    // Keep a large photograph or board anchored at the point selected.
    for (let size = fit * 2; size > 0 && size < max; size *= 2) levels.push(size);
    levels.push(max);
    initial = Math.ceil(Math.log2(Math.max(1000, pane.clientWidth * 1.5) / fit));
  }
  step = Math.min(Math.max(level ?? initial, 0), levels.length - 1);
  frame.style.width = levels[step] / (1 - 2 * inset) + 'px';
  pane.scrollLeft = x * frame.offsetWidth - pane.clientWidth / 2;
  pane.scrollTop = y * detail.offsetHeight - pane.clientHeight / 2;
  smaller.disabled = step === 0;
  larger.disabled = step === levels.length - 1;
}
function resize(delta) {
  const x = (pane.scrollLeft + pane.clientWidth / 2) / Math.max(pane.clientWidth, frame.offsetWidth);
  const y = (pane.scrollTop + pane.clientHeight / 2) / Math.max(pane.clientHeight, detail.offsetHeight);
  setScale(step + delta, x, y);
}
close.onclick = () => dialog.close();
smaller.onclick = () => resize(-1);
larger.onclick = () => resize(1);
pane.onclick = () => dialog.close();
dialog.addEventListener('close', () => {
  // A close event can arrive after the next plate has opened.
  if (dialog.open) return;
  dialog.remove();
  frame.replaceChildren();
  pane.replaceChildren();
});
window.addEventListener('resize', () => { if (dialog.open) resize(0); });
document.querySelector('[data-case-study]').addEventListener('click', event => {
  const trigger = event.target.closest('.case-plate');
  if (!trigger || dialog.open) return;
  original = trigger.querySelector('img');
  if (!original.naturalWidth) return;
  inset = Number(getComputedStyle(trigger).getPropertyValue('--plate-inset'));
  const rect = trigger.getBoundingClientRect();
  const x = event.detail ? (event.clientX - rect.left) / rect.width : original.dataset.zoomColumns ? 0 : .5;
  const y = event.detail ? (event.clientY - rect.top) / rect.height : .5;
  detail = original.cloneNode();
  detail.loading = 'eager';
  frame.replaceChildren(detail);
  pane.replaceChildren(frame);
  dialog.setAttribute('aria-label', original.alt);
  document.body.append(dialog);
  dialog.showModal();
  setScale(null, x, y);
});
