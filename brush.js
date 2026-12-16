export const brushPen = (pen) => pen === "Calligraphy" || pen === "Brush";
const distance = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
const mix = (a, b, t) => a + (b - a) * t;

// Hermite tangents use local chord lengths so a long gap between events
// can't throw a loop past the next tightly spaced pair of samples.
function tangent(a, b, c) {
  const left = distance(a, b),
    right = distance(b, c);
  if (!left || !right) return [0, 0];
  return [0, 1].map(
    (k) =>
      (((b[k] - a[k]) / left + (c[k] - b[k]) / right) * Math.min(left, right)) /
      2,
  );
}

function spine({ pts, smooth, width }) {
  const points = [pts[0]];
  for (const p of pts.slice(1)) {
    if (distance(points.at(-1), p) >= 1.5) points.push(p);
  }
  if (points.length < 2) return [];
  // Filter by distance along the stroke, so pauses and high-rate stylus
  // events don't pull the curve toward densely sampled points.
  const arc = [0];
  for (let i = 1; i < points.length; i++)
    arc.push(arc[i - 1] + distance(points[i - 1], points[i]));
  const radius = Math.max(0, (smooth ?? 35) * width / 60);
  const anchors = points.map((p, i) => {
    if (!i || i === points.length - 1 || !radius) return p;
    const mean = [0, 0, 0];
    let total = 0;
    let first = i;
    while (first && arc[i] - arc[first - 1] < radius) first--;
    for (let j = first; j < points.length && arc[j] - arc[i] < radius; j++) {
      const d = (arc[j] - arc[i]) / radius;
      const span = Math.min(radius, (arc[j + 1] ?? arc[j]) - (arc[j - 1] ?? arc[j]));
      const weight = span * (1 - d * d) ** 3;
      for (let k = 0; k < 3; k++) mean[k] += points[j][k] * weight;
      total += weight;
    }
    for (let k = 0; k < 3; k++) mean[k] /= total;
    // Limit corner rounding and keep the two ends anchored.
    const amount = Math.min(1, width * 0.22 / (distance(p, mean) || 1),
      2 * Math.min(arc[i], arc.at(-1) - arc[i]) / radius);
    return mean.map((v, k) => mix(p[k], v, amount));
  });
  const path = [];
  let length = 0;
  for (let i = 1; i < anchors.length; i++) {
    const a = anchors[i - 1],
      b = anchors[i];
    const delta = [b[0] - a[0], b[1] - a[1]];
    const u = i === 1 ? delta : tangent(anchors[i - 2], a, b);
    const v = i === anchors.length - 1 ? delta : tangent(a, b, anchors[i + 1]);
    const steps = Math.max(
      1,
      Math.ceil(distance(a, b) / Math.min(2, Math.max(0.65, width / 8))),
    );
    for (let n = i === 1 ? 0 : 1; n <= steps; n++) {
      const t = n / steps,
        s = 1 - t;
      const p = [0, 1].map(
        (k) =>
          mix(a[k], b[k], t * t * (3 - 2 * t)) + s * t * (s * u[k] - t * v[k]),
      );
      if (path.length) length += distance(path.at(-1), p);
      path.push([...p, mix(a[2], b[2], t), length]);
    }
  }
  return path;
}

export function paintBrush(c, o, progress) {
  if (!o.pts.length || progress <= 0) return;
  const path = spine(o);
  if (path.length < 2) {
    c.beginPath();
    c.arc(0, 0, o.width * 0.28, 0, 2 * Math.PI);
    c.fill();
    return;
  }
  const total = path.at(-1)[3],
    end = total * progress;
  const angle = (((o.angle ?? 45) - 45) * Math.PI) / 180;
  const calligraphy = o.pen === "Calligraphy";
  const radii = path.map(([x, y, pressure], i) => {
    const a = path[Math.max(i - 3, 0)],
      b = path[Math.min(i + 3, path.length - 1)];
    const direction = Math.atan2(b[1] - a[1], b[0] - a[0]);
    const down = (1 + Math.sin(direction - angle)) / 2;
    const spread = calligraphy
      ? 0.13 + 1.06 * down ** 1.65
      : 0.26 + 0.83 * down;
    return o.width * 0.5 * spread * pressure;
  });
  // Ease into turns in both directions. Tapers are measured in card units,
  // independent of pointer sampling rate and replay speed.
  for (const step of [1, -1]) {
    for (
      let i = step > 0 ? 1 : path.length - 2;
      i >= 0 && i < path.length;
      i += step
    ) {
      const d = Math.abs(path[i][3] - path[i - step][3]);
      radii[i] = mix(
        radii[i - step],
        radii[i],
        1 - Math.exp(-d / Math.max(3, o.width * 0.52)),
      );
    }
  }
  const startLength = Math.min(total * 0.25, o.width * 2.2);
  const endLength = Math.min(total * 0.32, o.width * 3.6);
  c.beginPath();
  let previous;
  for (let i = 0; i < path.length; i++) {
    const [x, y, , d] = path[i];
    if (d > end) break;
    const taper = Math.min(1, d / startLength, (end - d) / endLength);
    const r = Math.max(
      0.45,
      radii[i] * (0.06 + 0.94 * Math.sin((taper * Math.PI) / 2)),
    );
    if (previous) {
      const [px, py, pr] = previous;
      const theta = Math.atan2(y - py, x - px);
      const nx = -Math.sin(theta),
        ny = Math.cos(theta);
      c.moveTo(px - nx * pr, py - ny * pr);
      c.lineTo(x - nx * r, y - ny * r);
      c.lineTo(x + nx * r, y + ny * r);
      c.lineTo(px + nx * pr, py + ny * pr);
      c.closePath();
    }
    c.moveTo(x + r, y);
    c.arc(x, y, r, 0, Math.PI * 2);
    previous = [x, y, r];
  }
  c.fill();
}
