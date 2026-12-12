(() => {
  const viewer = document.querySelector('.reel-viewer');
  let active;
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      const video = entry.target.querySelector('video');
      if (!video || video === active) continue;
      if (entry.isIntersecting) video.play().catch(() => {});
      else video.pause();
    }
  });
  document.querySelectorAll('.travel-reel').forEach(button => {
    const video = button.querySelector('video');
    const slot = video.parentElement;
    observer.observe(button);
    const transfer = target => {
      if (target.moveBefore) target.moveBefore(video, null);
      else {
        const time = video.currentTime;
        target.append(video);
        video.currentTime = time;
      }
      video.play().catch(() => {});
    };
    button.addEventListener('click', () => {
      active = video;
      viewer.showModal();
      video.controls = true;
      transfer(viewer);
      viewer.addEventListener('close', () => {
        video.controls = false;
        transfer(slot);
        active = null;
      }, {once:true});
    });
  });
  viewer.addEventListener('click', event => {
    if (event.target !== active) viewer.close();
  });
})();
