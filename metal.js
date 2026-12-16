// A sheet and its relief sample the same studio. Coordinates are reflected
// slopes, so a tiny change in the die's curvature can cross a whole strip light.
const { max, min, abs, sqrt, exp, floor } = Math;
const clamp = (x) => min(1, max(0, x));
function smooth(x) {
  x = clamp(x);
  return x * x * (3 - 2 * x);
}
function bell(x) {
  return exp(-x * x);
}
const N = 768,
  S = N / 5;
let studio;
function studioIndex(x, y) {
  const i = min(N - 1, max(0, N / 2 + x * S)) | 0;
  const j = min(N - 1, max(0, N / 2 + y * S)) | 0;
  return j * N + i;
}
function buildStudio() {
  const map = new Float32Array(N * N);
  for (let j = 0; j < N; j++)
    for (let i = 0; i < N; i++) {
      const x = (i - N / 2) / S,
        y = (j - N / 2) / S;
      const r = sqrt(x * x + y * y),
        horizon = y + 0.12 * x - 0.039 * Math.sin(5 * x);
      // Diffuse ceiling, a window at right, negative fill below the lens.
      let value =
        181 +
        8 * x -
        6 * y +
        9 * bell((x + 0.28) * 5) +
        (42 * bell((x - 0.32) * 3.1) - 27 * bell((x + 0.24) * 6)) *
          smooth((horizon + 0.12) * 3) +
        11 * bell((horizon - 0.04) * 17) * bell((x - 0.23) * 3) -
        25 * bell((x + 0.62) * 7) * smooth((y + 0.3) * 4) -
        16 * bell((y - 0.35) * 5) * bell((x + 0.3) * 2) +
        19 * bell((horizon - 0.27) * 14) * smooth((x + 0.35) * 3);
      // Dark flags next to narrow lights create the bright lip and dark return
      // that outline a rounded ridge, even when both faces are the same silver.
      const a = x * 0.72 + y * 0.69,
        b = y * 0.72 - x * 0.69;
      const outside =
        155 +
        36 * Math.tanh(a * 2) +
        78 * bell((a - 1.07) * 3.35) +
        30 * bell((b + 0.96) * 4) +
        37 * bell((b - 1.47) * 4) +
        56 * bell((a + 1.9) * 4) -
        51 * bell((a + 1.31) * 3.7) -
        39 * bell((b - 1.03) * 4) -
        24 * bell((b + 0.62) * 6) +
        33 * bell((a - 0.55) * 8);
      value += (outside - value) * smooth((r - 0.63) / 0.43);
      map[j * N + i] = value;
    }
  return map;
}
function randomStream(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}
function noise(random) {
  const grid = Float32Array.from({ length: 256 * 256 }, () => random() * 2 - 1);
  return (x, y) => {
    const i = floor(x),
      j = floor(y),
      a = smooth(x - i),
      b = smooth(y - j);
    const l = i & 255,
      r = (i + 1) & 255,
      t = (j & 255) * 256,
      u = ((j + 1) & 255) * 256;
    return (
      (grid[l + t] * (1 - a) + grid[r + t] * a) * (1 - b) +
      (grid[l + u] * (1 - a) + grid[r + u] * a) * b
    );
  };
}
const sheets = new Map();
function sheet(w, h) {
  const key = w + "x" + h;
  if (sheets.has(key)) return sheets.get(key);
  const random = randomStream(49826),
    field = noise(random);
  const u = new Float32Array(w * h),
    v = new Float32Array(w * h),
    tooth = new Float32Array(w * h);
  const scale = w / 1500;
  for (let y = 0, i = 0; y < h; y++) {
    const line = random() - 0.5;
    for (let x = 0; x < w; x++, i++) {
      const s = x / w,
        t = y / h;
      const dx = min(s, 1 - s),
        dy = min(t, 1 - t),
        edge = min(dx, dy * 0.64);
      const roll = clamp(1 - edge / 0.033) ** 2,
        fold = clamp(1 - edge / 0.003) ** 2;
      const warp = field(s * 4, t * 3),
        fine = field(s * 22, t * 14);
      const pressure = 0.027 + 0.055 * (2 * abs(t - 0.5)) ** 4 + 0.22 * roll;
      const dent = 0.019 + 0.26 * clamp(1 - edge / 0.13) ** 3;
      const bend = field(17 * s + warp, 11 * t + fine * 0.24);
      const wrinkle = field(43 * s + 9, 27 * t + 0.32 * warp);
      u[i] =
        (s - 0.5) * 1.18 +
        0.068 * warp +
        0.015 * fine +
        dent * (bend + 0.33 * wrinkle) +
        pressure * field(7 * s, 6 * t) +
        Math.sign(0.5 - s) *
          (roll * 0.08 + fold * 1.05) *
          (dx < dy * 0.64 ? 1 : 0);
      v[i] =
        (t - 0.5) * 0.8 +
        0.077 * field(3 * s + 29, 3 * t) +
        0.025 * field(15 * s + 47, t * 9) +
        dent * (wrinkle * 0.6 + bend * 0.5) +
        pressure * field(10 * s + 43, t * 7) +
        Math.sign(0.5 - t) * (roll * 0.14 + fold) * (dx >= dy * 0.64 ? 1 : 0);
      const grit = (random() + random() - 1) * 19;
      const brush =
        field(x / 41, y * 1.21) * 4 + field(x / 9, y * 1.67) * 5 + line * 1.4;
      tooth[i] =
        grit +
        brush +
        fine * 1.6 +
        field(x / 2.5, y / 2.5) * 6 +
        (random() ** 18 - 0.054) * 37 * smooth((t + 0.1 * bend - 0.25) * 2.8);
    }
  }
  // Fine curved scuffs stay fixed on the sheet as the reflection travels.
  for (let k = 0; k < w * 1.2; k++) {
    const x0 = random() * w,
      y0 = random() * h,
      a = random() * Math.PI * 2;
    const length = (4 + random() ** 4 * 112) * scale,
      bend = (random() - 0.5) * 0.008;
    const brightness = (random() > 0.35 ? 1 : -1) * (6 + random() * 29);
    let x = x0,
      y = y0;
    for (let j = 0; j < length; j++) {
      x += Math.cos(a + j * bend);
      y += Math.sin(a + j * bend);
      if (x < 1 || x >= w - 1 || y < 1 || y >= h - 1) break;
      const p = floor(x) + floor(y) * w,
        frac = y - floor(y);
      const d =
        brightness *
        (0.55 + 0.45 * random()) *
        Math.sin((Math.PI * j) / length);
      tooth[p] += d * (1 - frac);
      tooth[p + w] += d * frac;
    }
  }
  const result = { u, v, tooth };
  sheets.set(key, result);
  return result;
}

