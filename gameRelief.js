import { contactShade } from "./relief";
import { shadePaper } from "./cardstock";
import { shadePearl } from "./pearl";
import { makeMetal, stampMetal, reliefProfile } from "./metal";
import { printGame } from "./vellum";

// Bake the same rounded shoulder and broad roll as lettering once per pose.
// Alpha carries height. The premultiplied red channel carries contact shade.
const peak = (1.45 + 2 * .43) * 1.65;
export function pressSprite(ctx, finish = "Emboss") {
  const engraved = finish === "Engrave";
  const { width, height } = ctx.canvas;
  const image = ctx.getImageData(0, 0, width, height);
  const profile = reliefProfile(image.data, width, height, 2, finish, false);
  // Recess the small engraved cuts independently of the outer shoulder.
  const cuts = image.data;
  const relief = ctx.createImageData(width, height);
  for (let j = 0; j < profile.length; j += 3) {
    const i = profile[j] * 4;
    const cut = cuts[i + 1] / 255;
    const z = engraved ? -profile[j + 1] / 2.85 * (.76 + .24 * cut)
      : profile[j + 1] / peak * (1 - .48 * cut);
    relief.data[i + 3] = z * 255;
    relief.data[i] = z ? (profile[j + 2] + 34 * cut) / z : 0;
  }
  ctx.putImageData(relief, 0, 0);
}

export function gameFinish(ctx, material, color, light = 0, rise = 0, placement) {
  if (material === 4) return () => {printGame(ctx); placement?.pearl?.game(ctx.canvas,placement);};
  const { width, height } = ctx.canvas;
  const mask = document.createElement("canvas");
  mask.width = width;
  mask.height = height;
  const soft = mask.getContext("2d", { willReadFrequently: true });
  if (material===5 && placement?.pearl) return () => {
    soft.clearRect(0,0,width,height);
    soft.drawImage(ctx.canvas,0,0);
    placement.pearl.game(mask,placement);
  };
  const metal = material === 2 ? makeMetal(ctx, color, light, rise, placement) : null;
  const pearl = material === 5;
  const base = metal ? metal.image.data.slice() : null;
  const neutral = pearl ? 218 : 235;
  const output = metal?.image ?? ctx.createImageData(width, height);
  const pixels = output.data;
  if (metal) pixels.fill(0);
  const paper = material === 7;
  const angle = (placement?.rot || 0) * Math.PI / 180;
  const cos = Math.cos(angle), sin = Math.sin(angle);
  const stride = width * 4;
  let slopes = new Float32Array(5 * Math.ceil(width * height / 5));
  let previous = 0;
  soft.filter = "blur(1px)";
  return () => {
    soft.clearRect(0, 0, width, height);
    soft.drawImage(ctx.canvas, 0, 0);
    const alpha = soft.getImageData(0, 0, width, height).data;
    for (let j = 0; j < previous; j += 5) pixels[4 * slopes[j] + 3] = 0;
    let n = 0;
    for (let i = stride + 7; i < alpha.length - stride - 4; i += 4) {
      const column = (i >> 2) % width;
      const x = column && column < width - 1 ? alpha[i + 4] - alpha[i - 4] : 0;
      const y = alpha[i + stride] - alpha[i - stride];
      const contour = metal && column >= 4 && column < width-4 &&
        i >= 4*stride && i < alpha.length-4*stride;
      if (!(x || y || alpha[i]) && !(contour &&
        (alpha[i-16] || alpha[i+16] || alpha[i-4*stride] || alpha[i+4*stride]))) continue;
      if (n === slopes.length) {
        const larger = new Float32Array(n * 2);
        larger.set(slopes);
        slopes = larger;
      }
      const scale = (pearl ? -2.12 : 2.12) / (0.93 * 255 / peak + Math.sqrt(x*x + y*y));
      slopes[n++] = i >> 2;
      slopes[n++] = (x*cos - y*sin) * scale;
      slopes[n++] = (x*sin + y*cos) * scale;
      slopes[n++] = alpha[i-3] * alpha[i] / 255 +
        (contour ? 46 * contactShade(alpha, i, 4, stride, 1 / 255) : 0);
      slopes[n++] = pearl ? 1.45 * alpha[i] / 255 : 0;
      for (let k = i - 3; k < i; k++) pixels[k] = base ? base[k] : neutral;
    }
    previous = n;
    const points = slopes.subarray(0, n);
    if (metal) stampMetal(metal, points, 1, 1);
    else if (pearl) shadePearl(pixels, points, light, rise, 1, 1.28);
    else shadePaper(pixels, points, light, rise, 1, 1.24);

    // Convert the change in reflected light to a translucent overlay.
    for (let j = 0; j < n; j += 5) {
      const i = 4 * slopes[j];
      // Paper scatters light. Preserve the grain even along the raised edge
      // and concentrate contrast in the contact shadow below the lip.
      if (paper) {
        const delta = pixels[i] - neutral;
        const lit = delta > 0;
        const strength = lit ? Math.min(0.54, delta / 30) : -delta / neutral;
        const coverage = 255 * strength + 0.055 * alpha[i + 3] * (1 - strength);
        pixels[i] = pixels[i + 1] = pixels[i + 2] = lit ? 255 * 255 * strength / coverage : 0;
        pixels[i + 3] = coverage;
        continue;
      }
      let opacity = 0;
      for (let k = i; k < i + 3; k++) {
        const b = base ? base[k] : neutral;
        const delta = pixels[k] - b;
        opacity = Math.max(opacity, delta > 0 ? delta / (255 - b) : -delta / (b || 1));
      }
      // Flat areas transmit the underlying stock without a gray fill.
      pixels[i + 3] = 255 * opacity;
      if (opacity) for (let k = i; k < i + 3; k++) {
        const b = base ? base[k] : neutral;
        pixels[k] = (pixels[k] - b * (1 - opacity)) / opacity;
      }
    }
    ctx.putImageData(output, 0, 0);
    placement?.pearl?.game(ctx.canvas,placement);
  };
}
