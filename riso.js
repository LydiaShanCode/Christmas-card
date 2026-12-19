// Interior averages of the supplied print chart, in row order.
const chart = `c6c096 ccb997 d0ad91 d39885 eb6175 b0abaf b0aa90 b1a86d aea133
babaa2 c2b4a1 c3a59a c89492 ec6d81 bdaaae bca78c bea86d baa235
aab3a6 b5aea9 b79fa3 bb8998 ea588d cba9ad cca88f cba970 c9a737
9aa9ae a6a6ae a798aa ab839e ea5593 d7a7aa d7a58c d8a571 d5a137
819db2 8e99b1 8b87ab 9077a5 ea59a1 dfa2ab e0a08c e0a06c de9f37
558ab3 6889b3 5f74ac 6562a4 ea56a8 ec8da7 ec8b87 ec8e68 ea8e34
2961aa 2b64ac 2354a5 1c469e ea52af ea579d ea587d eb6162 ec6e2d`;

const linear = Array.from({ length: 256 }, (_, i) => {
  const v = i / 255;
  return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
});

function oklab(red, green, blue) {
  const r = linear[red],
    g = linear[green],
    b = linear[blue];
  const l = Math.cbrt(0.41222147 * r + 0.53633254 * g + 0.05144599 * b);
  const m = Math.cbrt(0.2119035 * r + 0.68069955 * g + 0.10739696 * b);
  const s = Math.cbrt(0.08830246 * r + 0.28171884 * g + 0.6299787 * b);
  return [
    0.21045426 * l + 0.79361779 * m - 0.00407205 * s,
    1.9779985 * l - 2.42859221 * m + 0.45059371 * s,
    0.02590404 * l + 0.78277177 * m - 0.80867577 * s,
  ];
}

const inks = chart.split(/\s+/).map((hex) => {
  const rgb = hex.match(/../g).map((pair) => parseInt(pair, 16));
  return { rgb, lab: oklab(...rgb) };
});

export function nearestInk(r, g, b) {
  const [l, a, z] = oklab(r, g, b);
  let best = Infinity,
    match;
  for (const ink of inks) {
    const lab = ink.lab;
    const distance = (l - lab[0]) ** 2 + (a - lab[1]) ** 2 + (z - lab[2]) ** 2;
    if (distance < best) {
      best = distance;
      match = ink.rgb;
    }
  }
  return match;
}

const clamp = (v) => Math.min(1, Math.max(0, v));
// The three saturated endpoints on the chart. Offsets are in print pixels.
const plates = [
  { ink: inks[54].rgb, dx: -2, dy: 0, angle: 15 },
  { ink: inks[58].rgb, dx: 1, dy: -1, angle: 75 },
  { ink: inks[26].rgb, dx: 0, dy: 2, angle: 45 },
];

export function screenPrint(source, output, w, h) {
  let seed = 783;
  const noise = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const layers = plates.map(({ dx, dy, angle }, channel) => {
    const mask = new Float32Array(w * h);
    const a = (angle * Math.PI) / 180,
      c = Math.cos(a) / 9,
      s = Math.sin(a) / 9;
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const X = x + dx,
          Y = y + dy;
        const edge = Math.min(X, Y, w - 1 - X, h - 1 - Y);
        if (edge < 0) continue;
        const i = 4 * (X + w * Y);
        const tone = clamp((243 - source[i + channel]) / 215);
        if (!tone) continue;
        // Keep the deepest shadows blue and avoid muddy three-ink solids.
        const black = clamp(
          (243 - Math.max(source[i], source[i + 1], source[i + 2])) / 215,
        );
        const density = clamp(tone * 1.12 - black * [0, 0.42, 0.76][channel]);
        const u = x * c + y * s,
          v = y * c - x * s;
        const radius = (u - Math.round(u)) ** 2 + (v - Math.round(v)) ** 2;
        const pressure =
          0.065 * Math.sin(x * 0.047 + y * 0.026) +
          0.038 * Math.sin(y * 0.13 - x * 0.02);
        const dot = clamp(
          0.5 +
            4 * (density - 2.65 * radius + pressure + (noise() - 0.5) * 0.29),
        );
        const bleed = clamp((edge + noise() * 4 - 1.5) / 4);
        mask[x + y * w] =
          bleed * (0.38 * density + 0.62 * dot) * (1 - 0.13 * noise());
      }
    return mask;
  });
  for (let p = 0; p < w * h; p++) {
    const i = p * 4;
    const alpha = Math.min(
      1,
      (layers[0][p] + layers[1][p] + layers[2][p]) * 1.45,
    );
    if (!alpha) continue;
    // Multiply the three translucent passes, then snap overlaps to the chart.
    for (let k = 0; k < 3; k++) {
      let light = 255;
      for (let j = 0; j < 3; j++)
        light *= 1 - layers[j][p] * (1 - plates[j].ink[k] / 255);
      output[i + k] = 255 - (255 - light) / alpha;
    }
    const rgb = nearestInk(output[i], output[i + 1], output[i + 2]);
    output.set(rgb, i);
    output[i + 3] = 255 * alpha;
  }
}
