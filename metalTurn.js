import { Euler, Matrix4, Vector3 } from "three";

const ease = (x) => x * x * (3 - 2 * x);

// A slow pickup, a faster pass through vertical, then a short heel-first landing.
export function metalSweep(t) {
  if (t < 0.2) return 0.055 * (t / 0.2) ** 2;
  if (t < 0.56) {
    const u = (t - 0.2) / 0.36;
    return 0.055 + 0.198 * u + 0.247 * u * u;
  }
  const u = (t - 0.56) / 0.44;
  return 0.5 + 0.846 * u - 0.192 * u * u - 0.154 * u * u * u;
}

// Trace the outside of the projected shell, including the rolled rim.
function silhouette(points) {
  points.sort((a, b) => a.x - b.x || a.y - b.y);
  const chain = [];
  function extend(p, start) {
    while (chain.length >= start + 2) {
      const a = chain.at(-2),
        b = chain.at(-1);
      if ((b.x - a.x) * (p.y - a.y) > (b.y - a.y) * (p.x - a.x)) break;
      chain.pop();
    }
    chain.push(p);
  }
  for (const p of points) extend(p, 0);
  const end = chain.length - 1;
  for (let i = points.length - 2; i >= 0; i--) extend(points[i], end);
  chain.pop();
  return chain;
}

export function metalPose(card, angle, t, direction, shell) {
  const lift = Math.sin(Math.PI * t);
  const pickup =
    ease(Math.min(1, t / 0.23)) * (1 - ease(Math.min(1, t / 0.85)));
  const landing =
    t < 0.8 ? 0 : Math.sin((t - 0.8) * Math.PI * 10) * (1 - t) * 0.12;
  const pitch = -0.105 * pickup + 0.041 * lift + landing;
  const roll = direction * (0.065 * lift - 0.035 * pickup);
  const drift = direction * 0.047 * lift;
  const rise = 0.034 * lift + 0.018 * pickup;
  const rotation = new Euler(pitch, angle, roll, "ZXY");
  const matrix = new Matrix4().makeRotationFromEuler(rotation);
  const points = (
    shell ?? [
      [-0.5, 0.625, 0],
      [0.5, 0.625, 0],
      [0.5, -0.625, 0],
      [-0.5, -0.625, 0],
    ]
  ).map(([x, y, z]) => new Vector3(x, y, z).applyMatrix4(matrix));
  // Keep the shared pose independent of the surface casting the shadow.
  const height =
    0.5 * Math.abs(matrix.elements[2]) +
    0.625 * Math.abs(matrix.elements[6]) +
    0.045 * lift;
  for (const p of points) {
    const h = p.z + height;
    p.x += drift + 0.34 * h;
    p.y += rise - 0.28 * h;
  }
  const shadow = (shell ? silhouette(points) : points).map(
    ({ x, y }) =>
      (50 + 50 * x).toFixed(3) + "% " + (50 - 40 * y).toFixed(3) + "%",
  );
  card.style.setProperty("--cast-shape", "polygon(" + shadow.join(",") + ")");
  card.style.setProperty("--altitude", lift);
  return { pitch, roll, drift, rise, height, pad: 1.6, bend: 0, twist: 0 };
}
