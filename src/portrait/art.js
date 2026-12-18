import { atlasFrames, atlasSize } from "./poses";

export const PORTRAIT_SIZE = 1254;

const faceBounds = [427, 368, 891, 832];
const facePath = "M541 436 C565 419 597 415 622 416 Q642 404 672 400 Q705 383 737 398 C755 414 772 445 800 449 C831 452 850 470 853 497 Q858 521 851 544 C840 568 846 585 858 612 Q876 648 854 691 Q837 739 793 779 Q770 797 741 800 Q711 779 673 760 Q621 738 578 727 Q567 695 541 678 Q528 663 520 651 Q516 632 510 619 Q500 600 493 579 Q485 552 510 526 Q527 508 525 479 Q525 451 541 436Z";
// Preserve the original brows, hairline and bindi across all expression sheets.
const skinBoundary = "M511 531 Q567 491 640 485 L708 469 Q776 440 845 443 L870 832 H427 V706 Q504 686 526 652 Q523 623 505 601 Q492 588 492 574 Q495 553 511 531Z";
const eyePath = "M492 577 C491 547 517 518 545 506 C579 494 605 507 628 527 Q645 548 643 578 Q628 596 578 604 Q518 617 494 594Z M713 532 Q710 497 739 473 Q772 444 810 448 Q843 452 857 480 Q860 511 836 528 Q801 545 757 556 Q721 562 713 532Z";
const detailsPath = eyePath + " M609 685 Q678 652 724 643 Q801 633 829 652 Q842 669 821 711 Q808 755 758 786 Q725 782 686 760 Q641 746 616 731Z";

const dropBounds = [874, 697, 1023, 813];
const dropPivot = [945, 702];
const dropPath = "M939 702 Q944 699 950 704 L954 707 C978 712 1000 730 1003 766 L1004 768 Q1011 775 1011 784 Q1010 791 1001 796 C988 802 979 802 970 803 C959 806 948 806 939 805 Q926 808 915 804 Q903 805 896 802 Q879 800 882 790 Q883 780 890 774 Q887 753 900 736 Q911 717 930 710 Q935 706 939 706Z";

function surface([x, y, right, bottom]) {
  const image = document.createElement("canvas");
  image.width = right - x;
  image.height = bottom - y;
  const context = image.getContext("2d");
  context.translate(-x, -y);
  return { image, context, x, y };
}

function layer(bounds, draw) {
  const result = surface(bounds);
  draw(result.context);
  return result;
}

function stamp(context, patch, opacity = 1) {
  if (opacity <= 0) return;
  context.globalAlpha = opacity;
  context.drawImage(patch.image, patch.x, patch.y);
  context.globalAlpha = 1;
}

function shape(bounds, path, feather, stroke = 0) {
  return layer(bounds, (context) => {
    const mask = new Path2D(path);
    if (feather) context.filter = `blur(${feather}px)`;
    context.fill(mask, "evenodd");
    if (stroke) {
      context.lineWidth = stroke;
      context.stroke(mask);
    }
  });
}

function mask(context, patch) {
  context.globalCompositeOperation = "destination-in";
  stamp(context, patch);
  context.globalCompositeOperation = "source-over";
}

function crop(context, image, [x, y, right, bottom]) {
  const width = right - x;
  const height = bottom - y;
  context.drawImage(image, x, y, width, height, x, y, width, height);
}

function reset({ image, context, x, y }) {
  context.clearRect(x, y, image.width, image.height);
}

function mixPatch(context, first, second, opacity) {
  stamp(context, first, 1 - opacity);
  context.globalCompositeOperation = "lighter";
  stamp(context, second, opacity);
  context.globalCompositeOperation = "source-over";
}

function makeJewelry(base, background) {
  const movingMask = shape(dropBounds, dropPath, .55);
  const replaceMask = shape(dropBounds, dropPath, 1, 9);
  // Leave the fixed connector visible above the hinge.
  replaceMask.context.clearRect(938, 697, 14, 6);
  const drop = layer(dropBounds, (context) => {
    crop(context, base, dropBounds);
    mask(context, movingMask);
  });
  const clean = layer(dropBounds, (context) => {
    crop(context, background, dropBounds);
    // Only the inner edge needs replacement hair. Keep the outer edge transparent.
    const hair = context.createLinearGradient(944, 700, 961, 712);
    hair.addColorStop(0, "black");
    hair.addColorStop(1, "transparent");
    context.globalCompositeOperation = "destination-in";
    context.fillStyle = hair;
    context.fillRect(874, 697, 149, 116);
    mask(context, replaceMask);
  });
  const portrait = layer([0, 0, PORTRAIT_SIZE, PORTRAIT_SIZE], (context) => {
    context.drawImage(base, 0, 0);
    context.globalCompositeOperation = "destination-out";
    stamp(context, replaceMask);
    context.globalCompositeOperation = "lighter";
    stamp(context, clean);
  });
  return { drop, portrait };
}

