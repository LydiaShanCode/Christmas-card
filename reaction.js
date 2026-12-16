const smooth = (t) => {
  t = Math.max(0, Math.min(1, t));
  return t * t * (3 - 2 * t);
};
const pulse = (t, attack, end) =>
  smooth(t / attack) * smooth((end - t) / (end - attack));

export function interactive(o, finish) {
  return (
    o.kind === "Stag" ||
    (o.kind &&
      o.kind !== "Border" &&
      ["Emboss", "Deboss", "Engrave"].includes(finish))
  );
}

export function contact(layer, x, y) {
  const a = (layer.rot * Math.PI) / 180;
  return {
    layer,
    start: performance.now(),
    x: ((x - layer.x) * Math.cos(a) + (y - layer.y) * Math.sin(a)) / layer.s,
    y: ((y - layer.y) * Math.cos(a) - (x - layer.x) * Math.sin(a)) / layer.s,
  };
}

// Animate the engraving before computing its surface normals. The card and
// its light stay fixed. Joints are measured in the original illustration.
export function pose(c, layer, action) {
  const t = (performance.now() - action.start) / 1000;
  if (layer.kind !== "Stag") {
    const flex = pulse(t, 0.2, 0.78);
    if (layer.kind === "Heart") {
      const beat = 1 + 0.08 * flex + 0.05 * pulse(t - 0.34, 0.16, 0.57);
      c.scale(beat, beat);
    } else {
      const pivot =
        layer.kind === "Ornament" ? -90 : layer.kind === "Tree" ? 95 : 0;
      c.translate(0, pivot);
      c.rotate(
        (action.x < 0 ? 1 : -1) *
          0.14 *
          Math.sin(10 * t) *
          Math.exp(-2.4 * t) *
          smooth((1.5 - t) / 0.45),
      );
      c.translate(0, -pivot);
    }
    return;
  }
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

function breathe(image, action, t) {
  atlas ??= prepare(image);
  const { ctx, source, frame } = atlas;
  const flank = smooth((-action.x - 20) / 135);
  const head = smooth((action.x - 110) / 70) * smooth((-action.y - 45) / 65);
  const lift =
    (0.135 - 0.06 * flank + 0.025 * head) * pulse(t - 0.69, 0.46, 1.16) -
    0.055 * pulse(t - 0.38, 0.26, 0.56);
  const ear =
    (0.28 + 0.14 * head) * pulse(t, 0.16, 0.46) -
    0.12 * pulse(t - 0.35, 0.15, 0.46);
  const breath = (1 - 0.25 * head) * pulse(t - 0.48, 0.58, 1.52);
  const tail = (0.14 + 0.29 * flank) * pulse(t - 0.59, 0.23, 0.78);
  const ribbon = 3.3 * pulse(t - 0.22, 0.44, 1.65);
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
          Math.sin(x / 48 + t * 5);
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
  "M0 0H920V285H758L745 330 Q680 307 693 374 L710 390L690 420L410 482L361 463Q277 438 308 390L275 389H0Z",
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
    plant: [887, 592],
    contact: 0.52,
    release: 1.24,
    bend: -1,
  },
  {
    root: [340, 429],
    joint: [222, 463],
    hoof: [87, 593],
    upper: new Path2D(
      "M298 404 Q337 420 380 395L359 456 343 468 208 502 186 462 225 432 275 412Z",
    ),
    lower: new Path2D("M225 438L247 483 127 614H44V539Z"),
    plant: [84, 599],
    contact: 0.79,
    release: 1.51,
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
// shoulder continues down. The feet leave the ground in reverse order.
function step(c, image, leg, world, t) {
  const { root, joint, hoof, plant, contact, release, bend } = leg;
  const [x, y] = world(root);
  const [hx, hy] = world(hoof);
  const reach =
    smooth((t - 0.05) / (contact - 0.05)) *
    (1 - smooth((t - release) / (1.95 - release)));
  const dx = hx + (plant[0] - hx) * reach - x,
    dy = hy + (plant[1] - hy) * reach - y;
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
  const t = Math.min(1.95, (performance.now() - action.start) / 1000);
  const sheet = breathe(image, action, t);
  const down = smooth((t - 0.06) / 0.64);
  const push = smooth((t - 1.33) / 0.62);
  const weight = down * (1 - push);
  const pitch =
    0.17 * pulse(t, 0.54, 1.07) +
    0.125 * weight -
    0.07 * pulse(t - 1.21, 0.25, 0.59);
  const drop =
    42 * weight +
    24 * pulse(t - 0.5, 0.21, 0.54) +
    15 * pulse(t - 1.12, 0.21, 0.42);
  const advance = 19 * pulse(t, 0.85, 1.95);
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
  for (const leg of legs) step(c, sheet, leg, world, t);
  c.restore();
}
