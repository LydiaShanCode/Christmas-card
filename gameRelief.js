import { shadePaper } from "./cardstock";
import { shadePearl } from "./pearl";
import { makeMetal, stampMetal } from "./metal";
import { printGame } from "./vellum";

// Game art is a single moving height mask. Shade its slopes with the card's
// lighting model. A translucent face keeps silhouettes readable over the grain.
export function gameFinish(ctx, material, color, light = 0, rise = 0) {
  if (material === 4) return () => printGame(ctx);
  const { width, height } = ctx.canvas;
  const mask = document.createElement("canvas");
  mask.width = width;
  mask.height = height;
  const soft = mask.getContext("2d", { willReadFrequently: true });
  const metal = material === 2 ? makeMetal(ctx, color, light, rise) : null;
  const pearl = material === 5;
  const base = metal ? metal.image.data.slice() : null;
  const neutral = pearl ? 218 : 235;
  const output = metal?.image ?? ctx.createImageData(width, height);
  const pixels = output.data;
  if (metal) pixels.fill(0);
  const faceShade = metal ? 0.17 : pearl ? 0.23 : 0.26;
  const stride = width * 4;
  let slopes = new Float32Array(5 * Math.ceil(width * height / 5));
  let previous = 0;
  soft.filter = metal ? "blur(1px)" : "blur(1.5px)";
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
      if (!(x || y || alpha[i])) continue;
      if (n === slopes.length) {
        const larger = new Float32Array(n * 2);
        larger.set(slopes);
        slopes = larger;
      }
      const scale = 2.12 / (76 + Math.sqrt(x*x + y*y));
      slopes[n++] = i >> 2;
      slopes[n++] = x * scale;
      slopes[n++] = y * scale;
      // The raised lip blocks some light at the foot of the bevel.
      const outside = 1 - alpha[i] / 255;
      slopes[n++] = Math.min(1, (Math.abs(x) + Math.abs(y)) / 105) * outside * (metal ? 70 : 74);
      slopes[n++] = 0;
      for (let k = i - 3; k < i; k++) pixels[k] = base ? base[k] : neutral;
    }
    previous = n;
    const points = slopes.subarray(0, n);
    if (metal) stampMetal(metal, points, 1, 1);
    else if (pearl) shadePearl(pixels, points, light, rise, 1, 1.28);
    else shadePaper(pixels, points, light, rise, 1, 1.65);

    // Convert the change in reflected light to a translucent overlay.
    for (let j = 0; j < n; j += 5) {
      const i = 4 * slopes[j];
      let opacity = 0;
      for (let k = i; k < i + 3; k++) {
        const b = base ? base[k] : neutral;
        const delta = pixels[k] - b;
        opacity = Math.max(opacity, delta > 0 ? delta / (255 - b) : -delta / (b || 1));
      }
      // Composite the bevel over a muted face. Keep the lit rim bright
      // and the lower edge dark even when the card is tilted.
      const tone = faceShade * alpha[i + 3] / 255;
      const combined = opacity + tone * (1 - opacity);
      pixels[i + 3] = 255 * combined;
      if (combined) for (let k = i; k < i + 3; k++) {
        const b = base ? base[k] : neutral;
        pixels[k] = (pixels[k] - b * (1 - opacity)) / combined;
      }
    }
    ctx.putImageData(output, 0, 0);
  };
}
