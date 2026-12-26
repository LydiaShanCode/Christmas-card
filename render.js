import { drawMonogram } from "./monogram";
import { cutScallops, embossScallops } from "./scalloped";
import { cutLace, uptake } from "./embroidered";
import { carvedStill, carving } from "./cartouche";
import {drawInserts,photoMask,printPhotos,photoBounds} from "./photo";
import { variantFamily } from "./variants";
import { brushPen, paintBrush } from "./brush";
import { inkDensity, inkGrey, vellumStock } from "./vellum";
import { isGame } from "./games";
import { mergeRelief, shadowWeight } from "./relief";
import { pearlSurface, shadePearl } from "./pearl";
import { paperGrain, shadePaper } from "./cardstock";
import { textRuns } from "./base/components/RichText";
import { pose, landStag, branchPose, starPose } from "./reaction";
import { animated, timeline } from "./motion";
import {
  makeMetal,
  dieHeights,
  hasDie,
  stampMetal,
  clearDies,
  cornerStuds,
} from "./metal";
// Resolve the finish at render time so changing stock also updates saved layers.
export function finishFor(layer, m, embroidered = false, scalloped = false) {
  if (m === 7 && scalloped && (layer.text == null || layer.cardstockInk !== false)) return "Ink";
  if (m === 7 && embroidered) return "Ink";
  if (m === 4) return "Ink";
  if (m === 5) return "Engrave";
  if (m === 7 && layer.text != null && layer.cardstockInk) return "Ink";
  if ([2, 7].includes(m)) return "Emboss";
  return layer.finish;
}
export const materials = [
  "Velvet",
  "Cotton",
  "Metal",
  "Felt",
  "Vellum",
  "Pearl",
  "Linen",
  "Cardstock",
];
export const colors = [
  "6d0e1a 152745 124632 f5eddb",
  "fffefa f7f4eb f6e7cd eac9be",
  "c2c4c5 e3e4e7 e1bd86 deac99 535358",
  "254e3d a4273c f9eed5 b2d1e6 f6c6cf",
  "dadeda dce7e7",
  "f0e6db",
  "f8f6ed d2c3ab 9ba28b 90a4b8 6c1826",
  "ffffff a4b4bf 802130 f7ecd4 2b463f",
].map((s) => s.split(" ").map((x) => "#" + x));
export const fonts = {
  "Elegant cursive": "Great Vibes",
  Calligraphy: "Pinyon Script",
  Vintage: "Georgia",
  Editorial: "Times New Roman",
  Minimal: "Inter Variable",
  Handwritten: "Caveat",
  Correspondence: "Mrs Saint Delafield",
  Signature: "Ms Madi",
  "Exposure VAR": "Exposure VAR",
  Typewriter: "Courier New",
};
export function fontFamily(key, variant) {
  const family = key?.startsWith("local:") ? key.slice(6) : fonts[key];
  return variantFamily(
    key,
    variant,
    JSON.stringify(family || fonts.Minimal) + ', "Inter Variable", sans-serif',
  );
}
export const W = 1200,
  H = 1500;
