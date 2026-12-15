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
  let lastStep = -1;
  function drawTrain(seconds) {
    const step = Math.floor(seconds * 8) % 57;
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
        c.moveTo(x + 7.1, y);
        c.arc(x, y, 7.1, 0, 2 * Math.PI);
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
  main.onpointermove = (e) => {
    if (allowed.matches && e.pointerType === "mouse") {
      const r = main.getBoundingClientRect();
      phone.style.setProperty(
        "--turn",
        ((e.clientX - r.left) / r.width - 0.5) * 34 + "deg",
      );
    }
  };
  main.onpointerleave = main.onpointercancel = () =>
    phone.style.removeProperty("--turn");
  allowed.onchange = main.onpointerleave;
})();