let basePlate;
export function makeMetal(ctx, color, light = 0, rise = 0) {
  const { width: w, height: h } = ctx.canvas;
  const { u, v, tooth } = sheet(w, h);
  const image = ctx.createImageData(w, h),
    d = image.data;
  // When writing with a stationary light reuse the last plain sheet.
  if (
    basePlate &&
    basePlate.u === u &&
    basePlate.color === color &&
    basePlate.light === light &&
    basePlate.rise === rise
  ) {
    d.set(basePlate.pixels);
    return { ...basePlate, image };
  }
  const [r, g, b] = color
    .slice(1)
    .match(/../g)
    .map((x) => parseInt(x, 16));
  studio ??= buildStudio();
  const map = studio,
    dx = 0.45 * Math.tanh(1.3 * light),
    dy = 0.33 * Math.tanh(rise) - 0.12 * light;

  const metal = { image, u, v, tooth, dx, dy, r, g, b };
  for (let p = 0, i = 0; p < w * h; p++, i += 4) {
    const x = u[p] + dx,
      y = v[p] + dy;
    const value = map[studioIndex(x, y)];
    const grain = tooth[p] * (0.69 + 0.74 * clamp(y * 2 + 0.3));
    const tint = value / 197,
      warm = 4 - y * 10 - x * 4;
    d[i] = r * tint + grain + warm;
    d[i + 1] = g * tint + grain;
    d[i + 2] = b * tint + grain - warm - 2;
    d[i + 3] = 255;
  }
  if (w > 256)
    basePlate = {
      u,
      v,
      tooth,
      dx,
      dy,
      r,
      g,
      b,
      color,
      light,
      rise,
      pixels: d.slice(),
    };
  return metal;
}

