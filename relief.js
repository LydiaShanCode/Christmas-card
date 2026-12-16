// A layer supplies sparse [pixel, height, occlusion] samples. A sheet has
// only one exposed height at each pixel, even where several dies meet.
let heights, offsets, points;

export function mergeRelief(dies, width, height) {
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
      } else if (z > heights[p]) {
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
    points[i + 4] = 0;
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