function paintJewelry(context, jewelry, swing) {
  context.save();
  context.translate(...dropPivot);
  context.rotate(swing);
  context.translate(-dropPivot[0], -dropPivot[1]);
  stamp(context, jewelry.drop);
  context.restore();
}

function paintTile(context, atlas, index, registration) {
  const [columns, rows] = atlasSize;
  const width = atlas.width / columns;
  const height = atlas.height / rows;
  const [a, b, c, d, x, y, red, green, blue] = registration;
  context.save();
  context.translate(faceBounds[0], faceBounds[1]);
  context.transform(a, b, c, d, x, y);
  context.drawImage(
    atlas, index % columns * width, Math.floor(index / columns) * height, width, height,
    0, 0, faceBounds[2] - faceBounds[0], faceBounds[3] - faceBounds[1],
  );
  context.restore();
  const pixels = context.getImageData(0, 0, context.canvas.width, context.canvas.height);
  for (let i = 0; i < pixels.data.length; i += 4) {
    if (!pixels.data[i + 3]) continue;
    const tone = Math.min(1, pixels.data[i] / 115);
    pixels.data[i] += red * tone;
    pixels.data[i + 1] += green * tone;
    pixels.data[i + 2] += blue * tone;
  }
  context.putImageData(pixels, 0, 0);
}

// Eye contours measured on a 2x crop of the registered forward and half-blink frames.
const eyes = [
  {
    x: 198, y: 235,
    open: "M78 272 C85 199 214 153 288 225 Q313 250 309 257 C251 270 85 336 78 272Z",
    half: "M79 289 C139 247 279 155 315 259 C244 279 95 324 79 289Z",
  },
  {
    x: 616, y: 136,
    open: "M510 199 C529 102 675 53 746 126 C727 182 569 200 510 199Z",
    half: "M519 203 C554 123 655 116 746 124 C714 178 590 188 519 203Z",
  },
];

function makeTrackingEyes(forward) {
  const crop = document.createElement("canvas");
  crop.width = 820;
  crop.height = 360;
  const source = crop.getContext("2d");
  source.drawImage(forward.image, 470 - forward.x, 440 - forward.y, 410, 180, 0, 0, 820, 360);

  const textures = eyes.map(({ x, y, open, half }) => {
    // Keep the original iris, pupil and catchlight. Extend the brown outer ring
    // behind the lids with samples from the visible sides of the same iris.
    const iris = document.createElement("canvas");
    iris.width = iris.height = 132;
    const brush = iris.getContext("2d");
    const pixels = source.getImageData(x - 66, y - 66, 132, 132);
    const original = pixels.data.slice();
    for (let row = 0; row < 132; row++) {
      for (let col = 0; col < 132; col++) {
        const dx = col - 66;
        const dy = row - 66;
        const radius = Math.hypot(dx, dy);
        const index = (row * 132 + col) * 4;
        const edge = Math.abs(dy + dx * .22);
        if (edge > 39 && radius < 64) {
          const sample = (66 * 132 + 66 + Math.sign(dx || 1) * Math.round(radius)) * 4;
          const mix = Math.min(1, (edge - 39) / 10);
          for (let channel = 0; channel < 3; channel++) {
            pixels.data[index + channel] += (original[sample + channel] - original[index + channel]) * mix;
          }
        }
        pixels.data[index + 3] = 255 * Math.min(1, (63 - radius) / 4);
      }
    }
    brush.putImageData(pixels, 0, 0);
    function eyelid(contour) {
      const path = new Path2D(contour);
      const shade = surface([x - 140, y - 90, x + 140, y + 90]);
      const shadow = shade.context;
      shadow.clip(path);
      shadow.strokeStyle = "#2c0d08";
      shadow.lineWidth = 18;
      shadow.filter = "blur(11px)";
      shadow.translate(0, 9);
      shadow.stroke(path);
      return { path, shade };
    }
    return { x, y, iris, open: eyelid(open), half: eyelid(half) };
  });

  return (context, gaze, lid) => {
    context.save();
    context.translate(470, 440);
    context.scale(.5, .5);
    for (const { x, y, iris, ...paths } of textures) {
      context.save();
      const { path, shade } = paths[lid];
      context.clip(path);
      const white = context.createRadialGradient(x, y + 30, 6, x, y + 10, 122);
      white.addColorStop(0, "#e3cabb");
      white.addColorStop(.65, "#bc9283");
      white.addColorStop(1, "#68382e");
      context.fillStyle = white;
      context.fill(path);
      context.drawImage(iris, x - 66 + gaze.x, y - 66 + gaze.y);
      stamp(context, shade, .86);
      context.strokeStyle = "#421b13a8";
      context.lineWidth = 4;
      context.stroke(path);
      context.restore();
    }
    context.restore();
  };
}

