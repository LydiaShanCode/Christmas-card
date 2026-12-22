import { reliefProfile } from "./metal";
import { mergeRelief } from "./relief";
import { shadePaper } from "./cardstock";

export const scallopedStock = "Scalloped cardstock";

let die;
function makeDie() {
  // One continuous cutting line. The little steps mark the transition
  // from the central arch to the shoulders of the invitation.
  const outline = `
    M600 8
    C714 8 772 43 827 82 L850 62 L872 78
    C1032 -35 1188 28 1188 201
    C1188 316 1125 397 1158 525
    C1177 598 1221 665 1166 750
    C1221 835 1177 902 1158 975
    C1125 1103 1188 1184 1188 1299
    C1188 1472 1032 1535 872 1422 L850 1438 L827 1418
    C772 1457 714 1492 600 1492
    C486 1492 428 1457 373 1418 L350 1438 L328 1422
    C168 1535 12 1472 12 1299
    C12 1184 75 1103 42 975
    C23 902 -21 835 34 750
    C-21 665 23 598 42 525
    C75 397 12 316 12 201
    C12 28 168 -35 328 78 L350 62 L373 82
    C428 43 486 8 600 8Z`;
  const path = new Path2D(outline);
  const plate = document.createElement("canvas");
  plate.width = 1200;
  plate.height = 1500;
  const c = plate.getContext("2d");
  c.save();
  c.clip(path);
  c.lineJoin = "round";
  // Stroke inward from the same die so the gutters stay parallel.
  for (const [width, operation] of [
    [83, "source-over"], [74, "destination-out"],
    [56, "source-over"], [34, "destination-out"],
  ]) {
    c.lineWidth = width;
    c.globalCompositeOperation = operation;
    c.stroke(path);
  }
  c.restore();
  const { width, height } = plate;
  const mask = c.getImageData(0, 0, width, height);
  const samples = reliefProfile(mask.data, width, height, 3, "Emboss", false);
  // mergeRelief reuses scratch space between frames. Keep the rim independent.
  const points = mergeRelief([{ samples, strength: 1.35, profile: 1 }], width, height).slice();
  return { path, points, plate, outline };
}

export function embossScallops(data, light, rise) {
  const { points } = die ??= makeDie();
  shadePaper(data, points, light, rise, 1, 1);
}

export function cutScallops(ctx) {
  ctx.save();
  ctx.globalCompositeOperation = "destination-in";
  ctx.fill(die.path);
  ctx.restore();
}

let previewStock;
export function scallopPreview(stock) {
  const { plate } = die ??= makeDie();
  if (previewStock !== stock) {
    const c = plate.getContext("2d");
    c.clearRect(0, 0, plate.width, plate.height);
    c.drawImage(stock, 0, 0);
    const img = c.getImageData(0, 0, plate.width, plate.height);
    embossScallops(img.data, 0, 0);
    c.putImageData(img, 0, 0);
    cutScallops(c);
    previewStock = stock;
  }
  return plate;
}

// Sample the same cutting die for the physical edge during turns.
let contour;
export function scallopedRim() {
  if (contour) return contour;
  const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
  path.setAttribute("d", (die ??= makeDie()).outline);
  const step = path.getTotalLength() / 512;
  contour = Array.from({ length: 512 }, (_, i) => {
    const { x, y } = path.getPointAtLength(i * step);
    return [x / 1200, y / 1500];
  });
  return contour;
}
