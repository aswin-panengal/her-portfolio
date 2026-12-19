import { atlasFrames, atlasSize, PORTRAIT_SIZE, tugPose } from "./poses";

const faceBounds = [427, 368, 891, 832];
// The blink is registered to the master, including the fine curls crossing the
// outer corners. Cover the resting lashes and creases before adding any tile.
const socketPath = "M453 558 Q477 473 575 486 Q649 480 661 560 Q650 618 538 629 Q455 640 453 558Z M688 534 Q690 430 782 427 Q852 410 875 489 Q883 554 763 571 Q697 580 688 534Z";
// Keep the tile inside the two curls. The lower edges include the tips of the
// closed lashes so they cannot peek out below an open eye.
const eyePath = "M482 559 Q501 528 516 509 Q600 478 651 543 Q648 585 610 591 Q538 618 501 610 Q483 591 482 559Z M699 534 Q704 461 792 444 Q848 471 864 499 Q866 530 825 544 Q775 564 715 557Z";
// Feather onto the cheek above the knuckles. Some tiles include a second
// outline of the hand higher than the one in the master portrait.
const facePath = "M526 552 Q634 539 711 501 L838 511 Q830 558 850 607 Q876 648 854 691 Q837 739 793 779 Q770 797 741 800 Q711 779 673 760 Q636 745 607 717 Q597 679 547 650 Q535 610 514 583Z";
const nosePath = "M655 572 Q679 554 711 562 Q737 570 753 601 Q767 626 744 644 Q711 661 679 650 Q650 643 640 621 Q634 596 655 572Z";
const mouthPath = "M609 685 Q660 656 707 658 Q788 635 829 652 Q842 669 821 711 Q808 755 758 786 Q725 782 686 760 Q641 746 616 731Z";
// Follow the lowered brows, then keep the original curl
// below the outer lashes on both uses of the scrunch artwork.
const tugLimit = "M460 550 Q540 515 612 531 Q660 542 706 514 Q797 448 866 458 V832 H580 L530 607 Q510 596 491 596 L460 585Z";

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

// Draw only the soft shadow of the path. Canvas filter can silently leave
// hard edges on WebKit. Shadow offsets are independent of the transform.
function featherPath(context, radius, color, draw) {
  const offset = context.canvas.width * 2;
  context.save();
  context.translate(-offset, 0);
  context.shadowOffsetX = offset;
  context.shadowColor = color;
  context.shadowBlur = radius * 2;
  draw();
  context.restore();
}

function shape(bounds, path, feather, stroke = 0) {
  return layer(bounds, (context) => {
    const mask = new Path2D(path);
    featherPath(context, feather, "black", () => {
      context.fill(mask, "evenodd");
      if (stroke) {
        context.lineWidth = stroke;
        context.stroke(mask);
      }
    });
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
    context.globalCompositeOperation = "source-over";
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
    half: "M78 289 C140 245 277 155 315 259 C239 279 104 320 78 289Z",
  },
  {
    x: 616, y: 136,
    open: "M510 199 C529 102 675 53 746 126 C727 182 569 200 510 199Z",
    half: "M518 204 C556 124 657 116 750 124 C732 176 591 193 518 204Z",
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
      shadow.lineWidth = 18;
      shadow.translate(0, 9);
      featherPath(shadow, 11, "#2c0d08", () => shadow.stroke(path));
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
      // Darken the rim without painting a light outline over a moving pupil.
      context.globalCompositeOperation = "multiply";
      context.strokeStyle = "#421b13a8";
      context.lineWidth = 4;
      context.stroke(path);
      context.restore();
    }
    context.restore();
  };
}

