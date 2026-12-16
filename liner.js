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
