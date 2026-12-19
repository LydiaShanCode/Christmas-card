import { isGame } from "./games";
const smooth = (t) => {
  t = Math.max(0, Math.min(1, t));
  return t * t * (3 - 2 * t);
};
const pulse = (t, attack, end) =>
  smooth(t / attack) * smooth((end - t) / (end - attack));

export function interactive(o) {
  return !!o.kind && o.kind !== "Photo" && o.kind !== "Border" && !isGame(o);
}

const seconds = (now, start) => (now - start) / 1000;
function resting(a, now) {
  if (!a) return 0;
  return a.from + (a.to - a.from) * smooth(seconds(now, a.start) / 0.85);
}

function localPoint(layer, x, y) {
  const a = (layer.rot * Math.PI) / 180;
  const u =
    ((x - layer.x) * Math.cos(a) + (y - layer.y) * Math.sin(a)) / layer.s;
  const v =
    ((y - layer.y) * Math.cos(a) - (x - layer.x) * Math.sin(a)) / layer.s;
  return [u, v];
}
export function touchesHead(layer, x, y) {
  const [u, v] = localPoint(layer, x, y);
  return u > 110 && v < 8;
}

// A pose lives with the illustration, outside the saved artwork and undo history.
export function contact(layer, x, y, previous) {
  const now = performance.now();
  if (previous && now - previous.start < (layer.kind === "Stag" ? 950 : 240))
    return previous;
  const [u, v] = localPoint(layer, x, y);
  const direction = u < 0 ? 1 : -1;
  const energy = 0.78 + Math.random() * 0.42;
  const head = layer.kind === "Stag" && touchesHead(layer, x, y);
  const from = resting(previous, now);
  return {
    start: now,
    born: previous?.born ?? now,
    x: u,
    y: v,
    head,
    energy,
    direction,
    from,
    to:
      layer.kind === "Stag"
        ? head
          ? from
          : (from > 0 ? -12 : 19) * energy
        : direction * 0.03 * energy,
    period: previous?.period ?? 4.3 + Math.random() * 1.6,
    // Preserve angular velocity if a second touch interrupts a swing.
    angle: previous ? swing(previous, now) - from : 0,
    velocity: previous
      ? (swing(previous, now) - swing(previous, now - 10)) * 100
      : 0,
  };
}
function swing(a, now) {
  const t = seconds(now, a.start),
    w = 6.3;
  return (
    resting(a, now) +
    Math.exp(-1.54 * t) *
      (a.angle * Math.cos(w * t) +
        ((a.velocity + 1.54 * a.angle + a.direction * 1.7 * a.energy) *
          Math.sin(w * t)) /
          w)
  );
}

// Sparse idle updates; quiescent objects do not run a continuous render loop.
export function nextUpdate(kind, a, now) {
  const t = seconds(now, a.start);
  if (t < (kind === "Ornament" ? 3.8 : 1.9)) return 0;
  if (kind === "Stag") return 135;
  if (kind === "Heart" || kind === "Stars" || kind === "Sparkle") {
    const phase = t % a.period;
    return phase < 1.8 || phase > a.period - 0.16
      ? 0
      : (a.period - phase - 0.16) * 1000;
  }
  return Infinity;
}
export function starPose(c, a, x, y) {
  const distance = Math.hypot(a.x - x, a.y - y);
  const phase = seconds(performance.now(), a.start) % a.period;
  const flash = pulse(phase - distance * 0.00085, 0.18, 0.61);
  c.rotate(a.direction * flash * 0.34);
  c.scale(1 + flash * 0.19, 1 - flash * 0.09);
}
export function pose(c, layer, a) {
  const now = performance.now(),
    t = seconds(now, a.start);
  const rest = resting(a, now);
  if (
    layer.kind === "Stag" ||
    layer.kind === "Stars" ||
    layer.kind === "Tree" ||
    layer.kind === "Bow"
  )
    return;
  if (layer.kind === "Sparkle") return starPose(c, a, 0, 0);
  if (layer.kind === "Heart") {
    const beat = (t + 0.14 * Math.sin(0.76 * t)) % a.period;
    const s =
      1 +
      a.energy *
        (0.084 * pulse(beat, 0.135, 0.34) +
          0.045 * pulse(beat - 0.34, 0.1, 0.36));
    c.scale(s, s);
  } else if (layer.kind === "Ornament") {
    c.translate(0, -90);
    c.rotate(swing(a, now));
    c.translate(0, 90);
  } else {
    c.rotate(
      rest +
        a.direction * 0.14 * a.energy * Math.sin(10 * t) * Math.exp(-3 * t),
    );
  }
}