export function makePortraitArt({ base, half, closed, background, atlases }) {
  const sockets = shape(faceBounds, socketPath, 10);
  const cleanEyes = layer(faceBounds, (context) => {
    crop(context, closed, faceBounds);
    mask(context, sockets);
  });
  const eyesMask = shape(faceBounds, eyePath, 7);
  const faceMask = shape(faceBounds, facePath, 9);
  stamp(faceMask.context, eyesMask);
  const details = shape(faceBounds, nosePath + mouthPath, 4.5);
  stamp(details.context, sockets);
  const frames = new Map();

  function add(name, draw, region = faceMask) {
    frames.set(name, layer(faceBounds, (context) => {
      draw(context);
      mask(context, region);
    }));
  }

  add("rest", (context) => crop(context, base, faceBounds), sockets);
  // The closed pose is already painted underneath every expression.
  frames.set("closed", surface(faceBounds));
  add("half", (context) => crop(context, half, faceBounds), eyesMask);
  for (const [name, [sheet, index, transform]] of Object.entries(atlasFrames)) {
    add(name, (context) => paintTile(context, atlases[sheet], index, transform),
      name === "forward" ? eyesMask : faceMask);
  }

  const paintEyes = makeTrackingEyes(frames.get("forward"));
  // Borrow the lift in the cheeks from the smile sheet and leave the original
  // closed lips, eyelids and moving pupils intact.
  const cheekMask = shape(faceBounds,
    "M514 634 Q540 606 582 606 Q608 610 617 629 Q611 652 577 663 Q546 657 525 649Z M790 592 Q798 559 839 552 Q856 563 852 597 Q834 627 798 624Z", 12);
  const smileCheeks = layer(faceBounds, (context) => {
    stamp(context, frames.get("hearts"));
    mask(context, cheekMask);
    context.globalCompositeOperation = "destination-out";
    stamp(context, sockets);
  });
  // The scrunch lowers its painted brows into the eye area. Use the clean
  // closed lids above its nose and mouth so the resting pupils cannot show through.
  const lowerFace = shape(faceBounds,
    "M465 626 Q550 629 631 602 L702 563 Q786 563 870 535 V832 H465Z", 5);
  const scrunch = frames.get("scrunch");
  // The tile's curl crosses the lower lid farther inward. Register
  // just this corner before masking, leaving the lash line and nose fixed.
  const tug = layer(faceBounds, (context) => {
    stamp(context, scrunch);
    const { x, y } = scrunch;
    for (let row = 566; row < 628; row++) {
      const shift = 24 * Math.sin(Math.PI * (row - 566) / 62) ** 2;
      context.clearRect(460, row, 130, 1);
      context.drawImage(scrunch.image, 460 - x + shift, row - y, 130 - shift, 1, 460, row, 130, 1);
    }
    mask(context, shape(faceBounds, tugLimit, 4));
  });
  frames.set(tugPose, tug);
  reset(scrunch);
  stamp(scrunch.context, tug);
  mask(scrunch.context, lowerFace);

  const transition = surface(faceBounds);
  const sharpFeatures = surface(faceBounds);
  const jewelry = makeJewelry(base, background);
  stamp(jewelry.portrait.context, cleanEyes);

  return function draw(context, { from, to, blend, swing = 0, smile = 0, gaze }) {
    context.clearRect(0, 0, PORTRAIT_SIZE, PORTRAIT_SIZE);
    stamp(context, jewelry.portrait);
    // Pass through a half blink in either direction before switching to the pout.
    const tugging = from === tugPose || to === tugPose;
    const amount = to === tugPose ? blend : 1 - blend;
    const current = blend < .5 ? from : to;
    const midway = tugging && current === "forward" && amount >= .13;
    const first = frames.get(from) ?? frames.get("rest");
    const second = frames.get(to) ?? frames.get("rest");
    if (first === second || blend >= 1) {
      stamp(context, second);
    } else if (blend <= 0) {
      stamp(context, first);
    } else {
      reset(transition);
      mixPatch(transition.context, first, second, blend);

      // Switch facial landmarks together. Only the surrounding skin dissolves,
      // so eyes, nostrils, lips, and lashes cannot double up.
      reset(sharpFeatures);
      const landmarks = blend < .5 ? first : second;
      stamp(sharpFeatures.context, midway ? frames.get("half") : landmarks);
      mask(sharpFeatures.context, details);
      transition.context.globalCompositeOperation = "destination-out";
      stamp(transition.context, details);
      transition.context.globalCompositeOperation = "lighter";
      stamp(transition.context, sharpFeatures);
      transition.context.globalCompositeOperation = "source-over";
      stamp(context, transition);
    }
    const pose = midway ? "half" : current;
    stamp(context, smileCheeks, smile * .62);
    if (gaze && (pose === "forward" || pose === "half")) {
      paintEyes(context, gaze, pose === "half" ? "half" : "open");
    }
    paintJewelry(context, jewelry, swing);
  };
}
