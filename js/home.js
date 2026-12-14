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
  track.scrollLeft = Math.max(0, (2424 - innerWidth) / 2);
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const carousel = track.closest('section');
  let dragging = null;
  let autoplay;
  let resumeTimer;
  let lastFrame;
  let position;
  let direction = 1;
  let visible = false;
  function advance(direction) {
    const maximum = track.scrollWidth - track.clientWidth;
    const origin = track.getBoundingClientRect().left;
    const positions = [...new Set([0, ...[...track.children].map(card => Math.min(maximum, Math.round(card.getBoundingClientRect().left - origin + track.scrollLeft))), maximum])].sort((a, b) => a - b);
    const target = direction > 0
      ? positions.find(position => position > track.scrollLeft + 10) ?? 0
      : positions.reverse().find(position => position < track.scrollLeft - 10) ?? maximum;
    track.scrollTo({left: target, behavior: reducedMotion.matches ? 'instant' : 'smooth'});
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
    const maximum = track.scrollWidth - track.clientWidth;
    const elapsed = lastFrame === undefined ? 0 : Math.min(50, now - lastFrame);
    lastFrame = now;
    const seconds = elapsed / 1000;
    speed = braking ? Math.max(0, speed - seconds * 150) : Math.min(60, speed + seconds * 180);
    if (braking && !speed) return;
    const distance = direction > 0 ? maximum - position : position;
    const edgeSpeed = Math.sqrt(300 * Math.max(0, distance));
    const velocity = Math.min(speed, Math.max(4, edgeSpeed));
    position = Math.max(0, Math.min(maximum, position + direction * seconds * velocity));
    track.scrollLeft = position;
    if (position === maximum || position === 0) {
      direction = position === maximum ? -1 : 1;
      speed = 0;
    }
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
  track.addEventListener('pointerdown', event => {
    stopAutoplay();
    if (event.pointerType !== 'mouse' || event.button !== 0) return;
    dragging = {x: event.clientX, scroll: track.scrollLeft};
    track.setPointerCapture(event.pointerId);
    track.classList.add('is-dragging');
  });
  track.addEventListener('pointermove', event => {
    if (dragging) track.scrollLeft = dragging.scroll + dragging.x - event.clientX;
  });
  function endDrag() { dragging = null; track.classList.remove('is-dragging'); startAutoplay(1200); }
  track.addEventListener('pointerup', endDrag);
  track.addEventListener('pointercancel', endDrag);
  track.addEventListener('lostpointercapture', endDrag);
  track.addEventListener('dragstart', event => event.preventDefault());
  track.addEventListener('wheel', () => startAutoplay(1200), {passive: true});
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
