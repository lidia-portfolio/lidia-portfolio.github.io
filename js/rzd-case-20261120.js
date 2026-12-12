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
  const motionPreview = document.querySelector('.account-screen--motion');
  const bonusScroll = motionPreview.querySelector('video');
  let previewVisible = false;
  function updateBonusPlayback() {
    const visible = lightbox.open ? lightbox.contains(bonusScroll) : previewVisible;
    if (visible && !document.hidden && !reducedMotion.matches) bonusScroll.play().catch(() => {});
    else bonusScroll.pause();
  }
  new IntersectionObserver(([entry]) => {
    previewVisible = entry.isIntersecting;
    if (!lightbox.open) updateBonusPlayback();
  }, { threshold: 0 }).observe(motionPreview);
  reducedMotion.addEventListener('change', updateBonusPlayback);
  document.addEventListener('visibilitychange', updateBonusPlayback);

  document.querySelectorAll('.image-preview').forEach((preview) => {
    preview.addEventListener('click', () => {
      const showingVideo = preview === motionPreview;
      enlargedImage.hidden = showingVideo;
      if (showingVideo) {
        lightbox.append(bonusScroll);
        bonusScroll.controls = true;
      } else {
        const image = preview.querySelector('img');
        enlargedImage.src = preview.dataset.previewSrc || image.currentSrc;
        enlargedImage.alt = image.alt;
      }
      lightbox.setAttribute('aria-label', showingVideo ? 'Видео раздела РЖД Бонус' : 'Увеличенное изображение');
      lightbox.showModal();
      updateBonusPlayback();
    });
  });
  lightbox.addEventListener('click', (event) => {
    if (event.target !== bonusScroll) lightbox.close();
  });
  lightbox.addEventListener('close', () => {
    if (lightbox.contains(bonusScroll)) {
      bonusScroll.controls = false;
      motionPreview.append(bonusScroll);
    }
    updateBonusPlayback();
  });

  const ticketLoop = document.querySelector('.case-showreel--ticket video');
  ticketLoop.defaultPlaybackRate = ticketLoop.playbackRate = 1.1;

  document.querySelectorAll('.case-showreel-toggle').forEach((toggle) => {
    const video = toggle.querySelector('video');
    let manualPlayback = null;
    let visible = false;
    const play = () => {
      video.play().catch(() => {});
    };
    const update = () => {
      if (visible && !document.hidden && (manualPlayback ?? !reducedMotion.matches)) play();
      else video.pause();
    };

    toggle.addEventListener('click', () => {
      manualPlayback = video.paused;
      if (manualPlayback) play();
      else video.pause();
    });
    video.addEventListener('play', () => toggle.setAttribute('aria-pressed', 'true'));
    video.addEventListener('pause', () => toggle.setAttribute('aria-pressed', 'false'));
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
