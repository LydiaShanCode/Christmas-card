// One timeline per side. Strokes share a pen, so short marks take less
// time than long strokes and the pen never draws two paths at once.
export const durations = { Quick: 1600, Natural: 3200, Slow: 5500 };
export const animated = (o) =>
  !!o.animation && !["None", "Auto"].includes(o.animation);

// Older pen strokes carried "Draw on" automatically. Only authored effects
// should delay a layer on opening. Explicit Replay still plays the whole side.
export const autoAnimate = o => ["Fade", "Press", "Write on"].includes(o.animation);

export function timeline(layers, progress, automatic = false) {
  if (automatic) layers = layers.filter(autoAnimate);
  const draws = (o) => !!o.pts;
  const weight = (o) => Math.max(4, o.pts.length);
  const total = layers.reduce((sum, o) => sum + (draws(o) ? weight(o) : 0), 0);
  const art = layers.some((o) => !o.pts && o.text == null);
  const text = layers.some((o) => o.text != null);
  const clamp = (x) => Math.max(0, Math.min(1, x));
  const start = art || text ? 0.45 : 0;
  let cursor = 0;
  return (o) => {
    if (automatic && !autoAnimate(o)) return 1;
    if (draws(o)) {
      const t =
        (clamp((progress - start) / (1 - start)) * total - cursor) / weight(o);
      cursor += weight(o);
      return clamp(t);
    }

    const delay = art && o.text != null ? 0.22 : 0;
    const end = total ? 0.72 : art && text && o.text == null ? 0.67 : 1;
    const t = clamp((progress - delay) / (end - delay));
    return t * t * (3 - 2 * t);
  };
}