const { sin, cos, PI, random } = Math;
function canvas(w, h) {
  let el = document.createElement("canvas");
  el.width = w;
  el.height = h;
  return el.getContext("2d", { willReadFrequently: true });
}
let cache = new Map();
let cardstockPulp;
export function surface(m, color, w = W, h = H) {
  if (m === 5) return pearlSurface(w, h);
  const key = [m, color, w, h].join();
  if (cache.has(key)) return cache.get(key);
  if (m === 2) {
    const ctx = canvas(w, h);
    ctx.putImageData(makeMetal(ctx, color).image, 0, 0);
    if (cache.size > 20) cache.delete(cache.keys().next().value);
    cache.set(key, ctx.canvas);
    return ctx.canvas;
  }
  let c = canvas(w, h),
    im = c.createImageData(w, h),
    d = im.data,
    rgb = color
      .slice(1)
      .match(/../g)
      .map((a) => parseInt(a, 16));
  if (m === 4) {
    vellumStock(c, im);
    if (cache.size > 20) cache.delete(cache.keys().next().value);
    cache.set(key, c.canvas);
    return c.canvas;
  }
  const pulp = m === 7 && w === W && h === H ? (cardstockPulp ??= paperGrain(w, h)) : null;
  // Keep a trace of warmth in ivory and legacy cream drafts.
  if (m === 7 && rgb[0] >= 240 && rgb[1] >= 225 && rgb[2] >= 195 && rgb[0] >= rgb[1] && rgb[1] >= rgb[2]) {
    rgb[1] += (rgb[0] - rgb[1]) * 0.65;
    rgb[2] += (rgb[0] - rgb[2]) * 0.75;
  }
  let row = Array.from({ length: h }, () => random() - 0.5),
    col = Array.from({ length: w }, () => random() - 0.5);
  for (let y = 0, i = 0; y < h; y++)
    for (let x = 0; x < w; x++, i += 4) {
      let u = x / w,
        v = y / h,
        n = random() - 0.5,
        a = x + 0.9 * sin(y * 0.028 + x * 0.04) + 0.25 * n,
        b = y + 0.98 * sin(x * 0.025 + y * 0.02),
        t = u + 0.32 * v,
        q = sin(x * 0.02 + sin(y * 0.028) + sin(t * 26)),
        f = 0;
      switch (m) {
        case 6: {
          let l = cos(a * 1.18),
            k = cos(b * 1.18),
            p = sin(a * 0.59) * sin(b * 0.59);
          f =
            (w === W ? 0.44 : 1.05) *
            (21 * n +
              10 * (row[y] + col[x]) +
              5 * (l + k) +
              11 * p +
              4 * sin(a * 3) * p +
              2 * q);
          break;
        }
        case 0:
          f =
            20 * n +
            6 * q +
            21 * cos(t * 6) +
            8 * sin(u * 13 + v * 10) +
            6 * col[x];
          break;
        case 3:
          f = 26 * n + 4 * q;
          break;
        default:
          f = n * (m === 1 ? 26 : 9) + q * 2;
      }
      if (pulp) {
        const fibre = pulp[i / 4];
        const tone = fibre * .78 - 9 - 8 * v - 5 * u;
        let opacity = 255;
        // Let the pulp break up the silhouette without tinting the perimeter.
        const distance = Math.min(x, y, w - 1 - x, h - 1 - y);
        if (distance < 5) {
          const tooth = Math.max(-1.5, Math.min(1.5, fibre * .12));
          opacity *= Math.max(0, Math.min(1, (distance + tooth + .3) / 2.6));
        }
        d[i] = rgb[0] + tone;
        d[i + 1] = rgb[1] + tone;
        d[i + 2] = rgb[2] + tone - 1;
        d[i + 3] = opacity;
        continue;
      }
      for (let j = 0; j < 3; j++) d[i + j] = rgb[j] + f + 6 - 11 * v - 6 * u;
      d[i + 3] = 255;
    }
  c.putImageData(im, 0, 0);
  if ([0, 1, 3, 6].includes(m))
    for (let i = 0; i < (w * h) / (m === 3 ? 8 : 40); i++) {
      let x = random() * w,
        y = random() * h,
        z = m === 0 ? 1.3 + random() * 0.5 : random() * PI,
        L = random() * 15;
      c.strokeStyle =
        random() > 0.5 ? (m === 3 ? "#ffffff13" : "#ffffff20") : "#30170012";
      c.beginPath();
      c.moveTo(x, y);
      c.quadraticCurveTo(
        x + cos(z) * L * 0.5 + 2,
        y + sin(z) * L * 0.5,
        x + cos(z) * L,
        y + sin(z) * L,
      );
      c.stroke();
    }
  if (cache.size > 20) cache.delete(cache.keys().next().value);
  cache.set(key, c.canvas);
  return c.canvas;
}
export const shapes = {
  Bow: "M-12 -5 C-60 -79 -137 -84 -124 -30 C-114 16 -64 19 -12 6 C-70 4 -111 -11 -113 -38 C-110 -72 -47 -33 -12 -5 Z M-8 4 C-52 20 -46 81 -111 98 L-90 99 L-85 116 C-33 85 -46 39 -8 4Z M-12 -11 Q0 -18 12 -10 L11 10 Q0 16 -12 10Z M-19 -1 Q-68 -41 -95 -38 Q-60 -27 -19 -1Z M-16 3 Q-51 1 -85 -17 Q-50 6 -16 3Z",
  Sparkle:
    "M0 -80 Q5 -5 57 0 Q5 6 0 80 Q-6 6 -57 0 Q-6 -5 0 -80 M-33 -35 L3 -3 L33 35 L-3 3Z M33 -35 L3 3 L-33 35 L-3 -3Z",
  Tree: "M0 -96L-55 -24H-32L-80 26H-48L-94 75H-9V98H9V75H94L48 26H80L32 -24H55Z",
  Star: "M0 -90L21 -27L88 -27L34 12L55 76L0 37L-55 76L-34 12L-88 -27L-21 -27Z",
  Heart: "M0 78C-170 -42 -45 -118 0 -51C45 -118 170 -42 0 78",
  Ornament: "M-15 -70V-90H15V-70A76 76 0 1 1 -15 -70",
  Snowflake:
    "M-4 0V-49L-30 -72L-25 -78L-4 -60V-96H4V-60L25 -78L30 -72L4 -49V0Z",
  Wreath: "M0 -86A86 86 0 1 1 -.1 -86M0 -60A60 60 0 1 0 .1 -60",
  Presents:
    "M-78 -19H-7V78H-78ZM7 -19H78V78H7ZM-88 -55H-7V-27H-88ZM7 -55H88V-27H7ZM0 -59Q-80 -113 -57 -69ZM0 -59Q80 -113 57 -69Z",
  Village:
    "M-95 65V0L-60 -38L-25 0V65ZM-20 65V-35L18 -80L55 -35V65ZM60 65V10L80 -15L100 10V65Z",
  Reindeer:
    "M-25 25L-46 -17L-80 -42L-40 -36L-77 -70L-88 -101L-69 -79L-60 -104L-58 -68L-21 -34L0 -39L21 -34L58 -68L60 -104L69 -79L88 -101L77 -70L40 -36L80 -42L46 -17L25 25L15 62H-15Z",
};
// Translate engraving density into a finish mask once. The paper shows through every hatch.
export const engravedKinds = [
  "Bow",
  "Sparkle",
  "Tree",
  "Star",
  "Heart",
  "Ornament",
  "Snowflake",
  "Wreath",
  "Presents",
];
const tonal = (kind) => kind === "Photo" || kind === "Stag" || engravedKinds.includes(kind);
async function loadPlate(url) {
  const engraving = new Image();
  engraving.src = url.href;
  await engraving.decode();
  const c = canvas(engraving.width, engraving.height);
  c.drawImage(engraving, 0, 0);
  let im = c.getImageData(0, 0, engraving.width, engraving.height);
  for (let i = 0; i < im.data.length; i += 4) {
    im.data[i + 3] = (250 - im.data[i]) * 1.18;
    im.data[i] = im.data[i + 1] = im.data[i + 2] = 255;
  }
  c.putImageData(im, 0, 0);
  return c.canvas;
}
let stag, plate;
export const stagReady = loadPlate(new URL("./stag.png", import.meta.url)).then(
  (image) => {
    stag = image;
  },
);
export const plateReady = loadPlate(
  new URL("./engravings.png", import.meta.url),
).then((image) => {
  plate = image;
});

