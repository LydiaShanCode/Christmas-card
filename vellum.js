import { paperGrain } from "./cardstock";

// The same fibres absorb ink at the same positions on every animation frame.
const sheets = new Map();
export function inkDensity(w, h) {
  const key = w + "x" + h;
  if (!sheets.has(key)) {
    const grain = paperGrain(w, h);
    const density = new Uint8ClampedArray(w * h);
    for (let p = 0; p < density.length; p++) {
      const fibre = (grain[p - 1] || 0) + (grain[p + 1] || 0);
      const tooth = grain[p] + fibre * 0.32;
      // Small breaks where the ink skips the driest parts of the sheet.
      density[p] = Math.min(
        248,
        222 - tooth * 11 - Math.max(0, tooth - 4) * 15,
      );
    }
    sheets.set(key, density);
  }
  return sheets.get(key);
}

let gameMask;
export function printGame(ctx) {
  if (gameMask?.width !== ctx.canvas.width || gameMask?.height !== ctx.canvas.height) {
    const { width, height } = ctx.canvas;
    gameMask = document.createElement("canvas");
    gameMask.width = width;
    gameMask.height = height;
    const c = gameMask.getContext("2d");
    const image = c.createImageData(width, height);
    const density = inkDensity(width, height);
    for (let p = 0; p < density.length; p++) image.data[p * 4 + 3] = density[p];
    c.putImageData(image, 0, 0);
  }
  ctx.save();
  ctx.resetTransform();
  ctx.globalCompositeOperation = "destination-in";
  ctx.drawImage(gameMask, 0, 0);
  ctx.restore();
}
