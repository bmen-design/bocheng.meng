const asset = name => new URL('./assets/merch/' + name, import.meta.url);
const NS = 'http://www.w3.org/2000/svg';
function svg(tag, parent, attributes = {}) {
  const node = document.createElementNS(NS, tag);
  for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value);
  parent.append(node);
  return node;
}

let activeDialog;
export async function openMerch(returnFocusElement) {
  if (activeDialog?.open) return;
  if (!document.querySelector('link[data-merch-css]')) {
    const sheet = document.createElement('link');
    sheet.rel = 'stylesheet';
    sheet.href = new URL('./merch.css', import.meta.url);
    sheet.dataset.merchCss = '';
    document.head.append(sheet);
  }
  const lifetime = new AbortController();
  const dialog = document.createElement('dialog');
  activeDialog = dialog;
  dialog.className = 'merch-view';
  dialog.setAttribute('aria-labelledby', 'merch-title');
  dialog.innerHTML = `
    <button class="merch-close" aria-label="Close">Close <span aria-hidden="true">×</span></button>
    <div class="merch-art"><svg class="merch-orbits" aria-hidden="true"></svg>
      <canvas aria-label="Rotate Exponential Socks"></canvas>
      <img class="merch-poster" alt="Exponential Socks">
      <svg class="merch-callouts" aria-hidden="true"></svg></div>
    <section class="merch-info"><h1 id="merch-title">Exponential Socks</h1>
      <p class="merch-price"><small>USD</small><span class="merch-formula">$3.14<sup>2</sup></span><span class="merch-plain">$9.86</span></p>
      <p class="merch-description">Step it up in socks that flaunt your high-functioning potential. Always fold them, never tie, for long-lasting elastic.</p>
      <div class="merch-count" role="group" aria-label="Quantity"><button aria-label="Decrease Amount" disabled>−</button><output aria-live="polite">1</output><button aria-label="Increase Amount">+</button></div>
      <a class="merch-buy" target="_blank" rel="noopener noreferrer">Buy · <span>$9.86</span> USD</a>
      <p class="merch-fine">Taxes calculated at checkout. All sales are final. We do not offer refunds or exchanges.</p>
    </section>`;
  const art = dialog.querySelector('.merch-art');
  const poster = art.querySelector('img');
  poster.src = asset('poster.png');
  const close = dialog.querySelector('.merch-close');
  const buy = dialog.querySelector('.merch-buy');
  const [minus, plus] = dialog.querySelectorAll('.merch-count button');
  const output = dialog.querySelector('output');
  let quantity = 1;
  function updateQuantity(delta) {
    quantity = Math.max(1, quantity + delta);
    minus.disabled = quantity === 1;
    output.value = quantity;
    buy.querySelector('span').textContent = '$' + (9.86 * quantity).toFixed(2);
    buy.href = 'https://supplystore2021.myshopify.com/cart/71912645591062:' + quantity;
  }
  updateQuantity(0);
  minus.onclick = () => updateQuantity(-1);
  plus.onclick = () => updateQuantity(1);
  close.onclick = () => dialog.close();
  dialog.addEventListener('keydown', event => event.stopPropagation());
  dialog.addEventListener('close', () => {
    lifetime.abort();
    dialog.remove();
    activeDialog = null;
    if (returnFocusElement?.isConnected) returnFocusElement.focus({preventScroll:true});
  }, {once:true});
  document.body.append(dialog);
  dialog.showModal();
  close.focus({preventScroll:true});
  const rect = returnFocusElement?.getBoundingClientRect();
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const x = rect && rect.width < 250 ? rect.left + rect.width/2 : innerWidth/2;
    const y = rect && rect.height < 100 ? rect.top + rect.height/2 : innerHeight/2;
    dialog.animate([{clipPath:`circle(9px at ${x}px ${y}px)`},{clipPath:`circle(150vmax at ${x}px ${y}px)`}],
      {duration:820, easing:'cubic-bezier(.83,0,.17,1)'});
  }

  const response = await fetch(asset('specs.json'), {signal:lifetime.signal}).catch(() => null);
  if (!response?.ok || lifetime.signal.aborted) return;
  const specs = await response.json().catch(() => null);
  if (!specs || lifetime.signal.aborted) return;
  let held = -1, scene, lastFrame;
  const callouts = art.querySelector('.merch-callouts');
  const rings = art.querySelector('.merch-orbits');
  const annotations = specs.map((spec, index) => {
    const pin = document.createElement('button');
    pin.className = 'merch-hotspot';
    pin.setAttribute('aria-label', spec.label + (spec.value ? ' ' + spec.value + '%' : ''));
    pin.setAttribute('aria-pressed','false');
    const label = document.createElement('span');
    label.className = 'merch-spec';
    label.textContent = String(index + 1).padStart(2, '0') + ' · ' + spec.label;
    if (spec.value) {
      const value = document.createElement('strong');
      value.textContent = spec.value + '%';
      label.append(value);
    }
    const wire = svg('line',callouts);
    const highlight = activate => {
      held = activate ? index : -1;
      scene?.setHeld(activate);
      for (const item of annotations) item.pin.setAttribute('aria-pressed', String(item.pin === pin && activate));
      if (lastFrame) draw(lastFrame);
    };
    pin.onfocus = () => highlight(true);
    pin.onblur = () => highlight(false);
    pin.onpointerenter = () => highlight(true);
    pin.onpointerleave = () => { if (document.activeElement !== pin) highlight(false); };
    pin.onclick = () => highlight(true);
    art.append(pin,label);
    return {pin,label,wire};
  });
  const orbits = [];
  function draw(frame) {
    lastFrame = frame;
    frame.rings.forEach((points, i) => {
      if (!orbits[i]) {
        const path = svg('path',rings,{id:'merch-orbit-'+i, opacity:'.32'});
        const text = svg('text',rings);
        const line = svg('textPath',text,{href:'#merch-orbit-'+i,startOffset:i ? '18%' : '55%'});
        line.textContent = 'RATE OF CHANGE';
        orbits[i] = path;
      }
      orbits[i].setAttribute('d',points.map((p,j) => (j ? 'L' : 'M') + p.x.toFixed(1)+' '+p.y.toFixed(1)).join('')+'Z');
    });
    annotations.forEach(({pin,label,wire}, i) => {
      const anchor = frame.anchors[i], tether = frame.tethers[i];
      const right = tether.x > frame.width/2;
      const labelX = Math.max(8, Math.min(frame.width-label.offsetWidth-8, right ? tether.x+8 : tether.x-label.offsetWidth-8));
      const y = Math.max(20, Math.min(frame.height-22,tether.y));
      pin.style.left = anchor.x+'px'; pin.style.top = anchor.y+'px';
      label.style.left = labelX+'px'; label.style.top = y+'px';
      label.style.transform = 'translateY(-50%)'; label.style.textAlign = right ? 'left' : 'right';
      label.style.opacity = held === i || tether.depth >= 0 ? '1' : '.38';
      for (const [key,v] of Object.entries({x1:anchor.x,y1:anchor.y,x2:tether.x,y2:tether.y})) wire.setAttribute(key,v);
      wire.style.opacity = held === i ? '.8' : '.22';
    });
  }
  function showPoster() {
    art.classList.remove('merch-live');
    poster.src = asset('still.png');
    poster.style.opacity = '1';
  }
  if (!navigator.gpu || lifetime.signal.aborted) {
    showPoster();
    return;
  }
  try {
    const {mountSockScene} = await import('./assets/merch/scene.js');
    if (lifetime.signal.aborted) return;
    scene = await mountSockScene(art.querySelector('canvas'),lifetime.signal,asset('sock.glb'),specs,draw,
      () => {scene=null;showPoster();});
    if (scene && !lifetime.signal.aborted) {
      art.classList.add('merch-live');
      poster.style.opacity = '0';
    } else if (!lifetime.signal.aborted) showPoster();
  } catch { if(!lifetime.signal.aborted) showPoster(); }
}
