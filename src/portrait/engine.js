import { makePortraitArt } from "./art";
import { mountCheek } from "./cheek";
import { atlasNames, PORTRAIT_SIZE, tugPose } from "./poses";
import { startReveal } from "./reveal";

const resting = "forward";

function trackEyes(gaze, pointer, elapsed) {
  const dx = pointer ? pointer[0] - 674 : 0;
  const dy = pointer ? pointer[1] - 533 : 0;
  // Saturate smoothly at the lid boundaries and account for the tilt of the face.
  const distance = Math.hypot(dx, dy, 210);
  const x = 51 * dx / distance;
  const y = 21 * dy / distance - x * .18;
  const follow = 1 - Math.exp(-elapsed / 46);
  const moving = Math.hypot(x - gaze.x, y - gaze.y) > .08;
  if (moving) {
    gaze.x += (x - gaze.x) * follow;
    gaze.y += (y - gaze.y) * follow;
  }
  return moving;
}

const hoverFaces = { leftEye: "winkl", rightEye: "winkr", mouth: "kiss" };
const tapFaces = { forehead: "angry", leftEye: "winkl", rightEye: "winkr", mouth: "kiss", cheek: "puff", chin: "laugh" };
// Hit areas use the source image's 1254px coordinates. The first match wins.
// The nose stays in the map to keep that area separate from nearby tap zones.
const zones = [
  ["leftEye", 556, 551, 72, 46],
  ["rightEye", 788, 499, 71, 45],
  ["forehead", 645, 435, 137, 77],
  ["mouth", 722, 698, 100, 41],
  ["nose", 696, 619, 50, 53],
  ["chin", 771, 755, 58, 41],
  ["cheek", 807, 593, 76, 71],
  ["cheek", 571, 633, 59, 54],
];

function zoneAt(x, y) {
  return zones.find(([, cx, cy, rx, ry]) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1)?.[0];
}

function overEarring(x, y) {
  return ((x - 947) / 72) ** 2 + ((y - 732) / 83) ** 2 <= 1;
}

async function load(src) {
  const image = new Image();
  image.src = `${import.meta.env.BASE_URL}${src}`;
  await image.decode();
  return image;
}

function portraitHitTest(base) {
  const size = 128;
  const sample = document.createElement("canvas");
  sample.width = sample.height = size;
  const context = sample.getContext("2d");
  context.drawImage(base, 0, 0, size, size);
  const pixels = context.getImageData(0, 0, size, size).data;
  return (x, y) => {
    if (x < 0 || y < 0 || x >= PORTRAIT_SIZE || y >= PORTRAIT_SIZE) return false;
    const col = Math.floor(x * size / PORTRAIT_SIZE);
    const row = Math.floor(y * size / PORTRAIT_SIZE);
    return pixels[(row * size + col) * 4 + 3] > 95;
  };
}

function blinkPose(elapsed) {
  if (elapsed < 0) return null;
  if (elapsed < 49) return "half";
  if (elapsed < 120) return "closed";
  if (elapsed < 169) return "half";
  return null;
}

function fadeDuration(previous, next) {
  if (previous === tugPose || next === tugPose) return 130;
  if (previous === "closed" || next === "closed" || previous === "half" || next === "half") return 34;
  return 70;
}

