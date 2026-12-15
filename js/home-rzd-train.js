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
  const engine = [
    "                  ####       ",
    " ##########       ####       ",
    " ##########        ##        ",
    "  ##     ##    ##  ##        ",
    "  ##     ##############      ",
    "  ##     ###############     ",
    "  ######################     ",
    "  ######################     ",
    "#########################    ",
    "##########################   ",
    "   ###   ###     ##   ##  #  ",
    "  ## ## ## ##   #  # #  #  # ",
    "  ## ## ## ##   #  # #  # ###",
    "   ###   ###     ##   ##     ",
  ];
  const carriage = [
    "",
    "",
    " ############################## ",
    "################################",
    "##   ##   ##   ##   ##   ##   ##",
    "##   ##   ##   ##   ##   ##   ##",
    "##   ##   ##   ##   ##   ##   ##",
    "################################",
    "################################",
    "##################################",
    "   ##   ##            ##   ##",
    "  #  # #  #          #  # #  #",
    "  #  # #  #          #  # #  #",
    "   ##   ##            ##   ##",
  ];
  const pitch = 13.95,
    radius = 5.04;
  let lastStep = -1;
  function drawTrain(seconds) {
    const step = Math.floor(seconds * 13) % 104;
    if (step === lastStep) return;
    lastStep = step;
    c.clearRect(0, 0, 741, 464);
    c.beginPath();
    for (let j = 0; j * pitch < 741; j++) {
      const k = (j + 104 - 1 - step) % 104;
      for (let r = 0; r < 14; r++) {
        const dot =
          k < 28 ? engine[r][k] : k >= 36 ? carriage[r][(k - 36) % 34] : null;
        if (dot !== "#") continue;
        const x = 4 + j * pitch,
          y = 104 + r * pitch;
        c.moveTo(x + radius, y);
        c.arc(x, y, radius, 0, 2 * Math.PI);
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
    if (visible) start = performance.now();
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
