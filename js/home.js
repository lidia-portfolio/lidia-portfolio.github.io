(() => {
  const mobile = matchMedia('(max-width: 800px)');
  const certificateGroups = [
    ['189:546', ['189:491', '189:492']],
    ['189:560', ['189:566', '189:567']],
  ];
  const main = document.querySelector('main');
  const findNode = id => document.querySelector(`[data-node-id="${id}"]`);
  function placeCertificates() {
    certificateGroups.forEach(([parentId, ids]) => {
      const parent = findNode(parentId);
      if (mobile.matches) parent.style.position = 'relative';
      ids.forEach(id => (mobile.matches ? parent : main).append(findNode(id)));
    });
  }
  mobile.addEventListener('change', placeCertificates);
  placeCertificates();
  const track = document.getElementById('concept-track');
  // Keep two repeated rows on either side for native scrolling and momentum.
  track.querySelectorAll("img").forEach(image => { image.draggable = false; });
  const cards = [...track.children];
  function copyRow() {
    return cards.map(card => {
      const copy = card.cloneNode(true);
      copy.setAttribute('aria-hidden', 'true');
      return copy;
    });
  }
  track.prepend(...copyRow(), ...copyRow());
  track.append(...copyRow(), ...copyRow());
  let period;
  function measure() {
    const previous = period;
    period = cards[0].getBoundingClientRect().left - track.children[cards.length].getBoundingClientRect().left;
    if (!period) return;
    const gap = parseFloat(getComputedStyle(track).columnGap);
    track.scrollLeft = previous ? track.scrollLeft * period / previous
      : 2 * period + Math.max(0, (period - gap - track.clientWidth) / 2);
  }
  measure();
  new ResizeObserver(measure).observe(track);
  function wrap(left) {
    if (!period) return left;
    if (left < period || left >= 3 * period) left += (2 - Math.round(left / period)) * period;
    return left;
  }
  track.addEventListener('scroll', () => {
    const left = track.scrollLeft;
    const next = wrap(left);
    if (next !== left) track.scrollLeft = next;
  }, {passive: true});
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const carousel = track.closest('section');
  let dragging = null;
  let autoplay;
  let resumeTimer;
  let lastFrame;
  let position;
  let visible = false;
  function advance(direction) {
    // Leave room for a full smooth step before the next wrap.
    if (period) track.scrollLeft = 2 * period + track.scrollLeft - Math.round(track.scrollLeft / period) * period;
    const origin = track.getBoundingClientRect().left;
    const offsets = [...track.children].map(card => card.getBoundingClientRect().left - origin);
    const delta = direction > 0 ? offsets.find(x => x > 10) : offsets.reverse().find(x => x < -10);
    if (delta !== undefined) track.scrollBy({left: delta, behavior: reducedMotion.matches ? 'instant' : 'smooth'});
  }
  let speed = 0;
  let braking = false;
  function slowToStop() {
    clearTimeout(resumeTimer);
    braking = true;
  }
  function stopAutoplay() {
    braking = false;
    speed = 0;
    cancelAnimationFrame(autoplay);
    clearTimeout(resumeTimer);
    lastFrame = undefined;
  }
  function scrollAutomatically(now) {

    const elapsed = lastFrame === undefined ? 0 : Math.min(50, now - lastFrame);
    lastFrame = now;
    const seconds = elapsed / 1000;
    speed = braking ? Math.max(0, speed - seconds * 150) : Math.min(60, speed + seconds * 180);
    if (braking && !speed) return;
    position = wrap(position + seconds * speed);
    track.scrollLeft = position;
    autoplay = requestAnimationFrame(scrollAutomatically);
  }
  function startAutoplay(delay = 0) {
    stopAutoplay();
    if (!visible || carousel.matches(':hover') || dragging || document.hidden ||
        reducedMotion.matches || carousel.querySelector(':focus-visible') ||
        track.scrollWidth <= track.clientWidth) return;
    resumeTimer = setTimeout(() => {
      position = track.scrollLeft;
      autoplay = requestAnimationFrame(scrollAutomatically);
    }, delay);
  }
  function navigate(direction) {
    stopAutoplay();
    cancelAnimationFrame(inertia);
    advance(direction);
    startAutoplay(1200);
  }
  document.querySelectorAll('[data-direction]').forEach(button => {
    button.addEventListener('click', () => navigate(Number(button.dataset.direction)));
  });
  carousel.addEventListener('pointerenter', event => { if (event.pointerType === 'mouse') slowToStop(); });
  carousel.addEventListener('pointerleave', event => { if (event.pointerType === 'mouse') startAutoplay(); });
  carousel.addEventListener('focusin', stopAutoplay);
  carousel.addEventListener('focusout', () => setTimeout(startAutoplay, 0));
  let inertia;
  track.addEventListener('pointerdown', event => {
    stopAutoplay();
    cancelAnimationFrame(inertia);
    if (event.pointerType !== 'mouse' || event.button !== 0) return;
    event.preventDefault();
    dragging = {x: event.clientX, time: performance.now(), velocity: 0};
    track.setPointerCapture(event.pointerId);
    track.classList.add('is-dragging');
  });
  track.addEventListener('pointermove', event => {
    if (!dragging) return;
    const now = performance.now();
    const dx = dragging.x - event.clientX;
    dragging.velocity = dx / Math.max(8, now - dragging.time);
    dragging.x = event.clientX;
    dragging.time = now;
    track.scrollLeft = wrap(track.scrollLeft + dx);
  });
  function endDrag(event) {
    if (!dragging) return;
    let last = performance.now();
    let velocity = Math.max(-5, Math.min(5, dragging.velocity));
    if (last - dragging.time > 80 || reducedMotion.matches || event.type !== 'pointerup') velocity = 0;
    dragging = null;
    track.classList.remove('is-dragging');
    let left = track.scrollLeft;
    function coast(now) {
      const dt = Math.max(0, Math.min(50, now - last));
      last = now;
      left = wrap(left + velocity * dt);
      track.scrollLeft = left;
      velocity *= Math.exp(-dt / 240);
      if (Math.abs(velocity) > .04) inertia = requestAnimationFrame(coast);
    }
    if (velocity) inertia = requestAnimationFrame(coast);
    startAutoplay(1200);
  }
  track.addEventListener('pointerup', endDrag);
  track.addEventListener('pointercancel', endDrag);
  track.addEventListener('lostpointercapture', endDrag);
  track.addEventListener('dragstart', event => event.preventDefault());
  for (const event of ['wheel', 'touchend', 'scrollend']) {
    track.addEventListener(event, () => {
      if (event === 'scrollend' && lastFrame !== undefined) return;
      if (event === 'wheel') cancelAnimationFrame(inertia);
      startAutoplay(1200);
    }, {passive: true});
  }
  track.tabIndex = 0;
  track.addEventListener('keydown', event => {
    if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') { event.preventDefault(); navigate(event.key === 'ArrowRight' ? 1 : -1); }
  });
  new IntersectionObserver(entries => { visible = entries[0].isIntersecting; startAutoplay(); }, {threshold: .2}).observe(track);
  window.addEventListener('resize', () => startAutoplay());
  document.addEventListener('visibilitychange', () => startAutoplay());
  reducedMotion.addEventListener('change', () => startAutoplay());
  document.addEventListener('keydown', event => {
    if (event.key.toLowerCase() === 't' && !event.metaKey && !event.ctrlKey && !event.altKey && !/INPUT|TEXTAREA/.test(document.activeElement.tagName)) {
      document.querySelector('.home-telegram').click();
    }
  });
})();

(() => {
  const header = document.querySelector('.home-header');
  const portrait = document.querySelector('.layout-29');
  let observer;
  // The sticky header and its opaque shadow cover the top of the viewport.
  new ResizeObserver(() => {
    const edge = header.offsetHeight + parseFloat(getComputedStyle(header).top) + 10;
    observer?.disconnect();
    observer = new IntersectionObserver(([entry]) => {
      header.classList.toggle('has-avatar', entry.boundingClientRect.bottom <= edge);
    }, {rootMargin: `-${edge}px 0px 0px`});
    observer.observe(portrait);
  }).observe(header);
})();