export function mountPortrait({ stage, wrap, canvas, portraitSrc, contact, intro, onReveal }) {
  const context = canvas.getContext("2d");
  if (!context) return onReveal();
  const controller = new AbortController();
  const { signal } = controller;
  let draw;
  let hit = () => false;
  let raf = 0;
  let visible = true;
  let dirty = true;
  let cheek;

  const state = { gaze: { x: 0, y: 0 }, from: resting, to: resting, blend: 1, swing: 0, smile: 0 };
  let targetSince = -Infinity;
  let lastFrame = performance.now();
  let pointer = null;
  let zone = null;
  let zoneSince = 0;
  let contactHover = false;
  let contactFocus = false;
  let swingVelocity = 0;
  let previousX;
  let overFace = false;
  function nudge(strength) {
    swingVelocity = Math.max(-2.8, Math.min(2.8, swingVelocity + strength));
  }

  let swingHovered = false;
  let blinkFrom = Infinity;
  let nextBlink = performance.now() + 2400;
  let tap = null;
  let press = null;
  let cheekPulls = [];
  let cheekPoseUntil = 0;
  let cheekAngryUntil = 0;
  let opening = Boolean(intro);
  let cancelReveal;
  let revealTimeout;
  const skip = new AbortController();
  function finishReveal() {
    if (!opening) return;
    opening = false;
    clearTimeout(revealTimeout);
    cancelReveal?.();
    skip.abort();
    lastFrame = performance.now();
    nextBlink = lastFrame + 2400;
    onReveal();
  }

  if (opening) {
    for (const event of ["scroll", "pointerdown", "keydown", "pagehide"]) {
      window.addEventListener(event, finishReveal, { capture: true, signal: skip.signal });
    }
    revealTimeout = setTimeout(finishReveal, 3500);
  }

  const resize = new ResizeObserver(() => {
    const bounds = canvas.getBoundingClientRect();
    const scaling = Math.min(window.devicePixelRatio || 1, 2);
    const width = Math.round(bounds.width * scaling);
    const height = Math.round(bounds.height * scaling);
    if (canvas.width === width && canvas.height === height && canvas.hasAttribute("data-ready")) return;
    delete canvas.dataset.ready;
    canvas.width = width;
    canvas.height = height;
    context.setTransform(canvas.width / PORTRAIT_SIZE, 0, 0, canvas.height / PORTRAIT_SIZE, 0, 0);
    dirty = true;
  });
  resize.observe(canvas);

  const intersection = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) dirty = true;
  });
  intersection.observe(wrap);

  function position(event) {
    const rect = canvas.getBoundingClientRect();
    return [(event.clientX - rect.left) * PORTRAIT_SIZE / rect.width, (event.clientY - rect.top) * PORTRAIT_SIZE / rect.height];
  }

  function leave() {
    pointer = null;
    previousX = undefined;
    overFace = false;
    zone = null;
    swingHovered = false;
    delete stage.dataset.gaze;
  }

  function cancelPress() {
    const id = press?.id;
    if (press?.dragging) cheekPoseUntil = performance.now() + 105;
    press = null;
    cheek?.release();
    if (id !== undefined && wrap.hasPointerCapture(id)) wrap.releasePointerCapture(id);
  }

  stage.addEventListener("pointermove", (event) => {
    if (press?.grip && press.id === event.pointerId) {
      const [x, y] = position(event);
      const dx = x - press.x;
      const dy = y - press.y;
      if (press.dragging || Math.hypot(dx, dy) > press.slack) {
        if (!press.dragging) blinkFrom = Infinity;
        press.dragging = true;
        if (event.pointerType !== "touch") pointer = [x, y];
        zone = null;
        press.pull = Math.max(press.pull, cheek.drag(dx, dy, press.slack) ?? 0);
        return;
      }
    }
    if (event.pointerType === "touch") return;
    const [x, y] = position(event);
    contactFocus = false;
    pointer = [x, y];
    if (opening) return;
    const overPortrait = hit(x, y);
    const { left, width } = stage.getBoundingClientRect();
    const horizontal = (event.clientX - left) / width;
    const side = horizontal < .39 ? "left" : horizontal > .61 ? "right" : "";
    if (stage.dataset.gaze !== side) stage.dataset.gaze = side;
    const nearDrop = overEarring(x, y);
    const nearFace = ((x - 690) / 205) ** 2 + ((y - 570) / 232) ** 2 < 1;
    const direction = previousX !== undefined && x < previousX ? 1 : -1;
    if (!event.buttons) {
      if (nearDrop && !swingHovered) nudge(direction * 2.1);
      else if (nearFace && !overFace) nudge(direction * .85);
    }
    overFace = nearFace;
    swingHovered = nearDrop;
    previousX = x;
    const nextZone = overPortrait ? zoneAt(x, y) : null;
    if (nextZone !== zone) {
      zone = nextZone;
      zoneSince = performance.now();
    }
  }, { signal });
  stage.addEventListener("pointerleave", leave, { signal });
  window.addEventListener("blur", () => {
    leave();
    cancelPress();
    contactHover = false;
  }, { signal });
  wrap.addEventListener("pointerdown", (event) => {
    if (!draw || !event.isPrimary || event.button !== 0) return;
    const [x, y] = position(event);
    if (event.target === cheek?.grip) {
      press = {
        id: event.pointerId, x, y, time: performance.now(), grip: true, pull: 0,
        slack: 5 * PORTRAIT_SIZE / canvas.getBoundingClientRect().width,
      };
      wrap.setPointerCapture(event.pointerId);
      return;
    }
    if (overEarring(x, y)) {
      nudge(state.swing > 0 || (!state.swing && x < 945) ? -2.6 : 2.6);
      return;
    }
    if (hit(x, y)) press = { id: event.pointerId, x, y, time: performance.now() };
  }, { signal });
  window.addEventListener("pointercancel", (event) => {
    if (press?.id === event.pointerId) cancelPress();
  }, { signal });
  wrap.addEventListener("lostpointercapture", (event) => {
    if (event.target === wrap && press?.id === event.pointerId) cancelPress();
  }, { signal });
  window.addEventListener("pointerup", (event) => {
    if (press?.id !== event.pointerId) return;
    const { x, y, time, grip, dragging, pull } = press;
    press = null;
    const now = performance.now();
    if (dragging) {
      cheek.release();
      cheekPoseUntil = now + (pull >= 16 ? 220 : 105);
      nextBlink = cheekPoseUntil + 900;
      if (pull >= 16) {
        cheekPulls = cheekPulls.filter((at) => now - at < 14000);
        cheekPulls.push(now);
        if (cheekPulls.length >= 5) cheekAngryUntil = now + 880;
      }
      const stageRect = stage.getBoundingClientRect();
      if (event.clientX < stageRect.left || event.clientX > stageRect.right ||
          event.clientY < stageRect.top || event.clientY > stageRect.bottom) leave();
      return;
    }
    const reaction = tapFaces[grip ? "cheek" : zoneAt(x, y)];
    if (!reaction) return;
    const [upX, upY] = position(event);
    const moved = Math.hypot(upX - x, upY - y);
    if (moved > 65 && event.pointerType === "touch") return;
    nudge(x < 674 ? -.85 : .85);
    cheekPoseUntil = cheekAngryUntil = 0;
    if (moved > 65) tap = { name: moved > 135 ? "scared" : "scrunch", until: now + 850 };
    else if (now - time > 400) tap = { name: "closed", until: now + 360 };
    else tap = { name: reaction, until: now + 960 };
  }, { signal });

  contact.addEventListener("pointerenter", (event) => {
    if (event.pointerType === "touch") return;
    contactHover = true;
  }, { signal });
  contact.addEventListener("pointerleave", () => { contactHover = false; }, { signal });
  contact.addEventListener("focus", () => {
    contactFocus = contact.matches(":focus-visible");
  }, { signal });
  contact.addEventListener("blur", () => { contactFocus = false; }, { signal });

  function moodAt(now) {
    if (press?.dragging || now < cheekPoseUntil) return tugPose;
    if (contactHover || contactFocus) return "warm-smile";
    if (now < cheekAngryUntil) return "angry";
    if (tap && tap.until > now) return tap.name;
    return pointer && now - zoneSince > 180 ? hoverFaces[zone] : undefined;
  }

  function frame(now) {
    raf = requestAnimationFrame(frame);
    if (!visible || !draw || !canvas.width || !canvas.height) return;
    if (opening) {
      if (dirty) {
        draw(context, state);
        canvas.dataset.ready = "true";
        dirty = false;
      }
      return;
    }

    const elapsed = now - lastFrame;
    lastFrame = now;
    const expression = moodAt(now);
    const smiling = expression === "warm-smile";
    const mood = smiling ? undefined : expression;
    const smileTarget = smiling ? 1 : 0;
    const delta = smileTarget - state.smile;
    if (delta) {
      state.smile = Math.abs(delta) < .005
        ? smileTarget
        : state.smile + delta * (1 - Math.exp(-elapsed / (smiling ? 100 : 135)));
      dirty = true;
    }
    if (now >= nextBlink) {
      if (!mood) blinkFrom = now;
      nextBlink = now + 2900 + Math.random() * 3200;
    }
    const target = mood || blinkPose(now - blinkFrom) || resting;
    if (state.to !== target) {
      state.from = state.blend >= .5 ? state.to : state.from;
      state.to = target;
      dirty = true;
      targetSince = now;
    }
    const progress = Math.min(1, (now - targetSince) / fadeDuration(state.from, state.to));
    const blend = progress * progress * (3 - 2 * progress);
    if (state.blend !== blend) dirty = true;
    state.blend = blend;
    const leavingTug = state.from === tugPose && blend < 1;
    if (target !== tugPose && !leavingTug && trackEyes(state.gaze, pointer, elapsed)) dirty = true;

    // Exact damped pendulum solution keeps the pivot steady across frame rates.
    if (swingVelocity || state.swing) {
      const seconds = elapsed / 1000;
      const decay = Math.exp(-3.5 * seconds);
      const phase = 15 * seconds;
      const amplitude = (swingVelocity + 3.5 * state.swing) / 15;
      const angle = decay * (state.swing * Math.cos(phase) + amplitude * Math.sin(phase));
      swingVelocity = 15 * decay * (amplitude * Math.cos(phase) - state.swing * Math.sin(phase)) - 3.5 * angle;
      state.swing = angle;
      if (Math.hypot(angle, swingVelocity / 15) < .0005) {
        state.swing = 0;
        swingVelocity = 0;
      }
      dirty = true;
    }
    const stretched = cheek?.step(elapsed);
    if (dirty) {
      draw(context, state);
      canvas.dataset.ready = "true";
      dirty = false;
      cheek?.paint(true);
    } else if (stretched) {
      cheek.paint(false);
    }
  }

  // Keep the static portrait visible until every registered pose is ready.
  Promise.all([
    load(portraitSrc),
    load("portrait/half-blink.webp"),
    load("portrait/blink.webp"),
    load("portrait/without-drop.webp"),
    ...atlasNames.map((name) => load(`portrait/poses/${name}.webp`)),
  ])
    .then(([base, half, closed, background, ...sheets]) => {
      if (signal.aborted) return;
      const atlases = Object.fromEntries(atlasNames.map((name, index) => [name, sheets[index]]));
      draw = makePortraitArt({ base, half, closed, background, atlases });
      cheek = mountCheek(wrap, canvas, signal);
      hit = portraitHitTest(base);
      raf = requestAnimationFrame(frame);
      if (opening) {
        clearTimeout(revealTimeout);
        cancelReveal = startReveal(intro, canvas, draw, finishReveal);
      }
    })
    .catch(() => {
      if (!signal.aborted) finishReveal();
    });

  return () => {
    controller.abort();
    cancelPress();
    clearTimeout(revealTimeout);
    skip.abort();
    cancelReveal?.();
    leave();
    cancelAnimationFrame(raf);
    resize.disconnect();
    intersection.disconnect();
    delete canvas.dataset.ready;
  };
}
