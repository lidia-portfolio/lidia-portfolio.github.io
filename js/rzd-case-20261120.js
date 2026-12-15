(() => {
  function revealAnchor() {
    const target = document.getElementById(location.hash.slice(1));
    if (!target) return;
    if (target.tagName === 'DETAILS') target.open = true;
    for (let parent = target.parentElement; parent; parent = parent.parentElement) {
      if (parent.tagName === 'DETAILS') parent.open = true;
    }
  }
  addEventListener('hashchange', revealAnchor);
  revealAnchor();

  const lightbox = document.querySelector('.case-lightbox');
  const enlargedImage = lightbox.querySelector('img');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

  document.querySelectorAll('.image-preview:not(.reel-trigger)').forEach((preview) => {
    preview.addEventListener('click', () => {
      const image = preview.querySelector('img');
      enlargedImage.src = preview.dataset.previewSrc || image.currentSrc;
      enlargedImage.alt = image.alt;
      lightbox.showModal();
    });
  });
  lightbox.addEventListener('click', () => lightbox.close());

  document.querySelectorAll('.case-showreel--ticket .case-showreel-toggle').forEach((toggle) => {
    let manualPlayback = null;
    let visible = false;
    const setPlaying = (playing) => {
      toggle.setAttribute('aria-pressed', String(playing));
    };
    const update = () => {
      setPlaying(visible && !document.hidden && (manualPlayback ?? !reducedMotion.matches));
    };

    toggle.addEventListener('click', () => {
      manualPlayback = toggle.getAttribute('aria-pressed') !== 'true';
      setPlaying(manualPlayback);
    });
    reducedMotion.addEventListener('change', update);
    document.addEventListener('visibilitychange', update);

    if ('IntersectionObserver' in window) {
      new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        update();
      }, { threshold: 0 }).observe(toggle);
    }
  });
})();
