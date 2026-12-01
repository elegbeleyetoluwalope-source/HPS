// Phone bottom bar: tucked below the screen; drag the arrow up to show it, drag down to hide it
(function () {
  var bar = document.querySelector('.mobcta');
  if (!bar || !window.PointerEvent) return; // very old browsers keep the bar as it was

  var handle = document.createElement('button');
  handle.type = 'button';
  handle.className = 'mobcta-handle';
  handle.innerHTML = '<span aria-hidden="true"></span>';
  bar.insertBefore(handle, bar.firstChild);

  var open = false, startY = null, startOffset = 0, offset = 0;

  function set(value) {
    open = value;
    bar.style.transform = '';
    bar.classList.toggle('is-open', open);
    document.body.classList.toggle('mobcta-open', open);
    document.documentElement.style.setProperty('--mobcta-h', bar.offsetHeight + 'px');
    handle.setAttribute('aria-expanded', open ? 'true' : 'false');
    handle.setAttribute('aria-label', open ? 'Hide sign in and get started' : 'Show sign in and get started');
  }

  bar.addEventListener('pointerdown', function (e) {
    var onHandle = handle.contains(e.target);
    if (!onHandle && e.target.closest('button, a')) return; // buttons and links work as normal
    startY = e.clientY;
    startOffset = open ? 0 : bar.offsetHeight;
    offset = startOffset;
    bar.classList.add('is-dragging');
    bar.setPointerCapture(e.pointerId);
  });

  bar.addEventListener('pointermove', function (e) {
    if (startY === null) return;
    offset = Math.max(0, Math.min(bar.offsetHeight, startOffset + e.clientY - startY));
    bar.style.transform = 'translateY(' + offset + 'px)';
  });

  function end(e) {
    if (startY === null) return;
    var moved = offset - startOffset;
    startY = null;
    bar.classList.remove('is-dragging');
    if (moved < -30) set(true);
    else if (moved > 30) set(false);
    else {
      set(open);
      if (!open && e.type === 'pointerup') { // a tap only nudges, as a hint to drag
        handle.classList.remove('is-nudge'); void handle.offsetWidth; handle.classList.add('is-nudge');
      }
    }
  }
  bar.addEventListener('pointerup', end);
  bar.addEventListener('pointercancel', end);

  // keyboard and screen-reader users cannot drag, so activating the arrow toggles the bar
  handle.addEventListener('click', function (e) { if (e.detail === 0) set(!open); });

  bar.classList.add('is-drawer');
  set(false);
})();
