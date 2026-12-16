(() => {
  const root = document.querySelector('#limit-demo');
  const video = root.querySelector('video');
  const stage = root.querySelector('canvas');
  const choose = root.querySelector('.limit-choose');
  const close = root.querySelector('.limit-close');
  const replace = root.querySelector('.limit-replace');
  let gazeX = 0, gazeY = 0;
  const context = stage.getContext('2d');
  const starSize = { width: 114, height: 124 };
  const mascotPadding = 24;
  let starDensity = 1;
  let popup;
  let starBody;
  let faceLayer;
  let deformed;
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const panel = { x: 61, y: 42, scale: 1.10 };
  const restingCenter = { x: 81, y: 82 };
  const hover = {
    inside: false, enteredAt: -Infinity,
    amount: 0, lookX: 0, lookY: 0, smile: 0, lastFrame: 0
  };

  const clamp = value => Math.max(0, Math.min(1, value));
  const mix = (a, b, t) => a + (b - a) * t;
  const smooth = value => {
    const t = clamp(value);
    return t * t * (3 - 2 * t);
  };
  const envelope = (t, start, peak, end) => t < peak
    ? smooth((t - start) / (peak - start))
    : smooth((end - t) / (end - peak));

  function makeCanvas(width, height) {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    return canvas;
  }

  async function loadImage(source) {
    const image = new Image();
    image.src = source;
    await image.decode();
    return image;
  }

  function preparePopup(image) {
    const canvas = makeCanvas(image.width, image.height);
    const ctx = canvas.getContext('2d');
    const density = image.width / 480;
    ctx.drawImage(image, 0, 0);

    // Lift the flat panel tint from the gap between the original mascot and text.
    // The text and tickets use the native high-density Figma render.
    const sample = ctx.getImageData(Math.round(146 * density), 0, 1, image.height).data;
    for (let y = 0; y < Math.round(144 * density); y += 1) {
      const i = y * 4;
      ctx.fillStyle = 'rgb(' + sample[i] + ',' + sample[i + 1] + ',' + sample[i + 2] + ')';
      ctx.fillRect(Math.round(13 * density), y, Math.round(131 * density), 1);
    }
    return canvas;
  }

  function prepareStar(image) {
    starDensity = image.width / starSize.width;
    const canvas = makeCanvas(image.width, image.height);
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(image, 0, 0);
    const pixels = ctx.getImageData(0, 0, image.width, image.height);
    const rgb = new Float32Array(pixels.data);
    const scaled = value => Math.round(value * starDensity);
    const indexOf = (x, y) => (y * image.width + x) * 4;
    const bounds = { left: scaled(37), right: scaled(65), top: scaled(45), bottom: scaled(73) };
    const rounds = Math.min(2000, Math.round(360 * starDensity * starDensity));
    for (let pass = 0; pass < rounds; pass += 1) {
      for (let y = bounds.top + 1; y < bounds.bottom; y += 1) {
        for (let x = bounds.left + 1; x < bounds.right; x += 1) {
          const center = indexOf(x, y);
          for (let c = 0; c < 3; c += 1) {
            const i = center + c;
            rgb[i] = (rgb[i - 4] + rgb[i + 4] + rgb[i - image.width * 4] + rgb[i + image.width * 4]) / 4;
          }
        }
      }
    }
    pixels.data.set(rgb);
    ctx.putImageData(pixels, 0, 0);
    return canvas;
  }

  function risingPose(time) {
    // The compressed starting pose opens into one small hop at the wave's apex.
    const ascent = smooth((time - .10) / .31);
    const stretch = smooth((time - .10) / .29);
    const landing = smooth((time - .41) / .23);
    const widthSettle = smooth((time - .39) / .25);
    return {
      offsetY: mix(18, -5, ascent) + 5 * landing,
      width: mix(.80, 1.044, stretch) - .044 * widthSettle,
      opacity: smooth((time - .075) / .29)
    };
  }

  function drawFace(time) {
    const ctx = faceLayer.getContext('2d', { willReadFrequently: true });
    ctx.clearRect(0, 0, faceLayer.width, faceLayer.height);
    ctx.drawImage(starBody, 0, 0);
    ctx.save();
    const glint = envelope(time, .20, .42, .71);
    if (glint > 0) {
      const head = (18 + 99 * clamp((time - .20) / .51)) * starDensity;
      const sheen = ctx.createLinearGradient(head - 34 * starDensity, 0, head + 34 * starDensity, 0);
      sheen.addColorStop(0, 'rgba(255,235,172,0)');
      sheen.addColorStop(.5, 'rgba(255,235,172,' + .17 * glint + ')');
      sheen.addColorStop(1, 'rgba(255,235,172,0)');
      ctx.globalCompositeOperation = 'source-atop';
      ctx.fillStyle = sheen;
      ctx.fillRect(0, 0, faceLayer.width, faceLayer.height);
    }
    ctx.restore();
    ctx.save();
    ctx.scale(starDensity, starDensity);
    ctx.translate(50, 57.7);
    ctx.rotate(-.10);

    const blink = envelope(time, 1.34, 1.42, 1.51);
    const introSmile = envelope(time, .19, .43, .77);
    ctx.fillStyle = '#fff6ca';
    ctx.strokeStyle = '#fff6ca';
    ctx.shadowColor = '#fff3a8';
    ctx.shadowBlur = 2.2 * starDensity;
    ctx.lineCap = 'round';

    for (const x of [-5.8, 5.8]) {
      ctx.beginPath();
      ctx.ellipse(x + hover.lookX, -2 + hover.lookY, mix(2.1, 2.25, blink), mix(2.95, .6, blink), 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // The mouth travels with the gaze, preserving a gap below the lower eye edge.
    ctx.translate(.78 * hover.lookX, 1.04 * hover.lookY);
    ctx.lineWidth = 2.15;
    ctx.beginPath();
    ctx.moveTo(-4.8, 8.9);
    ctx.quadraticCurveTo(-2.0, 9.0 + .25 * introSmile + .69 * hover.smile,
      1.25 + .5 * hover.smile, 7.35 - .9 * introSmile - 1.65 * hover.smile);
    ctx.stroke();
    ctx.restore();
  }

  function waveTip(time) {
    // Stretch the top-facing ray from its tip while leaving the base and face still.
    const flourish = envelope(time, .20, .41, .62);
    const settle = envelope(time, .41, .61, .79);
    const length = 4.4 * flourish - 1.05 * settle;
    if (Math.abs(length) < .03) return faceLayer;
    const { width, height } = faceLayer;
    const padding = Math.round(mascotPadding * starDensity);
    const source = faceLayer.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, width, height);
    const output = deformed.getContext('2d');
    const result = output.createImageData(deformed.width, deformed.height);

    for (let y = 0; y < deformed.height; y += 1) {
      const localY = (y - padding) / starDensity;
      const verticalWeight = smooth((63 - localY) / 48);
      for (let x = 0; x < deformed.width; x += 1) {
        const localX = (x - padding) / starDensity;
        const weight = verticalWeight * Math.exp(-((localX - 88) ** 2) / 800);
        const sourceX = x - padding - length * weight * starDensity;
        const sourceY = y - padding + .38 * length * weight * starDensity;
        const x0 = Math.floor(sourceX);
        const y0 = Math.floor(sourceY);
        if (x0 < 0 || x0 >= width - 1 || y0 < 0 || y0 >= height - 1) continue;
        const fx = sourceX - x0;
        const fy = sourceY - y0;
        const i = (y0 * width + x0) * 4;
        const below = i + width * 4;
        const destination = (y * deformed.width + x) * 4;
        const a = (1 - fx) * (1 - fy) * source.data[i + 3];
        const b = fx * (1 - fy) * source.data[i + 7];
        const c = (1 - fx) * fy * source.data[below + 3];
        const d = fx * fy * source.data[below + 7];
        const alpha = a + b + c + d;
        if (alpha <= 0) continue;
        for (let channel = 0; channel < 3; channel += 1) {
          result.data[destination + channel] = (a * source.data[i + channel] +
            b * source.data[i + 4 + channel] + c * source.data[below + channel] +
            d * source.data[below + 4 + channel]) / alpha;
        }
        result.data[destination + 3] = alpha;
      }
    }
    output.putImageData(result, 0, 0);
    return deformed;
  }

  function draw(time) {
    context.setTransform(2.4, 0, 0, 2.4, 0, 0);
    context.imageSmoothingQuality = 'high';
    context.clearRect(0,0,650,505);

    const opacity = smooth(time / .18);
    const lift = panelLift(opacity);
    const x = panel.x;
    const y = panel.y + lift;
    const scale = panel.scale;
    context.save();
    context.globalAlpha = opacity;
    context.translate(x, y);
    context.scale(scale, scale);
    context.shadowColor = '#0008';
    context.shadowBlur = 40;
    context.shadowOffsetY = 10;
    context.beginPath();
    context.roundRect(0, 0, 480, 382, 32);
    context.fillStyle = "#242426";
    context.fill();
    context.shadowColor = "transparent";
    context.clip();
    context.drawImage(popup, 0, 0, 480, 382);
    const pose = risingPose(time);
    drawFace(time);
    const sprite = waveTip(time);
    const padding = sprite === deformed ? mascotPadding : 0;
    const emphasis = 1 + .028 * envelope(time, .18, .41, .76);
    context.globalAlpha *= pose.opacity;
    const lean = reducedMotion.matches ? 0 : hover.amount;
    context.translate(restingCenter.x + 2.7 * lean,
      restingCenter.y + pose.offsetY - (emphasis - 1) * 43 + 3.6 * lean);
    // Lean from a point just below centre, carrying the face and rays together.
    context.translate(0, 18);
    context.rotate(4 * Math.PI / 180 * lean);
    context.translate(0, -18);
    context.scale(pose.width * emphasis, emphasis);
    context.drawImage(sprite, -starSize.width / 2 - padding, -starSize.height / 2 - padding,
      starSize.width + 2 * padding, starSize.height + 2 * padding);
    context.restore();
  }

  function panelLift(opacity) {
    return 10 * (1 - opacity);
  }

  function updateHover(now, inside) {
    if (inside && !hover.inside) hover.enteredAt = now;
    hover.inside = inside;

    const dt = hover.lastFrame ? Math.min(40, now - hover.lastFrame) : 16;
    hover.lastFrame = now;
    const responseTime = inside ? 74 : 96;
    const mixAmount = reducedMotion.matches ? 1 : 1 - Math.exp(-dt / responseTime);
    const target = inside ? 1 : 0;
    const desiredX = inside ? 3.4 : gazeX;
    const desiredY = inside ? 5.75 : gazeY;
    hover.amount = mix(hover.amount, target, mixAmount);
    hover.lookX = mix(hover.lookX, desiredX, mixAmount);
    hover.lookY = mix(hover.lookY, desiredY, mixAmount);
    if (Math.abs(hover.amount - target) < .002) hover.amount = target;
    if (Math.abs(hover.lookX - desiredX) < .004) hover.lookX = desiredX;
    if (Math.abs(hover.lookY - desiredY) < .004) hover.lookY = desiredY;

    const elapsed = (now - hover.enteredAt) / 1000;
    const breath = reducedMotion.matches ? .64 : .61 + .21 * Math.cos((elapsed - .45) * 2 * Math.PI / 2.45);
    const desiredSmile = inside ? breath : 0;
    hover.smile = mix(hover.smile, desiredSmile, mixAmount);
    const transitioning = Math.abs(hover.amount - target) > .004 ||
      Math.abs(hover.lookX - desiredX) > .004 || Math.abs(hover.lookY - desiredY) > .004 ||
      Math.abs(hover.smile - desiredSmile) > .004 || (inside && !reducedMotion.matches);
    if (!transitioning) {
      hover.amount = target;
      hover.lookX = desiredX;
      hover.lookY = desiredY;
      hover.smile = desiredSmile;
      hover.lastFrame = 0;
    }
    return transitioning;
  }


  let visible = false, manual = false, open = false, ready = false;
  let frame = 0, start = 0, touchTimer = 0;
  function paint(now) {
    frame = 0;
    if (!manual || !open || !visible || document.hidden) return;
    const moving = updateHover(now, replace.matches(':hover, :focus-visible'));
    const time = reducedMotion.matches ? 2.55 : Math.min(2.55, (now - start) / 1000);
    draw(time);
    if (time < 2.55 || moving) schedule();
  }
  function schedule() {
    if (!frame) frame = requestAnimationFrame(paint);
  }
  function showPanel(value, animate = false) {
    open = value;
    root.classList.toggle('is-open', open);
    start = performance.now() - (animate ? 0 : 2550);
    if (open) schedule();
  }
  function interact(panelVisible = true) {
    if (!ready || !visible || manual) return;
    video.pause();
    manual = true;
    root.classList.add('is-manual');
    showPanel(panelVisible, video.currentTime < 1.42 || video.currentTime > 4.75);
  }
  function resume() {
    clearTimeout(touchTimer);
    manual = false;
    gazeX = gazeY = 0;
    root.classList.remove('is-manual');
    showPanel(false);
    if (!visible || document.hidden) {
      video.pause();
      cancelAnimationFrame(frame);
      frame = 0;
    } else if (reducedMotion.matches) {
      video.pause();
      if (ready) interact();
    } else {
      video.play().catch(() => {});
    }
  }

  // Scrolling the reel under a stationary mouse must not interrupt playback.
  root.addEventListener('pointermove', e => {
    if (e.pointerType === 'touch') return;
    if (!manual) {
      const t = video.currentTime;
      if ((t >= 1.3 && t < 1.66) || (t >= 4.76 && t < 5.08)) return;
      interact(t >= 1.66 && t < 4.76);
    }
    if (!open) return;
    const r = stage.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width * 650 - 150;
    const y = (e.clientY - r.top) / r.height * 505 - 132;
    const distance = Math.max(100, Math.hypot(x,y));
    gazeX = 4*x/distance;
    gazeY = 5*y/distance;
    schedule();
  });
  root.addEventListener('pointerleave', e => {
    if (e.pointerType !== 'touch' && !root.matches(':has(:focus-visible)')) resume();
  });
  root.addEventListener('click', e => {
    if (e.pointerType === 'touch' || (e.detail && matchMedia('(hover: none)').matches)) {
      interact();
      clearTimeout(touchTimer);
      touchTimer = setTimeout(resume, 4500);
    }
  });
  choose.onclick = e => {
    showPanel(true, true);
    if (!e.detail) replace.focus();
  };
  close.onclick = replace.onclick = e => {
    showPanel(false);
    if (!e.detail) choose.focus();
  };
  root.addEventListener('focusin', () => {
    if (!manual) interact(false);
    schedule();
  });
  root.addEventListener('focusout', () => {
    queueMicrotask(() => {
      if (!root.matches(':focus-within,:hover') && !touchTimer) resume();
    });
  });
  root.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      showPanel(false);
      choose.focus();
    }
  });
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    resume();
  }).observe(root);
  document.addEventListener('visibilitychange', resume);
  reducedMotion.addEventListener('change', resume);

  Promise.all(['panel','star'].map(name => loadImage('../assets/travel-limit-' + name + '.png')))
  .then(([panelImage, star]) => {
    popup = preparePopup(panelImage);
    starBody = prepareStar(star);
    faceLayer = makeCanvas(starBody.width, starBody.height);
    const padding = Math.round(mascotPadding * starDensity);
    deformed = makeCanvas(starBody.width + padding * 2, starBody.height + padding * 2);
    ready = true;
    if (reducedMotion.matches) resume();
  });
})();
