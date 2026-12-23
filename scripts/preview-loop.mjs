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

// Start mid-rock. The first two exposures are 50 and 60 ms, then the
// movement eases into the original stop-motion cadence. Times in centiseconds.
const poses = [
  // degrees, dx, dy, onset
  [-3.9, -4, -9, 0],
  [-0.5, -1, -4, 5],
  [2.5, 2, -6, 11],
  [3.35, 3, -7, 19],
  [2.75, 2, -5, 29],
  [0.5, 1, -2, 39],
  [-1.4, -1, -3, 49],
  [-0.65, 0, -1, 59],
  [0, 0, 0, 69],
  [-1.25, -1, -3, 87],
  [-3.2, -3, -7, 97],
];
const timing = poses.map(([, , , time], i) => `${time}*eq(N,${i})`).join("+");
const frames = poses.map(([degrees, dx, dy]) => {
  const frame = Buffer.from(stock);
  if (!degrees) return frame;
  const angle = (degrees * Math.PI) / 180;
  const c = Math.cos(angle),
    s = Math.sin(angle);
  for (let y = 22; y < 608; y++)
    for (let x = 250; x < 950; x++) {
      const u = 600 + c * (x - dx - 600) + s * (y - dy - 346);
      const v = 346 - s * (x - dx - 600) + c * (y - dy - 346);
      if (v < 0 || v >= height - 1) continue;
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
    "100",
    "-i",
    "pipe:0",
    "-filter_complex",
    `scale=800:420:flags=lanczos,split[a][b];[a]palettegen=max_colors=48[p];[b][p]paletteuse=dither=none:diff_mode=rectangle,setpts='${timing}'`,
    "-fps_mode",
    "vfr",
    "-loop",
    "0",
    "-final_delay",
    "8",
    "public/sealed-envelope.gif",
  ],
  { input: Buffer.concat(frames) },
);
