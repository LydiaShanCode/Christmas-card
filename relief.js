// Attenuate contact shadows without washing out the bevel highlights.
// Hash the sample index so a stationary surface never shimmers.
export function shadowWeight(pixel) {
  const h = Math.imul(pixel ^ (pixel >>> 12), 0x9e3779b1);
  return .42 + .36 * ((h >>> 24) / 255);
}

// A layer supplies sparse [pixel, height, occlusion] samples. A sheet has
// only one exposed height at each pixel, even where several dies meet.
let heights, offsets, points;

// Light is blocked at the foot of a raised shape even on its lit side.
// Sample across the combined relief so touching shapes share one perimeter.
export function contactShade(data, i, step, stride, unit) {
  const z = data[i] * unit;
  if (z < 0 || z >= .48) return 0;
  const near = Math.max(data[i-4*step], data[i+4*step],
    data[i-4*stride], data[i+4*stride]);
  const diagonal = Math.max(data[i-3*stride-3*step], data[i-3*stride+3*step],
    data[i+3*stride-3*step], data[i+3*stride+3*step]);
  const wall = Math.max(near, diagonal) * unit - z;
  return Math.max(0, Math.min(1, wall * 1.65)) * (1 - z / .48);
}

export function mergeRelief(dies, width, height, contour = false, engraved = false) {
  const area = width * height;
  if (!heights || heights.length !== area) {
    heights = new Float32Array(area);
    offsets = new Int32Array(area);
  }
  const count = Math.min(
    area,
    dies.reduce((sum, d) => sum + d.samples.length / 3, 0),
  );
  if (!points || points.length < count * 5)
    points = new Float32Array(count * 5);
  let used = 0;
  for (const { samples, strength, profile } of dies) {
    for (let i = 0; i < samples.length; i += 3) {
      const p = samples[i],
        z = Math.fround((samples[i + 1] * strength) / profile),
        shade = samples[i + 2] * strength;
      // Use the index of the occlusion slot so zero always means untouched.
      const slot = offsets[p];
      if (!slot) {
        points[used] = p;
        offsets[p] = used + 3;
        points[used + 3] = shade;
        points[used + 4] = profile;
        heights[p] = z;
        used += 5;
      } else if (engraved ? z < heights[p] : z > heights[p]) {
        heights[p] = z;
        points[slot] = shade;
        points[slot + 1] = profile;
      } else if (z === heights[p]) {
        points[slot + 1] = Math.min(points[slot + 1], profile);
        points[slot] = Math.min(points[slot], shade);
      }
    }
  }

  // Differentiate after the union. The central difference spans both
  // shapes at their junction, removing the buried edge from reflections.
  for (let i = 0; i < used; i += 5) {
    const p = points[i];
    const profile = points[i + 4];
    const nx = (heights[p + 1] - heights[p - 1]) * profile,
      ny = (heights[p + width] - heights[p - width]) * profile;
    if (contour && p >= width*4 && p < area-width*4 && p%width >= 4 && p%width < width-4)
      points[i + 3] += 42 * contactShade(heights, p, 1, width, 1 / 3.81);
    points[i + 4] = engraved ? Math.min(1, -heights[p] / 3) : 0;
    const k = 2.12 / (0.93 + Math.sqrt(nx * nx + ny * ny));
    points[i + 1] = nx * k;
    points[i + 2] = ny * k;
  }
  // Clear only occupied pixels. The caller shades the view immediately.
  for (let i = 0; i < used; i += 5) {
    const p = points[i];
    offsets[p] = 0;
    heights[p] = 0;
  }
  return points.subarray(0, used);
}
