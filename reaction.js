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

export function stagPose(image, action) {
  atlas ??= prepare(image);
  const { ctx, source, frame } = atlas;
  const t = (performance.now() - action.start) / 1000;
  const flank = smooth((-action.x - 20) / 135);
  const head = smooth((action.x - 110) / 70) * smooth((-action.y - 45) / 65);
  const lift = (0.135 - 0.06 * flank + 0.025 * head) * pulse(t, 0.43, 1.64);
  const ear =
    (0.28 + 0.14 * head) * pulse(t, 0.16, 0.46) -
    0.12 * pulse(t - 0.35, 0.15, 0.46);
  const breath = (1 - 0.25 * head) * pulse(t - 0.08, 0.61, 1.87);
  const tail = (0.14 + 0.29 * flank) * pulse(t - 0.04, 0.23, 0.78);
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