function printMotif(c, kind, size) {
  const index = engravedKinds.indexOf(kind);
  const cell = plate.width / 3;
  c.imageSmoothingQuality = "high";
  c.drawImage(
    plate,
    (index % 3) * cell + 2,
    Math.floor(index / 3) * cell + 2,
    cell - 4,
    cell - 4,
    -size / 2,
    -size / 2,
    size,
    size,
  );
}

// Use the same engraving plate as the artwork, at wax-stamp scale.
export function waxImpression(kind, monogram) {
  const c = canvas(256, 256);
  c.translate(128, 128);
  if (monogram) {
    drawMonogram(c, monogram, 240);
    return c.canvas.toDataURL();
  }
  c.strokeStyle = "white";
  if (kind === "Border") frame(c, true);
  else if (plate) printMotif(c, kind, 240);
  // Thicken fine engraved lines enough to survive the small impression.
  c.globalCompositeOperation = "source-over";
  c.resetTransform();
  c.drawImage(c.canvas, 0, 0);
  return c.canvas.toDataURL();
}

function frame(c, small) {
  const x = small ? 98 : W / 2 - 41,
    y = small ? 60 : H / 2 - 41;
  const inset = small ? 10 : 8;
  c.lineWidth = small ? 4 : 2.6;
  c.strokeRect(-x, -y, x * 2, y * 2);
  c.lineWidth = small ? 2 : 1.3;
  const w = x - inset,
    h = y - inset;
  const r = small ? 16 : 29;
  for (const sx of [-1, 1])
    for (const sy of [-1, 1]) {
      c.save();
      c.scale(sx, sy);
      c.beginPath();
      c.moveTo(0, h);
      c.lineTo(w - r, h);
      c.arc(w, h, r, Math.PI, 1.5 * Math.PI);
      c.lineTo(w, 0);
      c.stroke();
      c.translate(w - r, h - r);
      if (plate) printMotif(c, "Sparkle", r * 1.42);
      c.restore();
    }
}
export function mask(o, progress = 1, action = null) {
  // Reuse the live mask for both hit testing and subsequent poses.
  const c = action?.currentMask || canvas(W, H);
  if (action?.currentMask) {
    c.resetTransform();
    c.clearRect(0, 0, W, H);
  }
  c.translate(o.x, o.y);
  c.rotate((o.rot * PI) / 180);
  c.scale(o.s, o.s);
  if (action) pose(c, o, action);
  c.fillStyle = c.strokeStyle = "white";
  c.lineJoin = c.lineCap = "round";
  if(o.kind==="Photo"){photoMask(c,o);return c;}
  if (isGame(o)) {
    c.fillRect(-600, -320, 1200, 640);
    return c;
  }
  if (o.pts && brushPen(o.pen)) {
    paintBrush(c, o, progress);
  } else if (o.pts) {
    let p = o.pts;
    for (let i = 0; i < p.length * progress; i++) {
      let [x, y, r] = p[i],
        a = p[i - 1] || p[i],
        b = p[i + 1] || p[i];
      c.lineWidth =
        o.width * r * (p.length > 6 ? Math.min(1, (p.length - i + 1) / 5) : 1);
      c.beginPath();
      c.moveTo((x + a[0]) / 2, (y + a[1]) / 2);
      c.quadraticCurveTo(x, y, (x + b[0]) / 2 + 0.01, (y + b[1]) / 2);
      c.stroke();
    }
  } else if (o.text != null) {
    c.letterSpacing = o.spacing + "px";
    if (o.font === "Correspondence") c.wordSpacing = o.size * 0.17 + "px";
    const font = (mark) =>
      (mark & 2 || o.variant?.italic ? "italic " : "") +
      (mark & 1 ? "700 " : (o.variant?.weight || 400) + " ") +
      o.size +
      "px " +
      fontFamily(o.font, o.variant);
    const lines = o.text.split("\n");
    let offset = 0;
    lines.forEach((line, i) => {
      const y = o.size * (0.29 + (i - (lines.length - 1) / 2) * o.line);
      const amount = progress * lines.length - i;
      if (amount <= 0) return;
      const runs = textRuns(line, o.marks?.slice(offset, offset + line.length));
      offset += line.length + 1;
      c.save();
      c.textAlign = "left";
      let width = 0;
      for (const run of runs) {
        c.font = font(run.mark);
        width += c.measureText(run.text).width;
      }
      let x = { center: -0.5, left: 0, right: -1 }[o.align] * width;
      if (amount < 1) {
        c.beginPath();
        c.rect(x - o.size / 2, -H * 10, o.size / 2 + width * amount, H * 20);
        c.clip();
      }
      for (const run of runs) {
        c.font = font(run.mark);
        c.lineWidth = o.size * ((run.mark & 1 ? 0.026 : 0.011) + (o.extraStroke ?? 0));
        if (!o.curve) {
          c.fillText(run.text, x, y);
          c.strokeText(run.text, x, y);
          x += c.measureText(run.text).width;
        } else {
          for (const ch of run.text) {
            c.save();
            c.translate(x, y + (o.curve * x * x) / 200000);
            c.rotate(Math.atan((o.curve * x) / 100000));
            c.fillText(ch, 0, 0);
            c.restore();
            x += c.measureText(ch).width;
          }
        }
      }
      c.restore();
    });
  } else if (o.kind === "Stag") {
    if (stag) {
      c.imageSmoothingQuality = "high";
      if (action) landStag(c, stag, action);
      else c.drawImage(stag, -390, -260, 780, 520);
    }
  } else if (o.kind === "Stars") {
    for (let [x, y, s] of [
      [-528, -203, 0.39],
      [500, -218, 0.44],
      [-390, -120, 0.2],
      [356, -135, 0.19],
      [-491, 252, 0.36],
      [467, 241, 0.32],
      [210, 295, 0.21],
      [-215, 278, 0.2],
      [-600, -70, 0.16],
      [595, -59, 0.17],
    ]) {
      c.save();
      c.translate(x, y);
      if (action) starPose(c, action, x, y);
      c.scale(s, s);
      c.fill(new Path2D(shapes.Sparkle));
      c.restore();
    }
  } else if (plate && engravedKinds.includes(o.kind)) {
    if (action && (o.kind === "Tree" || o.kind === "Bow"))
      branchPose(c, action, o.kind === "Tree" ? 2 : 0, action.x < 0 ? -1 : 1);
    printMotif(c, o.kind, o.kind === "Bow" ? 214 : 196);
  } else if (o.kind === "Border") {
    frame(c, o.thumbnail);
  } else {
    let path = new Path2D(shapes[o.kind]);
    for (
      let i = 0;
      i < (o.kind === "Snowflake" ? 6 : o.kind === "Bow" ? 2 : 1);
      i++
    ) {
      c.fill(path);
      c.lineWidth = o.kind === "Bow" ? 2 : 1;
      c.stroke(path);
      if (o.kind === "Bow") c.scale(-1, 1);
      else c.rotate(PI / 3);
    }
  }
  return c;
}
// Keep the heavier paper impression separate from shared ink and metal masks.
const paperLetters = new WeakMap();
let masks = new WeakMap();
export function clearMasks() {
  clearDies();
  masks = new WeakMap();
}
// Cache only covered pixels for handwriting so long letters do not keep a canvas per stroke.
function strokePixels(o) {
  let result = masks.get(o);
  if (result) return result;
  let ctx = mask(o),
    data = ctx.getImageData(0, 0, W, H).data,
    indices = [],
    values = [];
  for (let i = 3; i < data.length; i += 4)
    if (data[i]) {
      indices.push(i);
      values.push(data[i]);
    }
  ctx.canvas.width = 0;
  result = {
    indices: Uint32Array.from(indices),
    values: Uint8Array.from(values),
  };
  masks.set(o, result);
  return result;
}
const scratch = new Uint8Array(W * H * 4);
export function hit(o, x, y, action, material) {
  if(o.kind==="Photo"){
    const box=photoBounds(o,material);
    const a=o.rot*Math.PI/180,dx=x-o.x,dy=y-o.y;
    return Math.abs(dx*cos(a)+dy*sin(a))<=box.w*o.s/2 && Math.abs(dy*cos(a)-dx*sin(a))<=box.h*o.s/2;
  }
  if (o.pts)
    return strokePixels(o).indices.some(
      (i) =>
        Math.abs(((i >> 2) % W) - x) < 10 &&
        Math.abs(Math.floor(i / (W * 4)) - y) < 10,
    );
  let c = action?.currentMask || masks.get(o);
  if (!c) {
    c = mask(o);
    masks.set(o, c);
  }
  return c.getImageData(x - 10, y - 10, 20, 20).data.some((v) => v);
}

