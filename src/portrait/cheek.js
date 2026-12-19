import { PORTRAIT_SIZE } from "./poses";

// Portrait pixels. Put the grip on the exposed cheek, below the eye and above the lips.
const cheek = [812, 597, 62, 50];
const pullX = 50;
const pullY = 22;
const gridSize = 64;

function influence(x, y) {
  // Center the stretch under the grip. The falloff ends inside the curl even
  // at full extension, and leaves the eyelids and earring anchored.
  const dx = x - (809 + .27 * (y - 610));
  const dy = y - 610;
  const radius = Math.hypot(dx / (dx < 0 ? 132 : 88), dy / (dy < 0 ? 64 : 111));
  return radius < 1 ? .5 + .5 * Math.cos(Math.PI * radius) : 0;
}

function pullLength(x, y) {
  return Math.hypot(x / pullX, y / pullY);
}

function programFor(gl) {
  const program = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, `
      attribute vec3 point;
      uniform vec2 pull;
      varying vec2 uv;
      void main() {
        uv = point.xy;
        vec2 warped = uv + pull * point.z;
        gl_Position = vec4(warped.x * 2.0 - 1.0, 1.0 - warped.y * 2.0, 0.0, 1.0);
      }
    `],
    [gl.FRAGMENT_SHADER, `
      #ifdef GL_FRAGMENT_PRECISION_HIGH
      precision highp float;
      #else
      precision mediump float;
      #endif
      uniform sampler2D portrait;
      varying vec2 uv;
      void main() {
        gl_FragColor = texture2D(portrait, uv);
      }
    `],
  ]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  return program;
}

export function mountCheek(wrap, source, signal) {
  const output = document.createElement("canvas");
  const gl = output.getContext("webgl", { antialias: false, depth: false });
  if (!gl) return;
  const program = programFor(gl);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    return;
  }
  gl.useProgram(program);
  const pull = gl.getUniformLocation(program, "pull");
  const point = gl.getAttribLocation(program, "point");
  const vertices = [];
  const triangles = [];
  const stride = gridSize + 1;
  for (let row = 0; row <= gridSize; row++) {
    for (let col = 0; col <= gridSize; col++) {
      const u = col / gridSize;
      const v = row / gridSize;
      vertices.push(u, v, influence(u * PORTRAIT_SIZE, v * PORTRAIT_SIZE));
      if (row === gridSize || col === gridSize) continue;
      const i = row * stride + col;
      triangles.push(i, i + 1, i + stride, i + 1, i + stride + 1, i + stride);
    }
  }
  const mesh = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, mesh);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(vertices), gl.STATIC_DRAW);
  gl.vertexAttribPointer(point, 3, gl.FLOAT, false, 0, 0);
  gl.enableVertexAttribArray(point);
  const indices = gl.createBuffer();
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indices);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(triangles), gl.STATIC_DRAW);

  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);

  const [cx, cy, rx, ry] = cheek;
  const grip = document.createElement("span");
  grip.className = "hero-cheek-grip";
  grip.style.left = `${100 * (cx - rx) / PORTRAIT_SIZE}%`;
  grip.style.top = `${100 * (cy - ry) / PORTRAIT_SIZE}%`;
  grip.style.width = `${200 * rx / PORTRAIT_SIZE}%`;
  grip.style.height = `${200 * ry / PORTRAIT_SIZE}%`;
  grip.setAttribute("aria-hidden", "true");
  output.className = "hero-portrait-canvas hero-cheek-canvas";
  output.setAttribute("aria-hidden", "true");
  source.after(output);
  wrap.append(grip);

  let targetX = 0;
  let targetY = 0;
  let grabX = 0;
  let grabY = 0;
  let x = 0;
  let y = 0;
  let vx = 0;
  let vy = 0;
  let held = false;
  let active = false;
  const gripWeight = influence(cx, cy);

  function show(warped) {
    if (active === warped) return;
    active = warped;
    wrap.toggleAttribute("data-cheek-active", warped);
    if (!warped) grip.style.translate = "";
  }

  function release() {
    held = false;
    targetX = targetY = 0;
    wrap.removeAttribute("data-cheek-held");
  }

  output.addEventListener("webglcontextlost", () => {
    release();
    show(false);
    grip.hidden = true;
  }, { signal });

  signal.addEventListener("abort", () => {
    release();
    show(false);
    grip.remove();
    output.remove();
    gl.deleteTexture(texture);
    gl.deleteBuffer(mesh);
    gl.deleteBuffer(indices);
    gl.deleteProgram(program);
  }, { once: true });

  return {
    grip,
    drag(dx, dy, slack) {
      if (gl.isContextLost()) return;
      const distance = Math.hypot(dx, dy);
      const scale = distance ? Math.max(0, 1 - slack / distance) : 0;
      if (!held) {
        // Catch the visible cheek where it is if a new drag starts during recoil.
        grabX = x;
        grabY = y;
        held = true;
        wrap.setAttribute("data-cheek-held", "");
      }
      const nextX = grabX + (dx < 0 ? 27 : pullX) * Math.tanh(dx * scale / 54);
      const nextY = grabY + pullY * Math.tanh(dy * scale / 72);
      const bound = 1 / Math.max(1, pullLength(nextX, nextY));
      targetX = nextX * bound;
      targetY = nextY * bound;
      return Math.hypot(targetX, targetY);
    },
    release,
    step(elapsed) {
      if (gl.isContextLost() || (!held && !active && !x && !y && !vx && !vy)) return false;
      // Integrate the damped spring exactly, including when a frame arrives late.
      const t = Math.max(0, Math.min(elapsed, 50)) / 1000;
      const damping = held ? 36 : 19;
      const frequency = held ? 16 : 24;
      const decay = Math.exp(-damping * t);
      const cos = Math.cos(frequency * t);
      const sin = Math.sin(frequency * t);
      const ax = x - targetX;
      const ay = y - targetY;
      const bx = (vx + damping * ax) / frequency;
      const by = (vy + damping * ay) / frequency;
      const nextX = decay * (ax * cos + bx * sin);
      const nextY = decay * (ay * cos + by * sin);
      x = targetX + nextX;
      y = targetY + nextY;
      vx = frequency * decay * (bx * cos - ax * sin) - damping * nextX;
      vy = frequency * decay * (by * cos - ay * sin) - damping * nextY;
      if (!held && Math.max(Math.hypot(x, y), Math.hypot(vx, vy) / frequency) < .12) {
        x = y = vx = vy = 0;
      }
      return true;
    },
    paint(sourceChanged) {
      if ((!x && !y) || gl.isContextLost()) {
        show(false);
        return;
      }
      if (output.width !== source.width || output.height !== source.height) {
        output.width = source.width;
        output.height = source.height;
        gl.viewport(0, 0, output.width, output.height);
      }
      // Cap the drawn displacement on both axes, including during recoil.
      // Within this ellipse the falloff cannot reverse any mesh triangle.
      const scale = 1 / Math.max(1, pullLength(x, y));
      const dx = x * scale;
      const dy = y * scale;
      if (sourceChanged || !active) {
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
      }
      gl.uniform2f(pull, dx / PORTRAIT_SIZE, dy / PORTRAIT_SIZE);
      gl.drawElements(gl.TRIANGLES, triangles.length, gl.UNSIGNED_SHORT, 0);
      grip.style.translate = `${100 * dx * gripWeight / (2 * rx)}% ${100 * dy * gripWeight / (2 * ry)}%`;
      show(true);
    },
  };
}
