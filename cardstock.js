import { shadowWeight } from "./relief";

// Uneven pulp density at three scales. Fixed seeds keep fibres registered
// through animations, cache eviction and changes in lighting.
export function paperGrain(w, h) {
  let seed = 1979;
  function noise() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296 - 0.5;
  }
  const grain = new Float32Array(w * h);
  for (const [step, strength] of [
    [2, 10],
    [5, 6],
    [19, 4],
  ]) {
    const stride = Math.ceil(w / step) + 1;
    const grid = Float32Array.from(
      { length: stride * (Math.ceil(h / step) + 1) },
      noise,
    );
    for (let y = 0, p = 0; y < h; y++) {
      const v = (y % step) / step;
      for (let x = 0; x < w; x++, p++) {
        const u = (x % step) / step,
          i = Math.floor(y / step) * stride + Math.floor(x / step);
        grain[p] +=
          strength *
          ((1 - v) * ((1 - u) * grid[i] + u * grid[i + 1]) +
            v * ((1 - u) * grid[i + stride] + u * grid[i + stride + 1]));
      }
    }
  }
  for (let i = 0; i < grain.length; i++) grain[i] += noise() * 9;
  return grain;
}

// Matte stock scatters light. The shoulders face the light while the
// narrow valley at the foot of each ridge receives less ambient light.
export function shadePaper(data, points, light, rise, opacity, press) {
  const x = 0.73 - light * 0.85,
    y = 0.86 - rise * 0.64;
  const scale = 1 / Math.hypot(x, y, 0.7);
  for (let j = 0; j < points.length; j += 5) {
    const i = 4 * points[j],
      nx = points[j + 1],
      ny = points[j + 2];
    const slope = nx * nx + ny * ny;
    const facing = (nx * x + ny * y) * scale;
    const shade =
      (facing * 46 - 6 * slope - points[j + 3] * 0.53 * shadowWeight(points[j]) - points[j + 4] * 6) *
      opacity *
      press;
    for (let k = i; k < i + 3; k++) {
      const base = data[k];
      data[k] += shade > 0 ? shade * (1 - base / 435) : shade * (base / 255);
    }
  }
}

// Dyed envelope stock has a coarser tooth than the white card. Light
// strikes the upper edge of the fibres and settles into the lower edge.
export function envelopeStock(color) {
  const w = 1040,
    h = 650;
  const sheet = document.createElement("canvas");
  sheet.width = w;
  sheet.height = h;
  const ctx = sheet.getContext("2d");
  const image = ctx.createImageData(w, h),
    pixels = image.data;
  const grain = paperGrain(w, h);
  const rgb = color
    .slice(1)
    .match(/../g)
    .map((v) => parseInt(v, 16));
  for (let p = 0; p < grain.length; p++) {
    const x = p % w,
      y = Math.floor(p / w);
    const slope = grain[p] - grain[y && x ? p - w - 1 : p];
    const value =
      grain[p] * 1.55 + slope * 0.55 + 5 - (6 * x) / w - (7 * y) / h;
    const i = p * 4;
    pixels[i] = rgb[0] + value;
    pixels[i + 1] = rgb[1] + value * 0.83;
    pixels[i + 2] = rgb[2] + value * 0.77;
    pixels[i + 3] = 255;
  }
  ctx.putImageData(image, 0, 0);
  let seed = 817;
  const random = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  ctx.lineCap = "round";
  for (let i = 0; i < 11000; i++) {
    const x = random() * w,
      y = random() * h,
      angle = random() * Math.PI;
    const length = 2 + random() ** 2 * 12;
    const dx = Math.cos(angle) * length,
      dy = Math.sin(angle) * length;
    ctx.strokeStyle = random() < 0.48 ? "#ffe1bc20" : "#300a052b";
    ctx.lineWidth = 0.4 + random() * 0.85;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(
      x + dx * 0.5 + random() * 4 - 2,
      y + dy * 0.5 + random() * 4 - 2,
      x + dx,
      y + dy,
    );
    ctx.stroke();
  }
  return sheet;
}
