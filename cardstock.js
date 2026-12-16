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
      (facing * 46 - 6 * slope - points[j + 3] * 0.53 - points[j + 4] * 6) *
      opacity *
      press;
    for (let k = i; k < i + 3; k++) {
      const base = data[k];
      data[k] += shade > 0 ? shade * (1 - base / 435) : shade * (base / 255);
    }
  }
}
