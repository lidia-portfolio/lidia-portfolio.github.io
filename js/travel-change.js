(() => {
  const button = document.querySelector('.change-compare');
  const video = document.querySelector('#change-reel');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let held = false, timer;
  // Both frames use the same camera position, with only the booking details changing.
  function hold() {
    if (held) return;
    clearTimeout(timer);
    held = true;
    button.setAttribute('aria-pressed', 'true');
    video.preload = 'auto';
    video.pause();
    video.currentTime = 7;
  }
  function release() {
    if (!held) return;
    held = false;
    button.setAttribute('aria-pressed', 'false');
    video.currentTime = 8.2;
    timer = setTimeout(() => {
      const rect = video.getBoundingClientRect();
      if (!reduced.matches && !document.hidden && rect.bottom > 0 && rect.top < innerHeight)
        video.play().catch(() => {});
    }, 1300);
  }
  button.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return;
    button.setPointerCapture(event.pointerId);
    hold();
  });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture', 'blur'])
    button.addEventListener(type, release);
  window.addEventListener('blur', release);
  button.addEventListener('contextmenu', event => event.preventDefault());
  for (const type of ['keydown', 'keyup']) {
    button.addEventListener(type, event => {
      if (![' ', 'Enter'].includes(event.key)) return;
      event.preventDefault();
      if (type === 'keydown') hold();
      else release();
    });
  }
  video.addEventListener('play', () => {
    if (held) video.pause();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) release();
  });
})();
