// Press a monogram into wax. The letters are a height map lit from the upper
// left, so only highlights and shadows are drawn and any wax color shows through.
// The app and the link preview images share this, so they always match.
const N = 384;

function blur(source, radius) {
  let from = source, to = new Float32Array(source.length);
  for (let pass = 0; pass < 4; pass++) {
    const step = pass % 2 ? N : 1, line = pass % 2 ? 1 : N;
    for (let i = 0; i < N; i++) {
      const start = i * line;
      let sum = 0;
      for (let j = -radius; j < N; j++) {
        if (j + radius < N) sum += from[start + (j + radius) * step];
        if (j - radius - 1 >= 0) sum -= from[start + (j - radius - 1) * step];
        if (j >= 0) to[start + j * step] = sum / (radius * 2 + 1);
      }
    }
    [from, to] = [to, pass ? from : new Float32Array(source.length)];
  }
  return from;
}

function letters(text) {
  const canvas = Object.assign(document.createElement("canvas"), { width: N, height: N });
  const c = canvas.getContext("2d", { willReadFrequently: true });
  const family = 'px "Great Vibes", "Exposure VAR", Georgia, serif';
  c.fillStyle = c.strokeStyle = "white";
  c.lineJoin = "round";
  c.font = 100 + family;
  let box = c.measureText(text);
  const width = box.actualBoundingBoxLeft + box.actualBoundingBoxRight;
  const height = box.actualBoundingBoxAscent + box.actualBoundingBoxDescent;
  // Fit the letters inside the round face.
  const scale = Math.min((N * 0.78) / width, (N * 0.6) / height);
  c.font = 100 * scale + family;
  box = c.measureText(text);
  const x = (N + box.actualBoundingBoxLeft - box.actualBoundingBoxRight) / 2;
  const y = (N + box.actualBoundingBoxAscent - box.actualBoundingBoxDescent) / 2;
  // Molten wax can't hold the script's hairlines, so round and thicken them.
  c.lineWidth = N * 0.02;
  c.strokeText(text, x, y);
  c.fillText(text, x, y);
  return c;
}

// Real wax sets with small dimples. A fixed seed keeps every seal identical.
function wax() {
  let seed = 7;
  const speck = new Float32Array(N * N).map(() => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647 - 0.5;
  });
  const fine = blur(speck, 3), broad = blur(speck, 12);
  return fine.map((v, i) => v * 2.5 + broad[i] * 30);
}

export function waxMonogram(text) {
  const c = letters(text);
  const image = c.getImageData(0, 0, N, N), pixels = image.data;
  const flat = new Float32Array(N * N);
  for (let i = 0; i < flat.length; i++) flat[i] = pixels[i * 4 + 3] / 255;
  const edge = blur(flat, 2), body = blur(flat, 6), pool = blur(flat, 9);
  const bumps = wax();
  const height = edge.map((h, i) => h * 8 + body[i] * 17 + bumps[i]);
  const at = (x, y) => height[Math.max(0, Math.min(N - 1, y)) * N + Math.max(0, Math.min(N - 1, x))];
  const light = [-0.46, -0.62, 0.64];
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      const i = y * N + x;
      const nx = (at(x - 1, y) - at(x + 1, y)) / 2, ny = (at(x, y - 1) - at(x, y + 1)) / 2;
      const size = Math.hypot(nx, ny, 1);
      const lit = (nx * light[0] + ny * light[1] + light[2]) / size - light[2];
      // Reflection toward the viewer gives the wet, glossy edge.
      const shine = Math.max(0, (nx * -0.25 + ny * -0.36 + 0.9) / size) ** 34 * Math.min(1, Math.hypot(nx, ny) * 1.6);
      // The raised letters block light from the wax to their lower right.
      const cast = pool[Math.max(0, y - 9) * N + Math.max(0, x - 7)] * (1 - edge[i]);
      const bright = Math.max(0, lit) * 0.95 + shine * 1.05 + edge[i] * 0.1;
      const dark = Math.max(0, -lit) * 1.05 + cast * 0.62;
      const glow = bright > dark;
      pixels[i * 4] = glow ? 255 : 38;
      // Broad light stays red. Only the sharpest glints turn white.
      pixels[i * 4 + 1] = glow ? 70 + Math.min(1, shine * 1.5) * 165 : 0;
      pixels[i * 4 + 2] = glow ? 66 + Math.min(1, shine * 1.5) * 160 : 3;
      pixels[i * 4 + 3] = Math.min(0.92, Math.abs(bright - dark)) * 255;
    }
  c.putImageData(image, 0, 0);
  return c.canvas;
}
