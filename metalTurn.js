import { Euler, Vector3 } from "three";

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

export function metalPose(card, angle, t, direction) {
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
  const corners = [
    [-0.5, 0.625],
    [0.5, 0.625],
    [0.5, -0.625],
    [-0.5, -0.625],
  ].map(([x, y]) => new Vector3(x, y, 0).applyEuler(rotation));
  const height = -Math.min(...corners.map((p) => p.z)) + 0.045 * lift;
  // Cast from the upper left onto a plane twice the card size.
  const shadow = corners.map(({ x, y, z }) => {
    const h = z + height;
    return (
      50 +
      50 * (x + drift + 0.34 * h) +
      "% " +
      (50 - 40 * (y + rise - 0.28 * h)) +
      "%"
    );
  });
  card.style.setProperty("--cast-shape", "polygon(" + shadow.join(",") + ")");
  card.style.setProperty("--altitude", lift);
  return { pitch, roll, drift, rise, height, pad: 1.6, bend: 0, twist: 0 };
}
