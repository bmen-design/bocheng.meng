// Keep the standalone map's native labels, hit testing and orbit. The embedded
// reader reserves vertical gestures for the browser's scroll chain.
function dragAxis(dx, dy) {
  if (Math.max(Math.abs(dx), Math.abs(dy)) < 8) return null;
  return Math.abs(dx) > Math.abs(dy) * 1.4 ? 'horizontal' : 'vertical';
}

function connectFramePadding(frame) {
  // Input inside the map stays in the child document. Only the exposed padding
  // of the fixed iframe receives these events in the parent document.
  const stage = frame.parentElement;
  let drag;
  frame.addEventListener('pointerdown', event => {
    if (event.isPrimary && event.button === 0) {
      drag = {id: event.pointerId, x: event.clientX, y: event.clientY, horizontal: false};
    }
  });
  stage.addEventListener('pointermove', event => {
    if (drag?.id !== event.pointerId) return;
    if (!event.buttons || frame.inert) {
      drag = null;
      return;
    }
    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;
    if (!drag.horizontal) {
      const axis = dragAxis(dx, dy);
      if (!axis) return;
      if (axis === 'vertical') {
        drag = null;
        return;
      }
      drag.horizontal = true;
      // Keep capture in the host document. Capturing the iframe itself can
      // redirect subsequent movements into its child document in WebKit.
      stage.setPointerCapture(event.pointerId);
    }
    frame.caseMapRuntime?.orbitBy?.(dx, dy);
    drag.x = event.clientX;
    drag.y = event.clientY;
  });
  function end(event) {
    if (drag?.id === event.pointerId) drag = null;
  }
  stage.addEventListener('pointerup', end);
  stage.addEventListener('pointercancel', end);
  stage.addEventListener('lostpointercapture', event => {
    if (event.target === stage) end(event);
  });
}

export function connectMapInput(frame, onMapFocus) {
  connectFramePadding(frame);
  let previous;
  function connect() {
    const map = frame.contentDocument?.querySelector('[data-case-runtime]');
    if (!map || map === previous) return;
    previous = map;
    map.addEventListener('focusin', onMapFocus);
    let press;
    let suppressClick = false;

    map.addEventListener('pointerdown', event => {
      if (!event.isPrimary || event.button !== 0) return;
      suppressClick = false;
      press = {id: event.pointerId, x: event.clientX, y: event.clientY, axis: null};
    }, true);

    map.addEventListener('pointermove', event => {
      if (press?.id !== event.pointerId) return;
      if (!event.buttons) {
        press = null;
        return;
      }
      if (!press.axis) {
        press.axis = dragAxis(event.clientX - press.x, event.clientY - press.y);
        if (!press.axis) {
          event.stopPropagation();
          return;
        }
        suppressClick = true;
        if (press.axis === 'vertical') {
          // Reset the map's pending tap before the browser owns the swipe.
          const {PointerEvent} = frame.contentWindow;
          map.dispatchEvent(new PointerEvent('pointercancel', {
            pointerId: event.pointerId, pointerType: event.pointerType, isPrimary: true
          }));
        }
      }
      if (press?.axis === 'vertical') event.stopPropagation();
    }, true);

    function end(event) {
      if (event.isTrusted && press?.id === event.pointerId) press = null;
    }
    map.addEventListener('pointerup', end, true);
    map.addEventListener('pointercancel', end, true);
    map.addEventListener('click', event => {
      // A release over the same anchor after a drag can generate a mouse click.
      if (!suppressClick || event.detail === 0) return;
      suppressClick = false;
      event.preventDefault();
      event.stopPropagation();
    }, true);
  }

  frame.addEventListener('load', connect);
  connect();
}
