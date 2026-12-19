import { shadowWeight } from "./relief";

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
      const r = sqrt(x * x + y * y);
      // Diffuse the window reflection across the brushed face.
      const axis = x + .26 * y;
      let value = 193 - 12 * y
        + 14 * bell((axis + .32) * 3.4)
        - 10 * bell((axis - .08) * 3.5)
        + 16 * bell((axis - .51) * 3.8);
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
  // Keep the rolled bevel
  // equally wide on all four sides regardless of the sheet's aspect ratio.
  const bevel = max(1, min(w, h) * .006);
  for (let y = 0, i = 0; y < h; y++) {
    const line = random() - .5;
    for (let x = 0; x < w; x++, i++) {
      const s = (x + .5) / w - .5, t = (y + .5) / h - .5;
      const dx = (.5 - abs(s)) * w, dy = (.5 - abs(t)) * h;
      const roll = clamp(1 - min(dx, dy) / bevel) ** 2;
      // Residual pressure around the punched corners breaks up the window reflection.
      const stress = bell((dx + dy) / (w * .155));
      const buckle = .028 + .145 * stress;
      u[i] = buckle * field(s * 9 + t * 4, t * 14) + s * 1.03 - (dx < dy ? Math.sign(s) * roll : 0);
      v[i] = buckle * field(t * 12, s * 13 - t * 6) + t * .68 - (dy <= dx ? Math.sign(t) * roll : 0);
      // Short irregular brush marks and finer pits remain fixed during tilt.
      tooth[i] = (random() + random() - 1) * 22
        + field(x / 38, y * 1.17) * 9
        + field(x / 9, y * .71) * 6
        + field(x / 21, y / 2.2) * 5
        + field(x / 2.6, y / 2.3) * 11
        + field(x / 84, y / 67) * 2 + line * .7;
    }
  }
  const result = { u, v, tooth };
  sheets.set(key, result);
  return result;
}

// Sample the original sheet at each game pixel, including the card's grain.
// Only the most recent placement is retained while dragging a game.
let lastCrop;
function cropSheet(w, h, {x, y, s, rot, W, H}) {
  const key = [w,h,x,y,s,rot,W,H].join("/");
  if (lastCrop?.key === key) return lastCrop;
  const src = sheet(W,H);
  const u = new Float32Array(w*h), v = new Float32Array(w*h), tooth = new Float32Array(w*h);
  const a = s * Math.cos(rot*Math.PI/180), b = s * Math.sin(rot*Math.PI/180);
  for (let row=0, i=0; row<h; row++) {
    let px = x - a*w/2 - b*(row-h/2);
    let py = y - b*w/2 + a*(row-h/2);
    for (let col=0; col<w; col++, i++, px+=a, py+=b) {
      const p = min(H-1,max(0,floor(py)))*W + min(W-1,max(0,floor(px)));
      u[i]=src.u[p];
      v[i]=src.v[p];
      tooth[i]=src.tooth[p];
    }
  }
  return lastCrop = {key,u,v,tooth};
}

let basePlate;
export function makeMetal(ctx, color, light = 0, rise = 0, placement) {
  const { width: w, height: h } = ctx.canvas;
  const { u, v, tooth } = placement ? cropSheet(w,h,placement) : sheet(w, h);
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
    const grain = tooth[p] * (0.93 + 0.24 * clamp(y * 2 + 0.3));
    // Lift the satin body while preserving headroom for the bright bevels.
    const body = 1 - smooth((value - 202) / 45);
    const tint = (value + 7 * body) / 197,
      warm = 2 + y * 3 + 4 * body;
    d[i] = r * tint + grain + warm;
    d[i + 1] = g * tint + grain;
    d[i + 2] = b * tint + grain - warm - 2;
    d[i + 3] = 255;
  }
  if (!placement && w > 256)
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

export function reliefProfile(alpha, W, H, depth, finish, illustration, indices) {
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
  let data = new Float32Array(min(area, 8192) * 3),
    used = 0;
  for (let y = 1, p = w + 1; y < h - 1; y++, p += 2)
    for (let x = 1; x < w - 1; x++, p++) {
      const z = heights[p];
      const nx = heights[p + 1] - heights[p - 1],
        ny = heights[p + w] - heights[p - w];
      const slope = sqrt(nx * nx + ny * ny);
      if (abs(z) + slope < 0.001) continue;
      const occlusion = max(0, roll[p] - round[p]) * 79 + max(0, -z) * 4;
      if (used === data.length) {
        const expanded = new Float32Array(min(area * 3, used * 2));
        expanded.set(data);
        data = expanded;
      }
      data[used++] = (y + y0) * W + x + x0;
      data[used++] = z;
      data[used++] = occlusion;
    }
  return data.subarray(0, used);
}
// Bound memory even when the undo history retains many large reliefs.
const dies = new Map();
let bytes = 0;
function remember(layer, points, finish) {
  if (dies.has(layer)) bytes -= dies.get(layer).points.buffer.byteLength;
  const budget = 40 * 1024 * 1024;
  bytes += points.buffer.byteLength;
  dies.set(layer, { points, finish });
  while (bytes > budget) {
    const first = dies.keys().next().value;
    bytes -= dies.get(first).points.buffer.byteLength;
    dies.delete(first);
  }
}
export function hasDie(o, finish) {
  return dies.get(o)?.finish === finish;
}
export function clearDies() {
  dies.clear();
  bytes = 0;
}
export function dieHeights(image, o, finish, alpha, indices, replay, illustration = o.kind === "Stag") {
  let points = !replay && hasDie(o, finish) ? dies.get(o).points : null;
  if (!points) {
    points = reliefProfile(
      alpha,
      image.width,
      image.height,
      o.depth,
      finish,
      illustration,
      indices,
    );
    if (!replay) remember(o, points, finish);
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
    const burnished = tooth[p] * (0.93 + 0.24 * clamp(Y * 2 + 0.3)) * 0.47 * a;
    const tint = (value - local) / 197;
    const reflection =
      shine * (0.16 + max(0, 166 - g) * 0.015) * a -
      burnished -
      (points[j + 3] + points[j + 4] * 27) * shadowWeight(p);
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
          [39, 40],
          [92, 39],
          [40, 92],
        ]) {
          for (let y = -33; y <= 33; y++)
            for (let x = -33; x <= 33; x++) {
              const r =
                1.28 * sqrt(x * x + y * y) *
                (1 + 0.045 * Math.sin((cx + sx * x + cy + y) * 0.28));
              if (r >= 33) continue;
              const p =
                (sy < 0 ? height - cy : cy) * width +
                (sx < 0 ? width - cx : cx) +
                x +
                width * y;
              const lip = bell((r - 22) / 4);
              const tilt =
                -0.102 * smooth((24 - r) / 9) + 0.008 * bell((r - 25) / 4);
              points.push(p, tilt * x, tilt * y, 16 * lip, 0);
            }
        }
      }
    studPoints = new Float32Array(points);
  }
  reflect(metal, studPoints, 0.76);
}