export function branchPose(c, a, index, side) {
  const t = seconds(performance.now(), a.start);
  const y = -15 + index * 41;
  const delay =
    Math.min(0.36, Math.abs(y - a.y) * 0.002) + (side * a.x < 0 ? 0.12 : 0);
  const local = Math.max(0, t - delay);
  const bend =
    resting(a, performance.now()) * side +
    0.16 * a.energy * Math.sin(11 * local) * Math.exp(-3.4 * local);
  c.translate(0, y);
  c.rotate(side * bend);
  c.translate(0, -y);
}

let atlas;
function prepare(image) {
  const canvas = document.createElement("canvas");
  canvas.width = 920;
  canvas.height = 614;
  const ctx = canvas.getContext("2d");
  ctx.drawImage(image, 0, 0, 920, 614);
  const source = ctx.getImageData(0, 0, 920, 614);
  const frame = ctx.createImageData(920, 614);
  frame.data.fill(255);
  return { ctx, source, frame };
}

function breathe(image, action, t, age) {
  atlas ??= prepare(image);
  const { ctx, source, frame } = atlas;

  const flank = smooth((-action.x - 20) / 135);
  const head = action.head;
  const phase =
    (age * 2 * Math.PI) / action.period + 0.17 * Math.sin(age * 1.15);
  const idle = smooth((age - 0.8) / 1.3);
  const lift =
    -0.055 * pulse(age, 0.63, 1.05) +
    idle * (0.04 + 0.022 * Math.sin(phase)) -
    (head ? 0.19 : 0.066) * action.energy * pulse(t, 0.43, 1.41);
  const ear =
    (0.26 + (head ? 0.18 : 0)) * pulse(t, 0.12, 0.42) -
    0.11 * pulse(t - 0.31, 0.12, 0.37) +
    0.17 * pulse((age % (action.period * 1.73)) - 2.4, 0.16, 0.49);
  const breath =
    0.62 * pulse(age - 0.48, 0.58, 1.52) +
    idle * (0.34 + 0.32 * Math.sin(phase));
  const tail = (0.14 + 0.29 * flank) * pulse(t - 0.32, 0.23, 0.8);
  const ribbon = 3.3 * pulse(t - 0.18, 0.44, 1.46) + 0.48 * idle;
  const src = source.data,
    dst = frame.data;
  // Inverse joint rotations with smooth attachment zones. The shoulder,
  // collar and hind legs stay anchored throughout the breath.
  const cos = Math.cos(lift),
    sin = Math.sin(lift);
  for (let j = 0; j < 614; j++) {
    const y = j / 2;
    const neck = smooth((108 - y) / 28);
    const ribs = smooth((y - 126) / 25) * smooth((224 - y) / 23);
    for (let i = 0; i < 920; i++) {
      const x = i / 2;
      let u = x,
        v = y;
      if (neck && x > 166) {
        const weight = neck * smooth((x - 166) / 27);
        u += weight * ((cos - 1) * (x - 350) - sin * (y - 98));
        v += weight * (sin * (x - 350) + (cos - 1) * (y - 98));
        if (u > 291 && u < 346 && v > 44 && v < 85) {
          const w =
            smooth((346 - u) / 24) *
            smooth((u - 291) / 12) *
            smooth((v - 44) / 10) *
            smooth((85 - v) / 13);
          v += ear * w * (340 - u);
        }
      }
      if (ribs) {
        v -=
          ribs *
          breath *
          0.135 *
          (y - 177) *
          smooth((x - 193) / 66) *
          smooth((360 - x) / 47);
        if (x > 115 && x < 177)
          v +=
            tail * (177 - x) * smooth((y - 145) / 19) * smooth((201 - y) / 21);
      }
      if (y > 75 && y < 165 && x < 321)
        v +=
          ribbon *
          smooth((321 - x) / 130) *
          smooth((y - 75) / 20) *
          smooth((165 - y) / 24) *
          Math.sin(x / 48 + age * 5);
      const a = u * 2,
        b = v * 2,
        k = (j * 920 + i) * 4 + 3;
      if (a < 0 || b < 0 || a >= 919 || b >= 613) {
        dst[k] = 0;
        continue;
      }
      const left = Math.floor(a),
        top = Math.floor(b),
        p = (top * 920 + left) * 4 + 3;
      const fx = a - left,
        fy = b - top;
      dst[k] =
        (src[p] * (1 - fx) + src[p + 4] * fx) * (1 - fy) +
        (src[p + 3680] * (1 - fx) + src[p + 3684] * fx) * fy;
    }
  }
  ctx.putImageData(frame, 0, 0);
  return ctx.canvas;
}

