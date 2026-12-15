(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const root = document.documentElement;
  let frame = 0, destination = 0, wheel = false;
  function stop() {
    cancelAnimationFrame(frame);
    frame = 0;
    wheel = false;
  }
  function animate(y, duration, fromWheel = false) {
    stop();
    wheel = fromWheel;
    destination = Math.max(0, Math.min(y, root.scrollHeight - root.clientHeight));
    const start = scrollY, time = performance.now();
    function move(now) {
      const t = Math.max(0, Math.min(1, (now - time) / duration));
      const progress = fromWheel ? 1 - (1 - t) ** 3 : (1 - Math.cos(Math.PI * t)) / 2;
      window.scrollTo({top: start + (destination - start) * progress, behavior: 'instant'});
      if (t < 1) frame = requestAnimationFrame(move);
      else stop();
    }
    frame = requestAnimationFrame(move);
  }
  for (const event of ['pointerdown', 'touchstart', 'keydown', 'popstate', 'resize']) {
    window.addEventListener(event, stop, {passive: true});
  }
  reduced.addEventListener('change', stop);

  document.addEventListener('click', event => {
    const link = event.target.closest('a[href^="#"]');
    if (!link || !link.hash || link.target || event.defaultPrevented || reduced.matches ||
        event.button || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
    const target = document.getElementById(link.hash.slice(1));
    if (!target) return;
    event.preventDefault();
    if (location.hash !== link.hash) history.pushState(null, '', link.hash);
    if (!target.hasAttribute('tabindex') && target.tabIndex < 0) {
      target.tabIndex = -1;
      target.addEventListener('blur', () => target.removeAttribute('tabindex'), {once: true});
    }
    target.focus({preventScroll: true});
    const offset = (parseFloat(getComputedStyle(target).scrollMarginTop) || 0) +
                   (parseFloat(getComputedStyle(root).scrollPaddingTop) || 0);
    const distance = target.getBoundingClientRect().top - offset;
    animate(scrollY + distance, Math.min(950, 420 + Math.abs(distance) * .22));
  });

  // Smooth coarse wheel steps. Keep fine gestures, zoom and nested scrolling native.
  window.addEventListener('wheel', event => {
    const lines = event.deltaMode === 1;
    const dy = event.deltaY;
    if (reduced.matches || event.defaultPrevented || !event.cancelable || event.ctrlKey ||
        event.metaKey || event.shiftKey || event.altKey || event.deltaX || !dy ||
        (!lines && (event.deltaMode || Math.abs(dy) < 80 || dy % 10 !== 0)) ||
        /hidden|clip/.test(getComputedStyle(document.body).overflowY)) return stop();
    for (let el = event.target; el && el !== document.body; el = el.parentElement) {
      if (el.scrollHeight > el.clientHeight && /auto|scroll/.test(getComputedStyle(el).overflowY)) return stop();
    }
    event.preventDefault();
    const delta = dy * (lines ? 32 : 1);
    const base = wheel && (destination - scrollY) * delta > 0 ? destination : scrollY;
    animate(base + delta, 240, true);
  }, {passive: false});
})();