export function render(
  el,
  state,
  side,
  light = 0,
  progress = 1,
  rise = 0,
  reaction = null,
  gpu = null,
  automatic = false,
) {
  const pearl = gpu?.stockId===5 ? gpu:null;
  let { m, palette, pages } = state,
    c = el.getContext("2d"),
    metal = m === 2 ? makeMetal(c, palette[m], light, rise) : null;
  const photos=pages[side].filter(o=>o.kind==="Photo");
  if (m === 4 || m === 7) c.clearRect(0, 0, W, H);
  if (!pearl && !metal) {
    const stock =
      m === 5 && state.carved ? carvedStill() : m === 5 ? pearlSurface(W, H, light, rise) : surface(m, palette[m]);
    c.drawImage(stock, 0, 0, W, H);
  }
  if (metal && state.ornateMetal && !gpu) stampMetal(metal, metalScrolls(), 1, 1);
  if (metal && !state.ornateMetal && state.format && state.format !== "Die-cut")
    cornerStuds(metal);
  const time = progress < 1 ? timeline(pages[side], progress, automatic) : null;
  const inserts = metal || m === 5 ? photos.filter(o => o.framed) : [];
  if(m===7 && photos.length) printPhotos(c,photos,time,cardstockPulp);
  let img = pearl
      ? { width: W, height: H }
      : metal
        ? metal.image
        : c.getImageData(0, 0, W, H),
    d = img.data;
  // The same view direction drives the foil and textile nap.
  const reflected = light + rise * 0.31;
  const diffuse = Math.max(-0.45, Math.min(0.45, (light - rise * 0.5) * 0.16));
  if (m === 0)
    for (let y = 0, i = 0; y < H; y++)
      for (let x = 0; x < W; x++, i += 4) {
        let k = 11 * cos(x * 0.006 + y * 0.003 + reflected * 4);
        for (let j = 0; j < 3; j++) d[i + j] += k;
      }
  else if (m !== 5 && !metal && diffuse) {
    const gain = 1 + 0.19 * diffuse;
    for (let i = 0; i < d.length; i += 4) {
      d[i] *= gain;
      d[i + 1] *= gain;
      d[i + 2] *= gain;
    }
  }
  const print = m === 4 ? inkDensity(W, H) : null;
  const dies = [];
  for (let o of pages[side]) {
    if(o.kind==="Photo" && (m===4||m===7))continue;
    if (isGame(o)) continue;
    const t = time ? time(o) : 1;
    if (t <= 0) continue;
    const action = reaction?.get(o);
    const replay =
      !!action ||
      (t < 1 &&
        ((!animated(o) && o.text != null) ||
          o.animation === "Write on" ||
          o.pts));
    const opacity = replay ? 1 : t;
    const press =
      o.animation === "Press" ||
      (!animated(o) &&
        !o.pts &&
        o.text == null &&
        ["Emboss", "Deboss", "Engrave"].includes(finishFor(o, m, state.embroidered, state.scalloped)))
        ? t
        : 1;
    let f = finishFor(o, m, state.embroidered, state.scalloped),
      thread = f === "Embroidery",
      dip = ["Deboss", "Engrave"].includes(f),
      ink = print
        ? null
        : o.color
            .slice(1)
            .match(/../g)
            .map((a) => parseInt(a, 16)),
      depth = o.depth || 3;
    const relief = (metal || m === 7 || m === 5) && (dip || f === "Emboss");
    const paperText = m === 7 && f === "Emboss" && o.text != null;
    if (paperText) {
      if (!paperLetters.has(o)) paperLetters.set(o, { ...o, extraStroke: .007 });
      o = paperLetters.get(o);
    }
    const illustration = tonal(o.kind) && !o.framed;
    function collectDie(alpha, indices) {
      dies.push({
        samples: dieHeights(img, o, f, alpha, indices, replay, illustration),
        strength: opacity * press * (paperText ? 1.85 : 1),
        // A tonal die includes a broad swell underneath its fine hatching.
        // Compare its height in the same units as a solid vector die.
        profile: illustration ? 4.84 / 1.65 : 1,
      });
    }
    if (relief && !replay && hasDie(o, f)) {
      collectDie();
      continue;
    }
    let indices, alpha;
    if (o.pts && !replay) {
      let pixels = strokePixels(o);
      indices = pixels.indices;
      alpha = scratch;
      for (let k = 0; k < indices.length; k++)
        alpha[indices[k]] = pixels.values[k];
    } else {
      let ctx = masks.get(o);
      if (replay) {
        ctx = mask(o, t, action);
        if (action) action.currentMask = ctx;
      } else if (!ctx) {
        ctx = mask(o);
        masks.set(o, ctx);
      }
      alpha = ctx.getImageData(0, 0, W, H).data;
    }
    if (relief) {
      collectDie(alpha, indices);
      if (indices) for (const i of indices) alpha[i] = 0;
      continue;
    }
    for (let p = 0, count = indices ? indices.length : W * H; p < count; p++) {
      let i = indices ? indices[p] : p * 4 + 3;
      if (!alpha[i]) continue;
      let x = (i >> 2) % W,
        y = Math.floor(i / (4 * W)),
        a = (opacity * alpha[i]) / 255,
        off = 4 * (W + 1),
        edge = 0;
      if (m === 7 && f === "Ink") {
        // Anchor ink uptake to the same fibres as the sheet, even during write-on.
        const tooth = cardstockPulp[i >> 2];
        const density = state.embroidered || state.scalloped ? uptake(tooth) : Math.min(.97, .88 - .018 * tooth - .035 * Math.max(0, tooth - 4));
        for (let k = i - 3; k < i; k++) d[k] *= 1 - a * density;
        continue;
      }
      if (m === 4) {
        // Soften hard mask edges and let the underlying stock show through.
        const neighbours =
          (alpha[i - 4] || 0) +
          (alpha[i + 4] || 0) +
          (alpha[i - W * 4] || 0) +
          (alpha[i + W * 4] || 0);
        const deposit =
          ((a * 0.78 + (opacity * neighbours * 0.22) / 1020) * print[i >> 2]) /
          255;
        // Multiply both the sheet and whatever is visible behind it.
        // For sheet alpha A and transmission T, the backdrop's remaining
        // contribution is (1-A)*T. Canvas ImageData stores straight RGB.
        const transmission = 1 - deposit * (1 - inkGrey / 255);
        const sheetAlpha = d[i] / 255;
        const coverage = 1 - (1 - sheetAlpha) * transmission;
        const retained = (sheetAlpha * transmission) / coverage;
        for (let k = i - 3; k < i; k++) d[k] *= retained;
        d[i] = coverage * 255;
        continue;
      }
      for (let k = 1; k <= depth; k++)
        edge +=
          ((alpha[i + k * off] || 0) - (alpha[i - k * off] || 0)) /
          (255 * depth);
      let phase =
          ((x * 0.83 + y * 0.55 + sin(y * 0.05) * 2) * 6.28) / (o.stitch || 6),
        rib = sin(phase),
        grain = sin(x * 92.1 + y * 57.1) * 7;
      if (thread && o.style === "Running" && rib < -0.64) continue;
      let shine = sin(x * 0.009 + y * 0.004 + reflected * 5),
        shadow = i + off * Math.ceil(depth * 0.8);
      for (let j = 0; j < 3; j++) {
        let n = i - 3 + j,
          b = d[n],
          v = ink[j];
        if (thread)
          v =
            v * (0.91 + 0.19 * rib) +
            Math.max(0, rib) * (29 + diffuse * 40) +
            grain +
            edge * (65 + diffuse * 34) +
            (o.style === "Chain" ? 25 * cos(phase + sin(y) * 2) : 0);
        else if (f === "Foil")
          v =
            v * (0.86 + 0.27 * shine) +
            65 * Math.pow(shine, 8) +
            edge * 43 +
            grain;
        else if (dip || f === "Emboss")
          v = b + (dip ? -1 : 1) * edge * 87 * press - depth * (dip ? 7 : 1);
        else if (f === "Gloss")
          v = b + 50 * Math.pow(shine, 6) - 10 + edge * 14;
        else if (f === "Puff") v += edge * 73 + 13;
        else
          v +=
            (b - 240) * (m === 6 ? 0.12 : m === 1 ? 0.09 : 0) +
            (o.pen === "Pencil" || o.pen === "Chalk" ? grain * 5 : 0);
        if ((thread || f === "Puff" || f === "Emboss") && !alpha[shadow])
          d[shadow - 3 + j] *= 1 - 0.2 * a * shadowWeight(shadow >> 2);
        d[n] = b * (1 - a) + v * a;
      }
    }
    if (indices) for (let i of indices) alpha[i] = 0;
  }
  if (pearl) {
    if (inserts.length) {
      c.clearRect(0, 0, W, H);
      drawInserts(c, inserts, time);
    }
    pearl.update(mergeRelief(dies, W, H, false, true), light, rise, inserts.length > 0);
    return;
  }
  if (metal && !dies.length) gpu?.captureMetal([], d);
  if (dies.length) {
    const points = mergeRelief(dies, W, H, m === 2, m === 5);
    if (metal) {
      // Preserve the unlit base for relighting the bevel during rotation.
      gpu?.captureMetal(points, d);
      stampMetal(metal, points, 1, 1);
    }
    else if (m === 5) shadePearl(d, points, light, rise, 1, 1);
    else shadePaper(d, points, light, rise, 1, 1);
  }
  if (m === 7 && state.scalloped) embossScallops(d, light, rise);
  c.putImageData(img, 0, 0);
  if (m === 7 && state.scalloped) cutScallops(c);
  else if (m === 7 && state.embroidered && !state.sample) cutLace(c);
  if (inserts.length) drawInserts(c, inserts, time);
  gpu?.update(null,light,rise);
}

// Static renderer for browsers without WebGL. Sample the same die as the shader.
let scrolls;
function metalScrolls() {
  if (scrolls) return scrolls;
  const a = carving().canvas.getContext("2d").getImageData(0,0,W,H).data;
  const points = [];
  const stride = W*8;
  for (let i=stride; i<a.length-stride; i+=4) {
    const x = (a[i+8]-a[i-8])/180;
    const y = (a[i+stride]-a[i-stride])/180;
    if (x || y || a[i+1]) points.push(i/4,x,y,a[i+1]*.31,0);
  }
  return scrolls = Float32Array.from(points);
}

let metalSample;
export function metalPreview(color) {
  if (metalSample?.color !== color) {
    const c = canvas(W, H);
    const stock = makeMetal(c, color, 0, 0);
    stampMetal(stock, metalScrolls(), 1, 1);
    c.putImageData(stock.image, 0, 0);
    const small = canvas(144, 180);
    small.imageSmoothingQuality = "high";
    small.drawImage(c.canvas, 0, 0, 144, 180);
    metalSample = {color, image: small.canvas};
  }
  return metalSample.image;
}
