// Trace a scalloped rim around the 1500 × 960 card. Each edge uses local
// coordinates, with positive y pointing into the sheet.
function linerMask() {
  const rim = [],
    holes = [];
  const vary = () => Math.sin(rim.length * 127.12);
  const point = (x, y) =>
    Math.round(x * 10) / 10 + " " + Math.round(y * 10) / 10;
  for (const [x, y, dx, dy, count] of [
    [100, 22, 1, 0, 25],
    [1678, 100, 0, 1, 16],
    [1600, 1138, -1, 0, 25],
    [22, 1060, 0, -1, 16],
  ]) {
    function scallop(cx, cy, u, v, half, rise) {
      const p = (a, b) => point(cx + u * a - v * b, cy + v * a + u * b);
      rim.push("Q" + p(vary() * 1.3, -rise + vary() * 2) + " " + p(half, 0));
      for (const side of [-1, 1]) {
        const leaf = (a, b) => p(side * a + vary() * 2, b + vary() * side * 2);
        holes.push(
          "M" +
            leaf(3, 35) +
            "Q" +
            leaf(4, 21) +
            " " +
            leaf(18, 20) +
            "Q" +
            leaf(16, 32) +
            " " +
            leaf(3, 35) +
            "Z",
        );
      }
    }
    for (let i = 0; i < count; i++) {
      const t = i * 60 + 30;
      scallop(x + dx * t, y + dy * t, dx, dy, 30, 33);
    }
    const ox = x + dx * 60 * count - dy * 78,
      oy = y + dy * 60 * count + dx * 78;
    for (const a of [Math.PI / 8, (3 * Math.PI) / 8]) {
      const u = dx * Math.cos(a) - dy * Math.sin(a),
        v = dy * Math.cos(a) + dx * Math.sin(a);
      const radius = 78 * Math.cos(Math.PI / 8);
      scallop(
        ox + v * radius,
        oy - u * radius,
        u,
        v,
        78 * Math.sin(Math.PI / 8),
        43,
      );
    }
  }
  const svg =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1700 1160"><path fill-rule="evenodd" d="M100 22' +
    rim.join("") +
    "Z" +
    holes.join("") +
    '"/></svg>';
  return 'url("data:image/svg+xml,' + encodeURIComponent(svg) + '")';
}
export const liner = linerMask();

// Repeatable pulp grain with short, irregular fibres at actual viewing scale.
function paperTile() {
  let seed = 31;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const tile = document.createElement("canvas");
  tile.width = tile.height = 384;
  const c = tile.getContext("2d");
  const pixels = c.createImageData(384, 384);
  for (let i = 0; i < pixels.data.length; i += 4) {
    const tone = Math.min(255, 248 + (random() + random() - 1) * 17);
    pixels.data.set([tone + 1, tone, tone - 2, 255], i);
  }
  c.putImageData(pixels, 0, 0);
  for (let i = 0; i < 5300; i++) {
    const x = random() * 384,
      y = random() * 384;
    const a = random() * Math.PI * 2,
      len = 1 + random() ** 3 * 10;
    c.strokeStyle = random() < 0.5 ? "#fffefa95" : "#917c661a";
    c.lineWidth = 0.35 + random() * 0.7;
    c.beginPath();
    c.moveTo(x, y);
    c.quadraticCurveTo(
      x + random() * 2 - 1,
      y + random() * 2 - 1,
      x + Math.cos(a) * len,
      y + Math.sin(a) * len,
    );
    c.stroke();
  }
  return 'url("' + tile.toDataURL() + '")';
}
export const fibers = paperTile();

// A five-end satin weave. Render the threads at a fixed CSS scale so the
// cloth stays fine even when the underlying photograph fills a large screen.
function satinTile() {
  const tile = document.createElement("canvas");
  const n = 480;
  tile.width = tile.height = n;
  const ctx = tile.getContext("2d");
  const image = ctx.createImageData(n, n);
  let seed = 902;
  const noise = () => (seed = (seed * 16807) % 2147483647) / 2147483647 - 0.5;
  const warp = Array.from({ length: n / 4 }, noise);
  const weft = Array.from({ length: n / 4 }, noise);
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const col = x >> 2,
        row = y >> 2;
      const over = (col + 2 * row) % 5 === 0;
      const thread = over ? y : x;
      const sheen = [0, 5, 2, -5][thread % 4];
      const tone = 128 + sheen + 11 * noise() + 6 * (warp[col] + weft[row]);
      const i = 4 * (y * n + x);
      image.data[i] = image.data[i + 1] = image.data[i + 2] = tone;
      image.data[i + 3] = 255;
    }
  }
  ctx.putImageData(image, 0, 0);
  return 'url("' + tile.toDataURL() + '")';
}
export const satin = satinTile();
