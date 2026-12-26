(() => {
  const viewer = document.querySelector('.reel-viewer');
  let active;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const warmup = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting || reduced.matches) continue;
      entry.target.preload = 'auto';
      warmup.unobserve(entry.target);
    }
  }, {rootMargin: '1100px 0px 2000px'});
  document.querySelectorAll('video[preload="none"]').forEach(video => warmup.observe(video));
  document.querySelectorAll('.reel-trigger').forEach(button => {
    const video = button.querySelector('video');
    const slot = video.parentElement;
    let visible = false;
    const update = () => {
      if (video === active) return;
      if (visible && !document.hidden && !reduced.matches) video.play().catch(() => {});
      else video.pause();
    };
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      update();
    }).observe(button);
    reduced.addEventListener('change', update);
    document.addEventListener('visibilitychange', update);
    if (video.hasAttribute('data-video-src')) {
      video.addEventListener('playing', () => slot.classList.add('is-playing'), {once:true});
    }
    const transfer = target => {
      if (target.moveBefore) target.moveBefore(video, null);
      else {
        const time = video.currentTime;
        target.append(video);
        video.currentTime = time;
      }
    };
    button.addEventListener('click', () => {
      active = video;
      viewer.showModal();
      video.controls = true;
      transfer(viewer);
      video.play().catch(() => {});
      viewer.addEventListener('close', () => {
        video.controls = false;
        transfer(slot);
        active = null;
        update();
      }, {once:true});
    });
  });
  viewer.addEventListener('click', event => {
    if (event.target !== active) viewer.close();
  });
})();
