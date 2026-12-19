import { shadowWeight } from "./relief";

// A fixed field of growth bands, local shell slopes and optical thickness.
// Only the incident light changes as the card tilts.
const lattice = new Float32Array(65536);
let seed = 73;
for (let i = 0; i < lattice.length; i++) {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  lattice[i] = seed / 2147483648 - 1;
}
export function noise(x, y) {
  const a = Math.floor(x),
    b = Math.floor(y),
    p = a + 256 * b;
  let u = x - a,
    v = y - b;
  u *= u * (3 - 2 * u);
  v *= v * (3 - 2 * v);
  return (
    (1 - v) * ((1 - u) * lattice[p & 65535] + u * lattice[(p + 1) & 65535]) +
    v * ((1 - u) * lattice[(p + 256) & 65535] + u * lattice[(p + 257) & 65535])
  );
}
// Signed distance in card widths. Both the silhouette and rolled normals
// follow this same outline, including the slight bow of each side.
export function rim(x, y) {
  const u = x-.5, v = y-.5;
  const r = .145 + .023*u - .065*u*v;
  const a = Math.abs(u) - .498 + r + .061*v*v + .002*Math.sin(13*y+u*4);
  const b = Math.abs(v)*1.25 - .622 + r + .054*u*u + .002*Math.sin(10*x+v*3);
  return r - Math.min(0, Math.max(a,b)) - Math.hypot(Math.max(a,0),Math.max(b,0));
}

export const pearlOutline = "polygon(" + Array.from({length: 320}, (_,i) => {
  const angle = i*Math.PI/160, x = Math.cos(angle), y = Math.sin(angle);
  let lo = 0, hi = .75;
  for (let n=0; n<17; n++) {
    const mid = (lo+hi)*.5;
    if (rim(.5+x*mid,.5+y*mid)>0) lo=mid;
    else hi=mid;
  }
  return (50+100*x*lo).toFixed(3)+"% "+(50+100*y*lo).toFixed(3)+"%";
}).join(",") + ")";

function shell(w, h) {
  const map = new Float32Array(w*h*6);
  for (let j=0,p=0; j<h; j++) {
    for (let i=0; i<w; i++) {
      const x = (i+.5)/w, y = (j+.5)/h;
      const distance = rim(x,y);
      const roll = Math.exp(-Math.max(0,distance)*26);
      const nx = (rim(x-.002,y)-rim(x+.002,y))*250;
      const ny = (rim(x,y-.002)-rim(x,y+.002))*200;
      const body = noise(3*x+18,3.6*y+9);
      const drift = noise(4*x+3,4*y+body*.4);
      const u = x+.025*drift, v = y+.028*body;
      const pits = noise(11*u,12*v);
      const silk = noise(34*u+v*14,42*v) + .48*noise(98*u,90*v);
      const grain = noise(i,j);
      const uneven = .06 + .15*roll + .09*Math.max(0,drift);
      map[p++] = (x-.5)*.5 + nx*roll*1.27 + .095*body + uneven*(pits+.35*silk);
      map[p++] = (y-.5)*.44 + ny*roll*1.27 + .105*drift + uneven*(noise(12*u+7,13*v)+.4*silk);
      map[p++] = 2*body + 1.2*drift + .56*pits + .19*silk;
      map[p++] = 8*body + 5*drift + 3*pits + 2.6*grain + silk*(2.7+roll*6);
      map[p++] = roll;
      map[p++] = Math.max(0, noise(5*u+12,5*v+3)+.25*pits+.12*silk);
    }
  }
  return map;
}
const sheets = new Map();
export function pearlSurface(width, height, light = 0, rise = 0) {
  const w = Math.min(900, width),
    h = Math.round((height * w) / width);
  const key = width + "," + height;
  let sheet = sheets.get(key);
  if (!sheet) {
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    sheet = { canvas, ctx, map: shell(w, h), image: ctx.createImageData(w, h) };
    sheets.set(key, sheet);
  }
  if (sheet.light === light && sheet.rise === rise) return sheet.canvas;
  const { map, image, ctx } = sheet,
    d = image.data;
  const dx = Math.sin(light * 0.85),
    dy = Math.sin(rise * 0.61);
  const tilt = Math.min(1, Math.hypot(dx,dy)*2.7);
  for (let p=0,i=0; p<map.length; p+=6,i+=4) {
    const x = map[p] - .58*dx, y = map[p+1] - .58*dy;
    const roll = map[p+4];
    // Broad studio reflection and narrow glints where the sides curl.
    const sky = 1/(1+3*(x+.23)**2+4*(y+.36)**2);
    const window = 1/(1+8*(x+.16)**2+105*(y+.54)**2);
    const glint = 1/(1+130*(x+.74)**2+6*y*y)
      + 1/(1+8*x*x+155*(y-.72)**2);
    const flash = 1/(1+15*(x+.08)**2+26*(y-.18)**2);
    const phase = map[p+2]+dx*6.2-dy*5.4;
    const patch = map[p+5];
    const colour = patch*(8+tilt*16)*(.26+flash+roll);
    const blue = (1+Math.sin(phase-1.2))*(1.6+tilt*3)*(flash+patch);
    const polish = .52 + .26*Math.sin(map[p+2]*2.1) + .34*patch;
    const warmth = roll*roll;
    const tone = 202+map[p+3]+sky*28+(window*53+glint*63)*polish-roll*16;
    d[i] = tone-blue+warmth*18+colour*Math.cos(phase);
    d[i+1] = tone+2+warmth*8+colour*Math.cos(phase-2.1);
    d[i+2] = tone+blue+6-warmth*14+flash*4+colour*Math.cos(phase+2.1);
    d[i+3] = 255;
  }
  ctx.putImageData(image, 0, 0);
  sheet.light = light;
  sheet.rise = rise;
  return sheet.canvas;
}

// Signed normals point into the cut. Light scatters at the floor and
// catches the opposite bevel in a thin ivory line, without an exterior shadow.
export function shadePearl(data, points, light, rise, opacity, press) {
  const lx = 0.62 - 0.87 * light, ly = 0.78 - 0.65 * rise;
  const scale = 1 / Math.hypot(lx, ly, .65);
  for (let j = 0; j < points.length; j += 5) {
    const i = points[j] * 4, x = points[j+1], y = points[j+2];
    const depth = points[j+4];
    const facing = (x * lx + y * ly) * scale;
    const slope = x*x + y*y;
    const facet = Math.min(1, slope * 7) /
      (1 + 16 * (facing - .56) ** 2 + 2 * Math.max(0, slope - facing*facing));
    const cavity = depth * (11 + Math.min(12, points[j+3] * .46)) * shadowWeight(points[j]);
    const shade = (72 * facing + 50 * facet - cavity) * opacity * press;
    for (let k = 0; k < 3; k++) {
      const base = data[i+k];
      data[i+k] = base + shade * (shade > 0 ? (1 - base / 510) * (1 - .09*k) : .79 + .08*k);
    }
  }
}
