// A fixed field of growth bands, local shell slopes and optical thickness.
// Only the incident light changes as the card tilts.
const lattice = new Float32Array(65536);
let seed = 73;
for (let i = 0; i < lattice.length; i++) {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  lattice[i] = seed / 2147483648 - 1;
}
function noise(x, y) {
  const a = Math.floor(x),
    b = Math.floor(y),
    p = a + 256 * b;
  let u = x - a,
    v = y - b;
  u *= u * (3 - 2 * u);
  v *= v * (3 - 2 * v);
  return (
    (1 - v) * ((1 - u) * lattice[p & 65535] + u * lattice[(p + 1) & 65535]) +
    v * ((1 - u) * lattice[(p + 256) & 65535] + u * lattice[(p + 257) & 65535])
  );
}
function shell(w, h) {
  const map = new Float32Array(w * h * 4);
  for (let j = 0, p = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      const x = (i / w) * 1.56,
        y = j / h;
      const cloud = noise(x * 3 + 7, y * 3 + 4);
      const fold =
        noise(7 * x, 7 * y) +
        0.39 * noise(x * 16, y * 16) +
        0.12 * noise(38 * x, 38 * y);
      const ripple = noise(x * 64, y * 64) + 0.48 * noise(x * 155, y * 155);
      const radial = Math.hypot(x - 0.34, y + 0.55);
      const band = radial * 54 + cloud * 5 + fold * 1.85 + ripple * 0.24;
      const ridge =
        Math.sin(band) +
        0.36 * Math.sin(band * 2.15 + fold) +
        0.12 * Math.sin(5 * band + ripple);
      const fan = Math.atan2(x - 0.34, y + 0.55);
      const stria = noise(fan * 105 + fold, radial * 12);
      const variation = 0.35 + 0.3 * noise(x * 4 + 9, y * 4);
      map[p++] =
        0.65 * cloud +
        0.48 * fold +
        variation * ridge +
        0.17 * stria +
        0.07 * ripple;
      map[p++] =
        noise(3.4 * x + 15, 4 * y) +
        0.35 * noise(13 * x, 13 * y) +
        0.28 * ridge;
      map[p++] = cloud * 2.7 + fold * 2 + ridge * 0.55 + stria * 0.45;
      map[p++] =
        cloud * 7 +
        fold * 5 +
        ridge * variation * 8 +
        ripple * 2 +
        stria * 4 +
        noise(i, j) * 3;
    }
  return map;
}
const sheets = new Map();
export function pearlSurface(width, height, light = 0, rise = 0) {
  const w = Math.min(900, width),
    h = Math.round((height * w) / width);
  const key = width + "," + height;
  let sheet = sheets.get(key);
  if (!sheet) {
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    sheet = { canvas, ctx, map: shell(w, h), image: ctx.createImageData(w, h) };
    sheets.set(key, sheet);
  }
  if (sheet.light === light && sheet.rise === rise) return sheet.canvas;
  const { map, image, ctx } = sheet,
    d = image.data;
  const dx = Math.sin(light * 0.85),
    dy = Math.sin(rise * 0.61);
  for (let p = 0; p < map.length; p += 4) {
    const x = map[p] - dx,
      y = map[p + 1] - dy;
    const glint = 1 / (1 + 6 * x * x + 2 * y * y);
    const glow = 1 / (1 + 1.9 * (x + 0.73) ** 2 + 3 * (y - 0.4) ** 2);
    const phase = map[p + 2] + dx * 2 - dy;
    const tint = Math.sin(phase) * (4 + glint * 5);
    const tone = map[p + 3] + glint * 29 + glow * 17;
    d[p] = 208 + tone + tint;
    d[p + 1] = 202 + tone + glint * 5 + Math.sin(phase + 2) * 3;
    d[p + 2] = 195 + tone + glint * 15 + glow * 7 - tint;
    d[p + 3] = 255;
  }
  ctx.putImageData(image, 0, 0);
  sheet.light = light;
  sheet.rise = rise;
  return sheet.canvas;
}

// Polished relief catches a narrower reflection than the surrounding nacre.
export function shadePearl(data, points, light, rise, opacity, press) {
  const lx = 0.62 - 0.87 * light,
    ly = 0.78 - 0.65 * rise;
  const scale = 1 / Math.hypot(lx, ly, 0.65);
  for (let j = 0; j < points.length; j += 5) {
    const i = points[j] * 4,
      x = points[j + 1],
      y = points[j + 2];
    const slope = x * x + y * y,
      facing = (x * lx + y * ly) * scale;
    const gleam =
      1 /
      (1 +
        19 * (facing - 0.68) ** 2 +
        3 * Math.max(0, slope - facing * facing));
    const shade =
      62 * facing +
      gleam * Math.min(1, slope * 6) * 43 -
      12 * slope -
      points[j + 3] * 1.04;
    for (let k = 0; k < 3; k++) {
      const base = data[i + k];
      data[i + k] +=
        opacity *
        press *
        shade *
        (shade > 0 ? 1 - base / 505 : 0.78 + 0.12 * k);
    }
  }
}
