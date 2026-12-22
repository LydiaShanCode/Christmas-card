import { paperGrain } from "./cardstock";

// The same fibres absorb ink at the same positions on every animation frame.
export const inkGrey = 88;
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
    for (let p = 0; p < density.length; p++) {
      const i = 4 * p;
      image.data[i] = image.data[i+1] = image.data[i+2] = inkGrey;
      image.data[i+3] = density[p];
    }
    c.putImageData(image, 0, 0);
  }
  ctx.save();
  ctx.resetTransform();
  ctx.globalCompositeOperation = "source-in";
  ctx.drawImage(gameMask, 0, 0);
  ctx.restore();
}

// Embed short fibre bundles in the sheet once, so the texture stays put
// while a drawing or illustration moves over it.
export function vellumStock(ctx, image) {
  const { width: w, height: h, data } = image;
  const grain = paperGrain(w, h);
  const clouds = paperGrain(Math.ceil(w/9)+1, Math.ceil(h/9)+1);
  const stride = Math.ceil(w/9)+1;
  for (let p = 0; p < grain.length; p++) {
    const x = p % w, y = Math.floor(p/w);
    const u = x/9, v = y/9, a = u%1, b = v%1;
    const q = Math.floor(v)*stride + Math.floor(u);
    const pulp = (1-b)*((1-a)*clouds[q]+a*clouds[q+1]) +
      b*((1-a)*clouds[q+stride]+a*clouds[q+stride+1]);
    const fibre = grain[p]*.82;
    const i = 4*p;
    data[i] = 245 + fibre;
    data[i+1] = 244 + fibre;
    data[i+2] = 239 + fibre;
    data[i+3] = 184 + fibre*1.55 + pulp*1.15;
  }
  ctx.putImageData(image, 0, 0);
  let seed = 372;
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  ctx.save();
  ctx.lineCap = "round";
  for (let i = 0; i < w*h/58; i++) {
    const x = random()*w, y = random()*h;
    const angle = random()*Math.PI, length = 2+random()**3*16;
    const dx = Math.cos(angle)*length, dy = Math.sin(angle)*length;
    ctx.strokeStyle = random() < .73 ? "#fffef836" : "#766e601a";
    ctx.lineWidth = .35 + random()*.98;
    ctx.beginPath();
    ctx.moveTo(x,y);
    ctx.quadraticCurveTo(x+dx*.5+random()*3-1.5,y+dy*.5+random()*3-1.5,x+dx,y+dy);
    ctx.stroke();
  }
  ctx.restore();
}
