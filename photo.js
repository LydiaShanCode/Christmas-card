import { screenPrint } from "./riso.js";

// Only the resized image travels with a card. Re-encoding drops camera metadata.
const pictures = new Map();
// Shared links carry a smaller copy. The riso screen print hides the
// difference, and a short link survives messaging apps.
const shareSize = 400,
  shareQuality = 0.65;
const shared = new Map();
export function sharePhoto(src) {
  return shared.get(src) || src;
}
function canvas(w, h) {
  const el = document.createElement("canvas");
  el.width = w;
  el.height = h;
  return el.getContext("2d");
}
export async function importPhoto(file) {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 640 / Math.max(bitmap.width, bitmap.height));
  const c = canvas(
    Math.max(1, Math.round(bitmap.width * scale)),
    Math.max(1, Math.round(bitmap.height * scale)),
  );
  c.fillStyle = "#fff";
  c.fillRect(0, 0, c.canvas.width, c.canvas.height);
  c.imageSmoothingQuality = "high";
  c.drawImage(bitmap, 0, 0, c.canvas.width, c.canvas.height);
  bitmap.close();
  const src = c.canvas.toDataURL("image/jpeg", 0.78);
  await preparePhoto(src);
  return src;
}

export async function preparePhoto(src) {
  if (typeof src !== "string" || !/^data:image\/(jpeg|webp);base64,/.test(src))
    throw Error("Invalid photo");
  if (pictures.has(src)) return;
  const img = new Image();
  img.src = src;
  await img.decode();
  const fit = shareSize / Math.max(img.width, img.height);
  if (fit < 1) {
    const small = canvas(
      Math.max(1, Math.round(img.width * fit)),
      Math.max(1, Math.round(img.height * fit)),
    );
    small.imageSmoothingQuality = "high";
    small.drawImage(img, 0, 0, small.canvas.width, small.canvas.height);
    // WebP is about a third smaller. Fall back to JPEG where it can't be encoded.
    let copy = small.canvas.toDataURL("image/webp", shareQuality);
    if (!copy.startsWith("data:image/webp;base64,"))
      copy = small.canvas.toDataURL("image/jpeg", shareQuality);
    if (copy.length < src.length) shared.set(src, copy);
  }
  const scale = 720 / Math.max(img.width, img.height);
  const w = Math.max(1, Math.round(img.width * scale)),
    h = Math.max(1, Math.round(img.height * scale));
  const c = canvas(w, h);
  c.drawImage(img, 0, 0, w, h);
  const image = c.getImageData(0, 0, w, h),
    pixels = image.data;
  const riso = canvas(w, h),
    print = riso.createImageData(w, h);
  screenPrint(pixels, print.data, w, h);
  for (let i = 0; i < pixels.length; i += 4) {
    const dark =
      1 -
      (0.24 * pixels[i] + 0.65 * pixels[i + 1] + 0.11 * pixels[i + 2]) / 255;
    pixels[i + 3] = 255 * Math.max(0, (dark - 0.018) / 0.982);
  }
  c.putImageData(image, 0, 0);
  riso.putImageData(print, 0, 0);
  pictures.set(src, { w, h, original: img, die: c.canvas, riso: riso.canvas });
}
// Leave space around a centered square print for the carved corner leaves.
const mountScale = .9;
const rails = [[3, 3], [14, 9]];
const [outerGap, outerWeight] = rails[rails.length - 1];

export function photoMask(c, o) {
  const p = pictures.get(o.photo);
  if (!p) return;
  // Keep the original tonal die for previously shared photos.
  if (!o.framed) {
    c.drawImage(p.die, -p.w / 2, -p.h / 2);
    return;
  }
  c.scale(mountScale, mountScale);
  for (const [gap, weight] of rails) {
    c.beginPath();
    c.roundRect(-p.w/2-gap, -p.h/2-gap, p.w+2*gap, p.h+2*gap, gap*.72);
    c.lineWidth = weight;
    c.stroke();
  }
}

export function drawInserts(ctx, photos, time) {
  for (const o of photos) {
    const p = pictures.get(o.photo);
    if (!p) continue;
    ctx.save();
    ctx.translate(o.x, o.y);
    ctx.rotate(o.rot * Math.PI / 180);
    ctx.scale(o.s * mountScale, o.s * mountScale);
    ctx.globalAlpha = .985 * (time ? time(o) : 1);
    ctx.translate(-p.w / 2, -p.h / 2);
    ctx.drawImage(p.original, 0, 0, p.w, p.h);
    // The top and left edges of the mount shade the print under the key light.
    for (const [dx, dy] of [[0, Math.min(8, p.h)], [Math.min(5, p.w), 0]]) {
      const shade = ctx.createLinearGradient(0, 0, dx, dy);
      shade.addColorStop(0, "rgba(37,28,21,.18)");
      shade.addColorStop(1, "rgba(37,28,21,0)");
      ctx.fillStyle = shade;
      ctx.fillRect(0, 0, dx || p.w, dy || p.h);
    }
    ctx.restore();
  }
}
let press, tooth;
export function printPhotos(card, photos, time, pulp) {
  const { width: w, height: h } = card.canvas;
  if (!press || press.canvas.width !== w || press.canvas.height !== h) {
    press = canvas(w, h);
    tooth = canvas(w, h);
    const mask = tooth.createImageData(w, h);
    // High fibres skip ink. The grain stays fixed when the picture moves.
    for (let p = 0; p < pulp.length; p++)
      mask.data[p * 4 + 3] = 255 - Math.max(0, pulp[p] - 2) ** 2 * 4;
    tooth.putImageData(mask, 0, 0);
  }
  press.clearRect(0, 0, w, h);
  for (const o of photos) placePhoto(press, o, time ? time(o) : 1);
  press.save();
  press.globalCompositeOperation = "destination-in";
  press.drawImage(tooth.canvas, 0, 0);
  press.restore();
  card.save();
  card.globalCompositeOperation = "multiply";
  card.drawImage(press.canvas, 0, 0);
  card.restore();
}
function placePhoto(ctx, o, opacity) {
  const p = pictures.get(o.photo);
  if (!p) return;
  const { riso } = p;
  ctx.save();
  ctx.translate(o.x, o.y);
  ctx.rotate((o.rot * Math.PI) / 180);
  ctx.scale(o.s, o.s);
  ctx.globalAlpha = opacity;
  ctx.globalCompositeOperation = "multiply";
  ctx.drawImage(riso, -p.w / 2, -p.h / 2);
  ctx.restore();
}
export function photoBounds(o, material) {
  const { w, h } = pictures.get(o.photo) || { w: 720, h: 720 };
  if (!o.framed || (material !== 2 && material !== 5)) return { x: 0, y: 0, w, h };
  const border = 2 * outerGap + outerWeight;
  return { x: 0, y: 0, w: (w + border) * mountScale, h: (h + border) * mountScale };
}
