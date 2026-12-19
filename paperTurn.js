// Project the same surface as sheetVertex. The paper's silhouette clips the
// frosted backdrop, while the lamp projects a separate shadow onto the table.
export function paperPose(card, stock, angle, t, direction) {
  const thin = stock === 4;
  const phase = Math.PI * t;
  const lift = Math.sin(phase);
  const side = t < 0.5 ? 1 : -1;
  const settle =
    thin && t > 0.72 ? Math.sin(((t - 0.72) * Math.PI) / 0.14) * lift : 0;
  const bend = side * ((thin ? 0.72 : 0.34) * lift + 0.19 * settle);
  const twist = direction * ((thin ? 0.18 : 0.065) * lift + 0.12 * settle);
  const c = Math.cos(angle),
    s = Math.sin(angle);
  const height = 0.52 * Math.abs(s) + 0.055 * lift;
  const drift = direction * 0.052 * lift;
  const rise = 0.045 * lift + 0.012 * settle;
  const pad = 1.5;
  const face = [],
    shadow = [];
  function point(x, y) {
    const z = bend * (x * x - 0.125) + twist * x * y;
    const X = x * c + z * s + drift,
      Y = y + rise,
      Z = height - x * s + z * c;
    const scale = 1 / (1 - Z / 5.4);
    face.push([X * scale, Y * scale]);
    shadow.push([X + 0.16 * Z, Y - 0.19 * Z]);
  }
  for (let i = 0; i <= 20; i++) {
    const x = i / 20 - 0.5;
    point(x, 0.625);
    point(x, -0.625);
  }
  card.style.setProperty("--leaf", outline(face, pad));
  card.style.setProperty("--cast-shape", outline(shadow, 1));
  card.style.setProperty("--altitude", lift);
  return { bend, twist, height, drift, rise, pad };
}

// Each pair is one vertical rib. Trace horizontal slices through the projected
// ribs so the frosted area follows the concave side of the curl too.
function outline(points, pad) {
  const rows = new Set(points.map((p) => p[1]));
  for (let i = -12; i <= 12; i++) rows.add(i / 24);
  const left = [],
    right = [];
  for (const y of [...rows].sort((a, b) => a - b)) {
    let lo = Infinity,
      hi = -Infinity;
    for (let i = 0; i < points.length; i++) {
      const [x1, y1] = points[i];
      const other = i % 2 === 0 ? i + 1 : -1;
      for (const j of [other, i + 2]) {
        if (j < 0 || j >= points.length) continue;
        const [x2, y2] = points[j];
        if (y < Math.min(y1, y2) || y > Math.max(y1, y2)) continue;
        const x = y1 === y2 ? x1 : x1 + ((x2 - x1) * (y - y1)) / (y2 - y1);
        lo = Math.min(lo, x);
        hi = Math.max(hi, x);
      }
    }
    if (lo <= hi) {
      left.push([lo - 0.001, y]);
      right.push([hi + 0.001, y]);
    }
  }
  return (
    "polygon(" +
    left
      .concat(right.reverse())
      .map(
        ([x, y]) =>
          (50 + (100 * x) / pad).toFixed(3) +
          "% " +
          (50 - (80 * y) / pad).toFixed(3) +
          "%",
      )
      .join(",") +
    ")"
  );
}
