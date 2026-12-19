import { PORTRAIT_SIZE } from "./poses";

function ease(value) {
  const t = Math.max(0, Math.min(1, value));
  return t * t * (3 - 2 * t);
}

// Landmarks along each lash line, in portrait pixels [x, closed y, open y].
const lids = [
  [[480, 578, 578], [494, 586, 578], [504, 588, 569], [515, 588, 551], [535, 586, 537],
    [556, 581, 532], [576, 575, 532], [597, 568, 538], [618, 563, 553], [630, 562, 562]],
  [[719, 541, 541], [726, 540, 532], [738, 536, 508], [754, 535, 496],
    [778, 532, 486], [799, 528, 483], [824, 520, 486], [842, 512, 493], [853, 514, 495], [863, 512, 502], [870, 508, 508]],
];

// Match slopes at each landmark so the moving lash line stays curved.
function contour(points, i, axis, t) {
  const a = points[i - 1];
  const b = points[i];
  const prev = points[i - 2] ?? a;
  const next = points[i + 1] ?? b;
  const width = b[0] - a[0];
  const start = width * (b[axis] - prev[axis]) / (b[0] - prev[0]);
  const end = width * (next[axis] - a[axis]) / (next[0] - a[0]);
  return a[axis] + (b[axis] - a[axis]) * ease(t)
    + t * (1 - t) * ((1 - t) * start - t * end);
}

function prepareLids(context, draw) {
  const state = { from: "forward", to: "forward", blend: 1, gaze: { x: 0, y: 0 } };
  // Include the feathered edges of the portrait's eye mask in both poses.
  const left = 450;
  const upper = 420;
  const read = () => context.getImageData(left, upper, 441, 222);
  draw(context, state);
  const open = read();
  draw(context, { ...state, from: "closed", to: "closed" });
  const closed = read();
  const frame = context.createImageData(open);
  const stride = open.width * 4;
  const columns = [];
  for (const points of lids) {
    for (let i = 1; i < points.length; i++) {
      const [start] = points[i - 1];
      const [end] = points[i];
      for (let x = start; x < end; x++) {
        const t = (x - start) / (end - start);
        // The curls slope inward above the outer corners. Keep the warp
        // below them, even when the lashes are at their highest point.
        const top = contour(points, i, 2, t) - upper;
        const bottom = contour(points, i, 1, t) - upper;
        const clearance = Math.min(x - lids[0][0][0], lids[1].at(-1)[0] - x);
        columns.push({
          offset: (x - left) * 4,
          top, bottom,
          interior: ease(Math.min(x - points[0][0], points.at(-1)[0] - x) / 18),
          anchor: top - Math.min(35, 9 + clearance),
        });
      }
    }
  }

  return (progress) => {
    if (progress === 1) {
      context.putImageData(open, left, upper);
      return;
    }
    const turn = ease(progress / .85);
    // Blend only the skin outside the moving contour. In particular, keep
    // the outer corners on the same timeline as the upper eyelid.
    for (let i = 0; i < frame.data.length; i++) {
      frame.data[i] = closed.data[i] + (open.data[i] - closed.data[i]) * turn;
    }
    for (const { offset, bottom, top, anchor, interior } of columns) {
      const travel = bottom - top;
      const lift = travel * progress;
      const edge = bottom - lift;
      const lowerMix = turn + (1 - turn) * ease(progress / .16) * interior;
      const rotation = (1 - turn) * ease(lift / 18);
      const shadow = .28 * (1 - turn) * ease(lift / 5);
      for (let y = Math.ceil(anchor); y < frame.height; y++) {
        const index = y * stride + offset;
        const distance = y - edge;
        // Attenuate the light directly below the moving upper lashes.
        const light = 1 - shadow * ease((15 - distance) / 12);
        if (distance >= 5) {
          for (let channel = index; channel < index + 3; channel++) {
            frame.data[channel] = closed.data[channel] + (open.data[channel] * light - closed.data[channel]) * lowerMix;
          }
          continue;
        }

        // Align both lash roots to one moving edge. Hold the crease fixed
        // above it and let the lashes turn upward before the skin settles.
        const fold = Math.min(1, (y - anchor) / (edge - 5 - anchor));
        const closedY = y + lift * fold;
        const openY = y - (travel - lift) * fold;
        const a = Math.floor(closedY) * stride + offset;
        const b = Math.floor(openY) * stride + offset;
        const lashMix = turn + rotation * ease((distance + 18) / 14);
        // Reveal the stationary iris below the lashes without pulling its
        // texture down with the upper lid.
        const reveal = ease(distance / 5);
        for (let channel = 0; channel < 3; channel++) {
          const low = closed.data[a + channel];
          const high = open.data[b + channel];
          const skin = low + (closed.data[a + stride + channel] - low) * (closedY % 1);
          const lid = high + (open.data[b + stride + channel] - high) * (openY % 1);
          const lash = skin + (lid - skin) * lashMix;
          const original = closed.data[index + channel];
          const eye = original + (open.data[index + channel] * light - original) * lowerMix;
          frame.data[index + channel] = lash + (eye - lash) * reveal;
        }
      }
    }
    context.putImageData(frame, left, upper);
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
    // Lift briskly, then ease into the fully open pose before the shutter.
    const liftTime = Math.max(0, Math.min(1, (time - 460) / 600));
    const opening = (liftTime * (2 - liftTime)) ** 2;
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
    // Limit the filtered area to the visible strip while the lids move.
    const inset = time < shutter ? Math.max(0, height / 2 - closeScale * 118 - 3) : 0;
    screen.style.clipPath = `inset(${top + inset}px ${right}px ${bottom + inset}px ${left}px)`;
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
