// Trace a scalloped rim around the 1500 × 960 card. Each edge uses local
// coordinates, with positive y pointing into the sheet.
function linerMask() {
  const rim = [], holes = [];
  const point = (x, y) => Math.round(x * 10) / 10 + " " + Math.round(y * 10) / 10;
  for (const [x, y, dx, dy, count] of [
    [100, 22, 1, 0, 25], [1678, 100, 0, 1, 16],
    [1600, 1138, -1, 0, 25], [22, 1060, 0, -1, 16],
  ]) {
    function scallop(cx, cy, u, v, half, rise) {
      const p = (a, b) => point(cx + u*a - v*b, cy + v*a + u*b);
      rim.push("Q" + p(0, -rise) + " " + p(half, 0));
      for (const side of [-1, 1]) {
        const leaf = (a,b) => p(side*a,b);
        holes.push("M" + leaf(3,35) + "Q" + leaf(4,21) + " " + leaf(18,20)
          + "Q" + leaf(16,32) + " " + leaf(3,35) + "Z");
      }
    }
    for (let i = 0; i < count; i++) {
      const t = i*60 + 30;
      scallop(x + dx*t, y + dy*t, dx, dy, 30, 33);
    }
    const ox = x + dx*60*count - dy*78, oy = y + dy*60*count + dx*78;
    for (const a of [Math.PI/8, 3*Math.PI/8]) {
      const u = dx*Math.cos(a) - dy*Math.sin(a), v = dy*Math.cos(a) + dx*Math.sin(a);
      const radius = 78*Math.cos(Math.PI/8);
      scallop(ox + v*radius, oy - u*radius, u, v, 78*Math.sin(Math.PI/8), 43);
    }
  }
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1700 1160"><path fill-rule="evenodd" d="M100 22' + rim.join("") + 'Z' + holes.join("") + '"/></svg>';
  return 'url("data:image/svg+xml,' + encodeURIComponent(svg) + '")';
}
export const liner = linerMask();
