// Run from the repository root with Node and FFmpeg. Each pose is held for
// one stop-motion exposure. The paper stays still behind the sealed envelope.
import { execFileSync } from "node:child_process";

const width = 1200,
  height = 630;
const stock = execFileSync(
  "ffmpeg",
  [
    "-loglevel",
    "error",
    "-i",
    "public/sealed-envelope.jpg",
    "-pix_fmt",
    "rgb24",
    "-f",
    "rawvideo",
    "pipe:1",
  ],
  { maxBuffer: width * height * 3 + 1024 },
);

// Hand-spaced degrees and pixel offsets, pivoting around the seal.
const poses = [
  [0, 0, 0],
  [-0.25, 0, -1],
  [-0.85, -1, -3],
  [-1.35, -2, -5],
  [-1.25, -2, -5],
  [-0.65, -1, -3],
  [0.15, 0, -2],
  [0.85, 1, -3],
  [1.1, 1, -3],
  [0.6, 1, -1],
  [0.12, 0, 0],
  [-0.14, 0, -1],
  [0, 0, 0],
];
const frames = poses.map(([degrees, dx, dy]) => {
  const frame = Buffer.from(stock);
  if (!degrees) return frame;
  const angle = (degrees * Math.PI) / 180;
  const c = Math.cos(angle),
    s = Math.sin(angle);
  for (let y = 42; y < 588; y++)
    for (let x = 268; x < 932; x++) {
      const u = 600 + c * (x - dx - 600) + s * (y - dy - 346);
      const v = 346 - s * (x - dx - 600) + c * (y - dy - 346);
      const a = u - Math.floor(u),
        b = v - Math.floor(v);
      const src = (Math.floor(v) * width + Math.floor(u)) * 3;
      const dst = (y * width + x) * 3;
      if (stock[src] - stock[src + 1] < 12 && stock[dst] - stock[dst + 1] < 12)
        continue;
      for (let k = 0; k < 3; k++) {
        const i = src + k,
          j = i + width * 3;
        const top = stock[i] * (1 - a) + stock[i + 3] * a;
        const bottom = stock[j] * (1 - a) + stock[j + 3] * a;
        frame[dst + k] = Math.round(top * (1 - b) + bottom * b);
      }
    }
  return frame;
});
execFileSync(
  "ffmpeg",
  [
    "-loglevel",
    "error",
    "-y",
    "-f",
    "rawvideo",
    "-pix_fmt",
    "rgb24",
    "-s",
    "1200x630",
    "-framerate",
    "8",
    "-i",
    "pipe:0",
    "-filter_complex",
    "split[a][b];[a]palettegen=reserve_transparent=0[p];[b][p]paletteuse=dither=none:diff_mode=rectangle",
    "-loop",
    "0",
    "-final_delay",
    "135",
    "public/sealed-envelope.gif",
  ],
  { input: Buffer.concat(frames) },
);