// Coordinates in the 920 × 614 engraving. Preserve the paired legs and
// their hatch marks, overlapping the cuts at the shoulder, knee and hock.
const torso = new Path2D(
  "M0 0H920V285H755 Q760 363 692 390L690 420L410 482L361 463Q277 438 308 390L275 389H0Z",
);
const legs = [
  {
    root: [702, 350],
    joint: [822, 332],
    hoof: [740, 441],
    upper: new Path2D(
      "M680 335 Q705 315 752 319 L784 296 825 299 846 331 826 353 783 363 715 397 687 383Z",
    ),
    lower: new Path2D(
      "M802 313L823 300 870 328 870 470 690 470 690 405 748 385 788 368Z",
    ),
    plant: [820, 608],
    contact: 0.52,

    bend: -1,
  },
  {
    root: [340, 429],
    joint: [222, 463],
    hoof: [87, 593],
    upper: new Path2D(
      "M298 404 Q337 420 380 395L359 456 343 468 L233 487 Q193 494 201 459 Q204 430 275 412Z",
    ),
    lower: new Path2D(
      "M198 460Q220 420 241 450Q257 470 240 483 L127 614H44V539Z",
    ),
    plant: [155, 608],
    contact: 0.79,

    bend: 1,
  },
];

function segment(c, image, path, pivot, target, angle) {
  c.save();
  c.translate(...target);
  c.rotate(angle);
  c.translate(-pivot[0], -pivot[1]);
  c.clip(path);
  c.drawImage(image, 0, 0);
  c.restore();
}

// Solve each two-bone chain against a fixed contact point while the
// shoulder continues down. A new step lifts one hoof at a time.
function step(c, image, leg, world, age, action, t) {
  const { root, joint, hoof, plant, contact, bend } = leg;
  const [x, y] = world(root);
  const [hx, hy] = world(hoof);
  const reach = smooth((age - 0.05) / (contact - 0.05));
  const phase = t - (bend < 0 ? 0.05 : 0.38);
  const move = action.from + (action.to - action.from) * smooth(phase / 0.48);
  const lift =
    action.head || action.start === action.born
      ? 0
      : 36 * pulse(phase, 0.21, 0.48);
  const dx = hx + (plant[0] + move - hx) * reach - x,
    dy = hy + (plant[1] - lift - hy) * reach - y;
  const a = Math.hypot(joint[0] - root[0], joint[1] - root[1]);
  const b = Math.hypot(hoof[0] - joint[0], hoof[1] - joint[1]);
  const d = Math.min(
    a + b,
    Math.max(Math.abs(a - b) + 0.01, Math.hypot(dx, dy)),
  );
  const angle = Math.atan2(dy, dx);
  const acos = (v) => Math.acos(Math.max(-1, Math.min(1, v)));
  const upper = angle + bend * acos((a * a + d * d - b * b) / (2 * a * d));
  const lower = angle - bend * acos((b * b + d * d - a * a) / (2 * b * d));
  const knee = [x + Math.cos(upper) * a, y + Math.sin(upper) * a];
  segment(
    c,
    image,
    leg.lower,
    joint,
    knee,
    lower - Math.atan2(hoof[1] - joint[1], hoof[0] - joint[0]),
  );
  segment(
    c,
    image,
    leg.upper,
    root,
    [x, y],
    upper - Math.atan2(joint[1] - root[1], joint[0] - root[0]),
  );
}

export function landStag(c, image, action) {
  const now = performance.now();

  const t = seconds(now, action.start),
    age = seconds(now, action.born);
  const sheet = breathe(image, action, t, age);
  const weight = smooth((age - 0.06) / 0.64);
  const stride =
    action.head || action.start === action.born ? 0 : pulse(t, 0.32, 0.83);
  const pitch = 0.17 * pulse(age, 0.54, 1.07) + 0.089 * weight - 0.035 * stride;
  const drop = 29 * weight + 24 * pulse(age - 0.5, 0.21, 0.54) - 12 * stride;
  const advance = resting(action, now);
  const cos = Math.cos(pitch),
    sin = Math.sin(pitch);
  const world = ([x, y]) => [
    500 + advance + (x - 500) * cos - (y - 365) * sin,
    365 + drop + (x - 500) * sin + (y - 365) * cos,
  ];
  c.save();
  c.translate(-390, -260);
  c.scale(780 / 920, 520 / 614);
  segment(c, sheet, torso, [500, 365], world([500, 365]), pitch);
  for (const leg of legs) step(c, sheet, leg, world, age, action, t);
  c.restore();
}