export function makePortraitArt({ base, half, closed, left, background, atlases }) {
  const faceMask = shape(faceBounds, facePath, 9);
  const skinLimit = shape(faceBounds, skinBoundary, 6);
  faceMask.context.filter = "none";
  mask(faceMask.context, skinLimit);
  // Keep the feathered edge entirely below the brows, even at full resolution.
  faceMask.context.clearRect(427, 368, 230, 112);
  faceMask.context.clearRect(657, 368, 234, 76);
  const eyesMask = shape(faceBounds, eyePath, 4.5);
  const details = shape(faceBounds, detailsPath, 4.5);
  const frames = new Map();

  function add(name, draw, eyesOnly) {
    const artwork = layer(faceBounds, (context) => {
      if (eyesOnly) {
        crop(context, base, faceBounds);
        const eyes = layer(faceBounds, (brush) => {
          draw(brush);
          mask(brush, eyesMask);
        });
        stamp(context, eyes);
      } else {
        draw(context);
      }
      mask(context, faceMask);
    });
    frames.set(name, artwork);
  }

  add("rest", (context) => crop(context, base, faceBounds), false);
  for (const [name, image] of [["half", half], ["closed", closed], ["left", left]]) {
    add(name, (context) => crop(context, image, faceBounds), true);
  }
  for (const [name, [sheet, index, transform]] of Object.entries(atlasFrames)) {
    add(name, (context) => paintTile(context, atlases[sheet], index, transform), sheet.startsWith("gaze"));
  }

  const paintEyes = makeTrackingEyes(frames.get("forward"));
  // Borrow the lift in the cheeks from the smile sheet and leave the original
  // closed lips, eyelids and moving pupils intact.
  const cheekMask = shape(faceBounds,
    "M514 634 Q540 606 582 606 Q608 610 617 629 Q611 652 577 663 Q546 657 525 649Z M790 592 Q798 559 839 552 Q856 563 852 597 Q834 627 798 624Z", 12);
  const smileCheeks = layer(faceBounds, (context) => {
    stamp(context, frames.get("hearts"));
    mask(context, cheekMask);
  });
  // These expressions pull the painted brows down into the normal eyelid area.
  // Use the clean closed lids as a backing so the resting pupils cannot show through.
  const lowerFace = shape(faceBounds,
    "M465 626 Q550 629 631 602 L702 563 Q786 563 870 535 V832 H465Z", 5);
  for (const name of ["scrunch", "sneeze"]) {
    const expression = frames.get(name);
    mask(expression.context, lowerFace);
    frames.set(name, layer(faceBounds, (context) => {
      stamp(context, frames.get("closed"));
      stamp(context, expression);
    }));
  }

  const transition = surface(faceBounds);
  const sharpFeatures = surface(faceBounds);
  const jewelry = makeJewelry(base, background);

  return function draw(context, { from, to, blend, swing = 0, smile = 0, gaze }) {
    context.clearRect(0, 0, PORTRAIT_SIZE, PORTRAIT_SIZE);
    stamp(context, jewelry.portrait);
    const first = frames.get(from) ?? frames.get("rest");
    const second = frames.get(to) ?? frames.get("rest");
    if (first === second || blend >= 1) {
      stamp(context, second);
    } else if (blend <= 0) {
      stamp(context, first);
    } else {
      reset(transition);
      mixPatch(transition.context, first, second, blend);

      // Both eyes and the lips come from one pose even halfway through a transition.
      // Dissolve the low-contrast surrounding skin without stacking pupils or teeth.
      reset(sharpFeatures);
      stamp(sharpFeatures.context, blend < .5 ? first : second);
      mask(sharpFeatures.context, details);
      transition.context.globalCompositeOperation = "destination-out";
      stamp(transition.context, details);
      transition.context.globalCompositeOperation = "lighter";
      stamp(transition.context, sharpFeatures);
      transition.context.globalCompositeOperation = "source-over";
      stamp(context, transition);
    }
    const pose = blend < .5 ? from : to;
    stamp(context, smileCheeks, smile * .62);
    if (gaze && (pose === "forward" || pose === "half")) {
      paintEyes(context, gaze, pose === "half" ? "half" : "open");
    }
    paintJewelry(context, jewelry, swing);
  };
}
