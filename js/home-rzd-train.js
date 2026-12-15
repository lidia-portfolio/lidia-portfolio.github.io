(() => {
  const main = document.querySelector(".rzd-cover");
  const phone = main.querySelector("img");
  const grain = main.querySelector("#rzd-grain");
  const train = main.querySelector("#rzd-train");
  const noise = grain.getContext("2d"),
    g = noise.createImageData(1482, 928);
  for (let i = 0; i < g.data.length; i += 4) {
    g.data[i] = g.data[i + 1] = g.data[i + 2] = Math.random() * 255;
    g.data[i + 3] = 255;
  }
  noise.putImageData(g, 0, 0);
  const c = train.getContext("2d");
  c.scale(2, 2);
  c.fillStyle = "#fffdf7";
  c.shadowColor = "#fff9ee80";
  c.shadowBlur = 5;
  const pattern = [
    "                         #########       ",
    "                             ##          ",
    "                           ##            ",
    " #################################       ",
    "####################################     ",
    "##   ##   ##   ##   ##   ##   ###   ##   ",
    "##   ##   ##   ##   ##   ##   ####   ##  ",
    "######################################## ",
    "#########################################",
    "#########################################",
    "  #######             #######            ",
    "   ##  ##              ##  ##            ",
  ];
  function occupied(row, column) {
    const col = ((((column + 15) % 57) + 57) % 57) - 15;
    if (col >= 0) return pattern[row][col] === "#";
    if (col === -15 || row < 3) return false;
    if (row >= 10) return [3, 4, 11, 12].includes(-col);
    return (row !== 5 && row !== 6) || (col + 45) % 5 < 2;
  }
  // Every frame is a different arrangement of equal-sized dots.
  const dotRadius = 5.5, stepsPerSecond = 11;
  let lastStep = -1;
  function drawTrain(seconds) {
    const step = Math.floor(seconds * stepsPerSecond) % 57;
    if (step === lastStep) return;
    lastStep = step;
    c.clearRect(0, 0, 741, 464);
    c.beginPath();
    for (let row = 0; row < pattern.length; row++) {
      for (let j = 0; j < 42; j++) {
        const col = j + 20 - step;
        if (!occupied(row, col)) continue;
        const x = 3 + j * 18,
          y = 99 + row * 18;
        c.moveTo(x + dotRadius, y);
        c.arc(x, y, dotRadius, 0, 2 * Math.PI);
      }
    }
    c.fill();
  }
  const reduced = matchMedia("(prefers-reduced-motion:reduce)");
  let visible = false,
    frame,
    start = performance.now();
  function tick(time) {
    drawTrain((time - start) / 1000);
    frame = requestAnimationFrame(tick);
  }
  function updateMotion() {
    cancelAnimationFrame(frame);
    if (reduced.matches) drawTrain(0);
    else if (visible && !document.hidden) frame = requestAnimationFrame(tick);
  }
  reduced.addEventListener("change", updateMotion);
  document.addEventListener("visibilitychange", updateMotion);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    updateMotion();
  }).observe(main);
  const allowed = matchMedia(
    "(hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference)",
  );
  // Two critically damped springs for hover depth and horizontal tilt.
  const depth = { value: 0, velocity: 0, target: 0 };
  const tilt = { ...depth };
  let motionFrame, previousTime;
  function advance(state, speed, dt) {
    const distance = state.value - state.target;
    const impulse = state.velocity + speed * distance;
    const decay = Math.exp(-speed * dt);
    state.value = state.target + (distance + impulse * dt) * decay;
    state.velocity = (state.velocity - speed * impulse * dt) * decay;
    if (
      Math.abs(state.value - state.target) < 0.0002 &&
      Math.abs(state.velocity) < 0.002
    ) {
      state.value = state.target;
      state.velocity = 0;
    }
  }
  function animatePhone(time) {
    const dt = Math.min(0.05, Math.max(0, time - previousTime) / 1000);
    previousTime = time;
    advance(depth, depth.target ? 24 : 16, dt);
    advance(tilt, 20, dt);
    phone.style.setProperty("--scale", 1 - 0.01 * depth.value);
    phone.style.setProperty("--pitch", -1.2 * depth.value + "deg");
    phone.style.setProperty("--turn", 9 * tilt.value * depth.value + "deg");
    motionFrame = [depth, tilt].some(
      (s) => s.value !== s.target || s.velocity !== 0,
    )
      ? requestAnimationFrame(animatePhone)
      : null;
  }
  function aim(hover, position = 0) {
    depth.target = Number(hover);
    tilt.target = position;
    if (!motionFrame) {
      previousTime = performance.now();
      motionFrame = requestAnimationFrame(animatePhone);
    }
  }
  function follow(event) {
    if (!allowed.matches || event.pointerType !== "mouse") return;
    const rect = main.getBoundingClientRect();
    aim(
      true,
      Math.max(
        -1,
        Math.min(1, (2 * (event.clientX - rect.left)) / rect.width - 1),
      ),
    );
  }
  function resetPhone() {
    if (!allowed.matches || document.hidden) {
      cancelAnimationFrame(motionFrame);
      motionFrame = null;
      for (const state of [depth, tilt])
        state.value = state.target = state.velocity = 0;
      for (const key of ["--scale", "--pitch", "--turn"])
        phone.style.removeProperty(key);
    } else aim(false);
  }
  main.addEventListener("pointerenter", follow);
  main.addEventListener("pointermove", follow);
  main.addEventListener("pointerleave", resetPhone);
  main.addEventListener("pointercancel", resetPhone);
  window.addEventListener("blur", resetPhone);
  allowed.addEventListener("change", resetPhone);
  document.addEventListener("visibilitychange", resetPhone);
})();
