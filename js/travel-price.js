document.querySelectorAll('#price-demo, #sold-demo').forEach(root => {
  const scene = root.querySelector('.price-scene');
  const video = root.querySelector('video');
  const choose = root.querySelector('.limit-choose');
  const popup = root.querySelector('.price-popup');
  const flights = [...popup.querySelectorAll('.price-flight')];
  const pointer = root.querySelector('.price-pointer');
  const star = pointer.querySelector('img');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let visible = false, manual = false, open = false, selected, timer;
  let x, y, sx, sy, vx, vy, bounce, speed, last, frame;

  // Integrate a damped spring in scene coordinates, independent of display scale.
  function follow(now) {
    frame = 0;
    const dt = Math.min(2, (now - last) / 16.67);
    last = now;
    for (let t = 0; t < dt; t += .5) {
      const step = Math.min(.5, dt - t);
      vx += ((x - sx) * .16 - vx * .48) * step;
      vy += ((y - sy) * .16 - vy * .48) * step;
      speed += (-bounce * .22 - speed * .36) * step;
      sx += vx * step;
      sy += vy * step;
      bounce += speed * step;
    }
    const tilt = Math.max(-24, Math.min(24, vx * 1.6 + vy * .5));
    const squash = Math.min(.14, Math.hypot(vx,vy) / 120);
    star.style.transform = 'translate(' + ((sx-x)/1.152) + '%, ' + ((sy-y)/1.2) +
      '%) rotate(' + (tilt + bounce*40) + 'deg) scale(' + (1+squash+bounce) + ',' + (1-squash+bounce) + ')';
    if (Math.hypot(x-sx,y-sy,vx,vy,bounce*100,speed*100) > .05) frame = requestAnimationFrame(follow);
    else star.style.transform = '';
  }
  function highlight(flight, e) {
    selected?.classList.remove('active');
    if (flight && selected !== flight) speed = .09;
    selected = flight;
    if (!flight) return;
    const r = flight.getBoundingClientRect();
    const px = Math.max(.34, Math.min(.95, (e.clientX-r.left)/r.width));
    const py = Math.max(.27, Math.min(.85, (e.clientY-r.top)/r.height));
    flight.style.setProperty('--x', px*100+'%');
    flight.style.setProperty('--y', py*100+'%');
    flight.classList.add('active');
  }
  function track(e) {
    const r = scene.getBoundingClientRect();
    x = (e.clientX-r.left)*1440/r.width;
    y = (e.clientY-r.top)*956/r.height;
    if (!root.classList.contains('tracking')) {
      sx = x; sy = y; vx = vy = bounce = speed = 0;
      root.classList.add('tracking');
    }
    const bounds = root.getBoundingClientRect();
    // Keep the star visible at the edges of the cropped mobile scene.
    star.style.left = bounds.right - e.clientX < r.width * .115 ? '-9cqw' : '';
    star.style.top = bounds.bottom - e.clientY < r.width * .08 ? '-8cqw' : '';
    pointer.style.left = x/14.4+'%';
    pointer.style.top = y/9.56+'%';
    highlight(e.target.closest('.price-flight'), e);
    if (!frame && !reduced.matches) {
      last = performance.now();
      frame = requestAnimationFrame(follow);
    }
  }
  function panel(value) {
    open = value;
    root.classList.toggle('is-open', value);
    popup.inert = !value;
    if (!value) {
      highlight(null);
      root.classList.remove('tracking');
      cancelAnimationFrame(frame);
      frame = 0;
    }
  }
  function interact() {
    if (manual) return;
    video.pause();
    manual = true;
    root.classList.add('is-manual');
  }
  function resume() {
    clearTimeout(timer);
    panel(false);
    manual = false;
    root.classList.remove('is-manual');
    if (!visible || document.hidden) video.pause();
    else if (reduced.matches) interact();
    else video.play().catch(() => { if (!video.paused || !visible || document.hidden) return; interact(); });
  }
  root.addEventListener('pointermove', e => {
    if (e.pointerType === 'touch') return;
    if (!manual) {
      if (video.currentTime >= 5.3 && video.currentTime < 5.75) return;
      interact();
      // Match the recorded zoom instead of replaying the entrance on takeover.
      if (video.currentTime >= 1.3 && video.currentTime < 5.3) {
        panel(true);
        for (const animation of scene.getAnimations({subtree:true})) {
          animation.currentTime = (video.currentTime - 1.3) * 1000;
        }
      }
    }
    if (open) track(e);
  });
  root.addEventListener('pointerleave', e => {
    if (e.pointerType !== 'touch' && !root.querySelector(':focus-visible')) resume();
  });
  root.addEventListener('pointerdown', e => {
    if (e.pointerType !== 'touch') return;
    if (!manual || (!open && e.target !== choose)) { interact(); panel(true); }
    clearTimeout(timer);
    timer = setTimeout(resume, 6500);
  });
  choose.onclick = e => {
    interact();
    panel(true);
    if (!e.detail) popup.querySelector('button').focus();
    else if (e.pointerType !== 'touch') track(e);
  };
  popup.onclick = e => {
    const button = e.target.closest('button');
    if (!button) return;
    if (flights.includes(button) && e.pointerType === 'touch' && selected !== button) {
      highlight(button,e);
      return;
    }
    panel(false);
    if (!e.detail) choose.focus();
  };
  root.addEventListener('keydown', e => {
    if (e.key === 'Escape') { panel(false); choose.focus(); }
  });
  root.addEventListener('focusin', interact);
  root.addEventListener('focusout', () => queueMicrotask(() => {
    if (!root.matches(':focus-within,:hover') && !timer) resume();
  }));
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    resume();
  }).observe(root);
  document.addEventListener('visibilitychange', resume);
  reduced.addEventListener('change', resume);
});
