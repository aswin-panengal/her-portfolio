import { makePortraitArt, PORTRAIT_SIZE } from "./art";
import { atlasNames } from "./poses";
import { startReveal } from "./reveal";

const PATH = `${import.meta.env.BASE_URL}portrait/`;
const resting = "forward";
const gazeFrames = new Set(["forward", "left-level", "right", "left", "up-left", "up", "up-right-high"]);
const idleWait = () => 27000 + Math.random() * 13000;

const idleActs = [
  [["soft-lid", 240], ["sneeze-ready", 200], ["yawn", 900], ["sneeze-ready", 130], ["soft-lid", 700]],
  [["left-level", 520], ["right", 600], ["left-level", 400], [resting, 260]],
  [["smug", 520], ["winkr", 420], ["kiss", 560], ["warm-smile", 900], ["shy", 620]],
  [["left", 200], ["up-left", 95], ["up", 140], ["up-right-high", 105], [resting, 85], ["right", 240], ["deadpan", 700]],
  [["whistle", 690], ["fish", 270], ["whistle", 620]],
  [["soft-lid", 650], ["closed", 490], ["half", 350], ["closed", 1000], ["snore", 1800], ["shock", 550]],
  [["winkl", 340]],
  [["fish", 650], ["puff", 650], ["laugh", 710]],
  [["stars", 900]],
  [["raised", 480], ["cry", 1050], ["shy", 560]],
  [["shock", 220], ["scared", 450], ["scrunch", 350], ["sick", 420]],
];
const sneeze = [["sneeze-ready", 380], ["half", 120], ["sneeze-ready", 500], ["sneeze", 260], ["dizzy", 580], ["shy", 620]];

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

async function load(name) {
  const image = new Image();
  image.src = `${PATH}${name}.webp`;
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
  if (previous === "closed" || next === "closed" || previous === "half" || next === "half") return 34;
  if (gazeFrames.has(previous) && gazeFrames.has(next)) return 43;
  return 70;
}

export function mountPortrait({ stage, wrap, canvas, contact, intro, onReveal }) {
  const context = canvas.getContext("2d");
  if (!context) return onReveal();
  const controller = new AbortController();
  const { signal } = controller;
  let draw;
  let hit = () => false;
  let raf = 0;
  let visible = true;
  let dirty = true;
  let bounds;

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
  let nextIdle = performance.now() + idleWait();
  let idleIndex = 0;
  let act = null;
  let tap = null;
  let press = null;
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
    bounds = canvas.getBoundingClientRect();
    const scaling = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(bounds.width * scaling);
    canvas.height = Math.round(bounds.height * scaling);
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

  function interact(now) {
    if (act?.idle) act = null;
    nextIdle = now + idleWait();
  }

  function leave() {
    pointer = null;
    previousX = undefined;
    overFace = false;
    zone = null;
    swingHovered = false;
    delete stage.dataset.gaze;
  }

  stage.addEventListener("pointermove", (event) => {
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
    const now = performance.now();
    interact(now);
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
      zoneSince = now;
    }
  }, { signal });
  stage.addEventListener("pointerleave", leave, { signal });
  window.addEventListener("blur", () => {
    leave();
    press = null;
    contactHover = false;
  }, { signal });
  wrap.addEventListener("pointerdown", (event) => {
    if (!draw || !event.isPrimary || event.button !== 0) return;
    const [x, y] = position(event);
    if (overEarring(x, y)) {
      nudge(state.swing > 0 || (!state.swing && x < 945) ? -2.6 : 2.6);
      return;
    }
    if (hit(x, y)) press = { id: event.pointerId, x, y, time: performance.now() };
  }, { signal });
  window.addEventListener("pointercancel", (event) => {
    if (press?.id === event.pointerId) press = null;
  }, { signal });
  window.addEventListener("pointerup", (event) => {
    if (press?.id !== event.pointerId) return;
    const { x, y, time } = press;
    press = null;
    const now = performance.now();
    const target = zoneAt(x, y);
    if (!target) return;
    const [upX, upY] = position(event);
    const moved = Math.hypot(upX - x, upY - y);
    if (moved > 65 && event.pointerType === "touch") return;
    nudge(x < 674 ? -.85 : .85);
    interact(now);
    act = null;
    tap = null;
    if (moved > 65) tap = { name: moved > 135 ? "scared" : "scrunch", until: now + 850 };
    else if (now - time > 400) tap = { name: "closed", until: now + 360 };
    else if (target === "nose") act = { frames: sneeze, index: 0, since: now };
    else tap = { name: tapFaces[target], until: now + 960 };
  }, { signal });

  contact.addEventListener("pointerenter", (event) => {
    if (event.pointerType === "touch") return;
    contactHover = true;
    interact(performance.now());
  }, { signal });
  contact.addEventListener("pointerleave", () => {
    if (!contactHover) return;
    contactHover = false;
  }, { signal });
  contact.addEventListener("focus", () => {
    contactFocus = contact.matches(":focus-visible");
    interact(performance.now());
  }, { signal });
  contact.addEventListener("blur", () => { contactFocus = false; }, { signal });

  function moodAt(now) {
    if (contactHover || contactFocus) return "warm-smile";
    if (tap && tap.until > now) return tap.name;
    if (!act && !press && !pointer && now >= nextIdle) {
      act = { frames: idleActs[idleIndex++ % idleActs.length], index: 0, since: now, idle: true };
      nextIdle = now + idleWait();
    }
    if (act) {
      let [mood, duration] = act.frames[act.index];
      while (now - act.since >= duration) {
        act.since += duration;
        act.index++;
        const next = act.frames[act.index];
        if (!next) {
          act = null;
          break;
        }
        [mood, duration] = next;
      }
      if (act) return mood;
    }
    return pointer && now - zoneSince > 180 ? hoverFaces[zone] : undefined;
  }

  function frame(now) {
    raf = requestAnimationFrame(frame);
    if (!visible || !draw || !bounds || !canvas.width) return;
    if (opening) {
      if (dirty) {
        draw(context, state);
        canvas.dataset.ready = "true";
        dirty = false;
      }
      return;
    }

    const elapsed = now - lastFrame;
    if (trackEyes(state.gaze, pointer, elapsed)) dirty = true;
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
      if (!mood || gazeFrames.has(mood)) blinkFrom = now;
      nextBlink = now + 2900 + Math.random() * 3200;
    }
    const blink = blinkPose(now - blinkFrom);
    const idleGaze = !mood || gazeFrames.has(mood);
    const target = (idleGaze && blink) || mood || resting;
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
    if (!dirty) return;
    draw(context, state);
    canvas.dataset.ready = "true";
    dirty = false;
  }

  // Load the sheets together so the static image can stay visible if any asset fails.
  Promise.all([
    load("rest"), load("half-blink"), load("blink"), load("gaze-left"), load("without-drop"),
    ...atlasNames.map((name) => load(`poses/${name}`)),
  ])
    .then(([base, half, closed, left, background, ...sheets]) => {
      if (signal.aborted) return;
      const atlases = Object.fromEntries(atlasNames.map((name, index) => [name, sheets[index]]));
      draw = makePortraitArt({ base, half, closed, left, background, atlases });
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