// Two separable box passes approximate a Gaussian tool footprint. Clamp to
// the sheet at each end so strokes that cross the cut edge stay continuous.
function blur(src, w, h, radius) {
  let tmp = new Float32Array(src.length),
    dst = new Float32Array(src.length);
  function axis(a, b, columns, rows, stride, step) {
    for (let y = 0; y < rows; y++) {
      const start = y * step;
      let sum = 0;
      for (let k = -radius; k <= radius; k++)
        sum += a[start + min(columns - 1, max(0, k)) * stride];
      for (let x = 0; x < columns; x++) {
        b[start + x * stride] = sum / (radius * 2 + 1);
        sum +=
          a[start + min(columns - 1, x + radius + 1) * stride] -
          a[start + max(0, x - radius) * stride];
      }
    }
  }
  for (let j = 0; j < 2; j++) {
    axis(j ? dst : src, tmp, w, h, 1, w);
    axis(tmp, dst, h, w, w, 1);
  }
  return dst;
}

function die(alpha, W, H, depth, finish, illustration, indices) {
  let x0 = W,
    x1 = 0,
    y0 = H,
    y1 = 0;
  for (let n = 0, len = indices ? indices.length : W * H; n < len; n++) {
    const p = indices ? indices[n] >> 2 : n;
    if (!alpha[4 * p + 3]) continue;
    const x = p % W,
      y = (p / W) | 0;
    x0 = min(x0, x);
    x1 = max(x1, x);
    y0 = min(y0, y);
    y1 = max(y1, y);
  }
  if (x1 < x0) return new Float32Array();
  const cut = finish === "Engrave",
    sign = finish === "Emboss" ? 1 : -1;
  const radius = cut ? 1 : Math.round(1 + depth * 0.29);
  const pad = illustration ? 50 : radius * 6 + 14;
  x0 = max(0, x0 - pad);
  x1 = min(W - 1, x1 + pad);
  y0 = max(0, y0 - pad);
  y1 = min(H - 1, y1 + pad);
  const w = x1 - x0 + 1,
    h = y1 - y0 + 1,
    area = w * h;
  const raw = new Float32Array(area);
  for (let y = 0, p = 0; y < h; y++)
    for (let x = 0; x < w; x++, p++) {
      raw[p] = alpha[4 * ((y + y0) * W + x + x0) + 3] / 255;
    }
  const fine = blur(raw, w, h, 1),
    round = radius === 1 ? fine : blur(raw, w, h, radius),
    roll = blur(raw, w, h, cut ? 3 : radius * 2 + 2);
  // On a tonal illustration the broad swell under the hatching is also
  // raised. A little local contrast preserves hairlines and ribbon tips.
  const body = illustration ? blur(roll, w, h, 11) : null;
  const heights = new Float32Array(area);
  const strength =
    (cut ? 1.15 : illustration ? 1.78 : 1.45) + depth * (cut ? 0.19 : 0.43);
  for (let p = 0; p < area; p++) {
    const narrow =
      fine[p] * (cut ? 0.65 : 0.18) +
      round[p] * (cut ? 0.25 : illustration ? 0.42 : 0.67);
    const broad = body ? body[p] * 2.95 : 0;
    heights[p] =
      sign *
      strength *
      (narrow +
        roll[p] * (illustration ? 1.29 : 0.8) +
        broad +
        (cut ? raw[p] * 0.16 : 0));
  }
  let data = new Float32Array(min(area, 8192) * 5),
    used = 0;
  for (let y = 1, p = w + 1; y < h - 1; y++, p += 2)
    for (let x = 1; x < w - 1; x++, p++) {
      const z = heights[p];
      const nx = heights[p + 1] - heights[p - 1],
        ny = heights[p + w] - heights[p - w];
      const slope = sqrt(nx * nx + ny * ny);
      if (abs(z) + slope < 0.001) continue;
      const k = 2.12 / (0.93 + slope);
      const occlusion = max(0, roll[p] - round[p]) * 79 + max(0, -z) * 4;
      if (used === data.length) {
        const expanded = new Float32Array(min(area * 5, used * 2));
        expanded.set(data);
        data = expanded;
      }
      data[used++] = (y + y0) * W + x + x0;
      data[used++] = nx * k;
      data[used++] = ny * k;
      data[used++] = occlusion;
      data[used++] = cut ? raw[p] : 0;
    }
  return data.subarray(0, used);
}
// Bound memory even when the undo history retains many large reliefs.
const dies = new Map();
let bytes = 0;
function remember(layer, points) {
  const budget = 40 * 1024 * 1024;
  bytes += points.buffer.byteLength;
  dies.set(layer, points);
  while (bytes > budget) {
    const first = dies.keys().next().value;
    bytes -= dies.get(first).buffer.byteLength;
    dies.delete(first);
  }
}
export function hasDie(o) {
  return dies.has(o);
}
export function clearDies() {
  dies.clear();
  bytes = 0;
}
export function reliefPoints(image, o, finish, alpha, indices, replay) {
  let points = replay ? null : dies.get(o);
  if (!points) {
    points = die(
      alpha,
      image.width,
      image.height,
      o.depth,
      finish,
      o.kind === "Stag",
      indices,
    );
    if (!replay) remember(o, points);
  }
  return points;
}
export function stampMetal(metal, points, opacity, press) {
  reflect(metal, points, 1, opacity, press);
}
function reflect(metal, points, weight, opacity = 1, press = 1) {
  const { image, u, v, dx, dy, tooth, r, g, b } = metal;
  const d = image.data;
  for (let j = 0; j < points.length; j += 5) {
    const p = points[j],
      i = p * 4,
      nx = press * points[j + 1],
      ny = press * points[j + 2];
    const X = u[p] + dx,
      Y = v[p] + dy;
    const a = clamp((abs(nx) + abs(ny)) * 2);
    const local = studio[studioIndex(X, Y)];
    const value =
      local + (studio[studioIndex(X + nx, Y + ny)] - local) * weight;
    const shine = max(0, value - 199);
    // Accumulate the change in reflected light. Overlapping masks must
    // not erase a line or a printed layer under a shallow bevel.
    const burnished = tooth[p] * (0.69 + 0.74 * clamp(Y * 2 + 0.3)) * 0.47 * a;
    const tint = (value - local) / 197;
    const reflection =
      shine * (0.25 + max(0, 166 - g) * 0.015) * a -
      burnished -
      points[j + 3] -
      points[j + 4] * 27;
    d[i] += opacity * (r * tint + reflection);
    d[i + 1] += opacity * (g * tint + reflection);
    d[i + 2] += opacity * (b * tint + reflection);
  }
}

let studPoints;
export function cornerStuds(metal) {
  if (!studPoints) {
    const { width, height } = metal.image;
    const points = [];
    for (const sx of [-1, 1])
      for (const sy of [-1, 1]) {
        for (const [cx, cy] of [
          [47, 46],
          [100, 46],
          [47, 99],
        ]) {
          for (let y = -33; y <= 33; y++)
            for (let x = -33; x <= 33; x++) {
              const r =
                sqrt(x * x + y * y) *
                (1 + 0.035 * Math.sin((cx + sx * x + cy + y) * 0.28));
              if (r >= 33) continue;
              const p =
                (sy < 0 ? height - cy : cy) * width +
                (sx < 0 ? width - cx : cx) +
                x +
                width * y;
              const lip = bell((r - 22) / 4);
              const tilt =
                -0.079 * smooth((24 - r) / 9) + 0.008 * bell((r - 25) / 4);
              points.push(p, tilt * x, tilt * y, 16 * lip, 0);
            }
        }
      }
    studPoints = new Float32Array(points);
  }
  reflect(metal, studPoints, 0.76);
}
