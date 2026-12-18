import { PORTRAIT_SIZE } from "./art";

function ease(value) {
  const t = Math.max(0, Math.min(1, value));
  return t * t * (3 - 2 * t);
}

// Landmarks along each lash line, in portrait pixels [x, closed y, open y].
const lids = [
  [[481, 584, 584], [502, 587, 571], [515, 587, 548], [535, 586, 536],
    [556, 581, 532], [576, 575, 532], [597, 568, 538], [619, 562, 558], [631, 561, 561]],
  [[719, 541, 541], [726, 540, 532], [738, 536, 508], [754, 535, 496],
    [778, 532, 486], [799, 528, 483], [824, 520, 486], [845, 510, 499], [861, 503, 503]],
];

function prepareLids(context, draw) {
  const state = { from: "forward", to: "forward", blend: 1, gaze: { x: 0, y: 0 } };
  const read = () => context.getImageData(475, 445, 394, 175);
  draw(context, state);
  const open = read();
  draw(context, { ...state, from: "closed", to: "closed" });
  const closed = read();
  const frame = read();
  const stride = open.width * 4;
  const columns = [];
  for (const points of lids) {
    for (let i = 1; i < points.length; i++) {
      const [start, low, high] = points[i - 1];
      const [end, nextLow, nextHigh] = points[i];
      for (let x = start; x < end; x++) {
        const t = (x - start) / (end - start);
        columns.push({
          offset: (x - 475) * 4,
          bottom: low + t * (nextLow - low) - 445,
          top: high + t * (nextHigh - high) - 445,
        });
      }
    }
  }

  return (progress) => {
    if (progress === 1) {
      draw(context, state);
      return;
    }
    // Lift the lash line over stationary irises. Only the upper lid folds.
    const turn = ease((progress - .26) / .65);
    for (const { offset, bottom, top } of columns) {
      const height = bottom - top;
      const edge = bottom - height * progress;
      for (let y = 0; y < frame.height; y++) {
        const index = y * stride + offset;
        if (y > edge + 12) {
          const mix = ease(progress / .22);
          for (let channel = index; channel < index + 3; channel++) {
            frame.data[channel] = closed.data[channel] * (1 - mix) + open.data[channel] * mix;
          }
          continue;
        }
        const fold = Math.min(1, y / Math.max(1, edge - 4));
        const closedY = y + height * progress * fold;
        const openY = Math.max(0, y - height * (1 - progress) * fold);
        const a = Math.floor(closedY) * stride + offset;
        const b = Math.floor(openY) * stride + offset;
        const reveal = ease((y - edge - 3) / 8) * ease(progress / .22);
        const mix = turn + (1 - turn) * reveal;
        for (let channel = 0; channel < 3; channel++) {
          const low = closed.data[a + channel];
          const high = open.data[b + channel];
          const skin = low + (closed.data[a + stride + channel] - low) * (closedY % 1);
          const lid = high + (open.data[b + stride + channel] - high) * (openY % 1);
          const iris = open.data[index + channel];
          const lifted = lid + (iris - lid) * reveal;
          frame.data[index + channel] = skin + (lifted - skin) * mix;
        }
      }
    }
    context.putImageData(frame, 475, 445);
  };
}

export function startReveal(intro, canvas, draw, finish) {
  const screen = intro.parentElement;
  const cinema = screen.parentElement;
  const hero = cinema.parentElement;
  const stage = canvas.closest(".hero-stage");
  const lift = prepareLids(intro.getContext("2d", { willReadFrequently: true }), draw);
  let previous;
  let time = 0;
  let opened = false;
  let request;

  function animate() {
    // Texture preparation can leave the first animation timestamp a frame behind.
    const now = performance.now();
    time += Math.min(50, now - (previous ?? now));
    previous = now;
    const width = screen.clientWidth;
    const height = screen.clientHeight;
    const target = canvas.getBoundingClientRect();
    const frame = stage.getBoundingClientRect();
    const opening = ease((time - 460) / 600);
    // Hold the framing briefly after the eyes open, like a still photograph.
    const shutter = 1110;
    const pull = 1 - (1 - ease((time - 1330) / 1060)) ** 1.7;
    const aperture = 1 - (1 - ease((time - 1380) / 960)) ** 1.7;
    const develop = ease((time - 1330) / 380);
    const monochrome = (.18 + .82 * ease((time - shutter) / 75)) * (1 - develop);
    const exposure = .23 * ease((time - shutter) / 55) * (1 - ease((time - shutter - 55) / 205));
    const closeScale = Math.min(width / (width < height ? 610 : 835), height / 490);
    const finalScale = target.width / PORTRAIT_SIZE;
    const scale = closeScale * Math.pow(finalScale / closeScale, pull);
    const slit = closeScale * (110 + opening * 8);
    const gap = slit * ease(time / 330) + (height / 2 + 2 - slit) * aperture;
    const x = width / 2 + (target.left + 674 * finalScale - width / 2) * pull;
    const y = height / 2 + (target.top + 493 * finalScale - height / 2) * pull;
    const angle = 6 * (1 - pull);
    const crop = ease((time - 1640) / 460);
    const top = crop * frame.top;
    const bottom = crop * Math.max(0, height - frame.bottom);
    screen.style.setProperty("--wash", 1 - ease((time - 1620) / 390));
    screen.style.setProperty("--photo-light", .66 * (1 - develop));
    screen.style.setProperty("--exposure", exposure);
    screen.style.setProperty("--capture-width", `${closeScale * 485}px`);
    screen.style.setProperty("--capture-height", `${closeScale * 194}px`);
    const frameMark = ease((time - shutter) / 90) * (1 - ease((time - 1310) / 230));
    screen.style.setProperty("--capture-mark", frameMark);
    const side = ease((time - 1740) / 360);
    const left = side * (frame.left + 1);
    const right = side * (width - frame.right + 1);
    screen.style.clipPath = `inset(${top}px ${right}px ${bottom}px ${left}px)`;
    intro.style.transform = `translate(${x}px, ${y}px) rotate(${angle}deg) scale(${scale}) translate(-674px, -493px)`;
    screen.style.filter = monochrome > 0 ? `grayscale(${monochrome}) contrast(${1 + .12 * monochrome})` : "";
    cinema.style.setProperty("--aperture", `${gap}px`);
    hero.style.setProperty("--credits", ease((time - 1780) / 530));
    if (opening > 0 && !opened) {
      lift(opening);
      opened = opening === 1;
    }
    if (pull === 1) finish();
    else request = requestAnimationFrame(animate);
  }

  request = requestAnimationFrame(animate);
  return () => {
    cancelAnimationFrame(request);
    hero.style.removeProperty("--credits");
  };
}
