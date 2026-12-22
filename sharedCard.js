import { strToU8, strFromU8, zlibSync, unzlibSync } from "fflate";

const currentVersion = 1;

export function compressCard(card, limit = Infinity) {
  const data = strToU8(JSON.stringify({ ...card, _v: currentVersion }));
  if (data.length > limit) throw new RangeError("Card too large");
  return zlibSync(data);
}

export function cardHash(card) {
  const bytes = compressCard(card);
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return "#card=" + btoa(binary);
}

export function readCard(hash) {
  if (!hash.startsWith("#card=")) throw Error("Invalid card link");
  const bytes = Uint8Array.from(atob(hash.slice(6)), (c) => c.charCodeAt(0));
  return parseCard(strFromU8(unzlibSync(bytes)));
}

export function parseCard(json) {
  const { _v = 0, ...card } = JSON.parse(json);
  if (
    !Array.isArray(card.palette) ||
    !Array.isArray(card.pages) ||
    !card.pages.every(
      (page) =>
        Array.isArray(page) &&
        page.every(
          (layer) =>
            layer && typeof layer === "object" && !Array.isArray(layer),
        ),
    )
  ) {
    throw Error("Incomplete card");
  }
  switch (_v) {
    case 0:
      if (![2, 3].includes(card.pages.length)) throw Error("Missing card face");
      return migrateLegacy(card);
    case 1:
      if (card.pages.length !== 2 || card.orientation !== "portrait")
        throw Error("Invalid layout");
      return card;
    default:
      throw Error("Unsupported card format");
  }
}

// Input is freshly parsed. Keep historical dimensions independent of the editor.
export function migrateLegacy(start) {
  const W = 1200,
    H = 1500;
  // Preserve placement when opening cards made with the earlier flying game.
  for (const layers of start?.pages || []) {
    for (const layer of layers) {
      if (["Garland", "Stocking"].includes(layer.kind))
        layer.kind = "Cookie Invasion";
      if (layer.kind === "Winter flight") layer.kind = "Reindeer run";
    }
  }
  // Older links and drafts stored [front, inside, back]. Keep both sets
  // of artwork visible, arranging two occupied faces side by side.
  if (start?.pages?.length === 3) {
    const [front, inside, back] = start.pages;
    const half = (layers, offset) =>
      layers.map((o) => ({
        ...o,
        x: offset + o.x / 2,
        y: 960 / 4 + o.y / 2,
        s: o.s / 2,
      }));
    const reverse =
      inside.length && back.length
        ? [...half(inside, 0), ...half(back, 1500 / 2)]
        : inside.length
          ? inside
          : back;
    const { pop, ...card } = start;
    start = {
      ...card,
      format: ["Folded", "Pop-up"].includes(card.format) ? "Flat" : card.format,
      pages: [front, reverse],
    };
  }
  // Fit old landscape compositions once, keeping each layer upright.
  if (start.orientation !== "portrait") {
    const fit = W / 1500;
    start = {
      ...start,
      orientation: "portrait",
      pages: start.pages.map((page) =>
        page.map((o) => ({
          ...o,
          x: o.x * fit,
          y: H / 2 + (o.y - 480) * fit,
          s: o.kind === "Border" ? o.s : o.s * fit,
        })),
      ),
    };
  }
  return start;
}
