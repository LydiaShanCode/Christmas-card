import { strToU8, strFromU8, zlibSync, unzlibSync } from "fflate";

const currentVersion = 2;
const photoPrefix = /^data:image\/(jpeg|webp);base64,/;

const toBinary = (bytes) => {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return binary;
};
const fromBinary = (binary) => Uint8Array.from(binary, (c) => c.charCodeAt(0));

// Format 2 carries photos as raw JPEG or WebP bytes after the JSON, separated by a
// zero byte, instead of base64 text inside it. This keeps links with photos
// short enough for messaging apps. The public #card= format is unchanged.
export function cardHash(card) {
  const photos = [],
    index = new Map();
  const pages = card.pages?.map((page) =>
    page.map((layer) => {
      const prefix =
        typeof layer.photo === "string" && layer.photo.match(photoPrefix);
      if (!prefix) return layer;
      // Faces that share a picture carry it once.
      if (!index.has(layer.photo)) {
        index.set(layer.photo, photos.length);
        photos.push(fromBinary(atob(layer.photo.slice(prefix[0].length))));
      }
      return { ...layer, photo: index.get(layer.photo) };
    }),
  );
  const json = strToU8(
    JSON.stringify({
      ...card,
      pages,
      _photos: photos.length ? photos.map((b) => b.length) : undefined,
      _v: currentVersion,
    }),
  );
  const payload = new Uint8Array(
    json.length +
      (photos.length ? 1 : 0) +
      photos.reduce((n, b) => n + b.length, 0),
  );
  payload.set(json);
  let at = json.length + 1;
  for (const bytes of photos) {
    payload.set(bytes, at);
    at += bytes.length;
  }
  return "#card=" + btoa(toBinary(zlibSync(payload, { level: 9 })));
}

export function readCard(hash) {
  if (!hash.startsWith("#card=")) throw Error("Invalid card link");
  const bytes = unzlibSync(fromBinary(atob(hash.slice(6))));
  // UTF-8 JSON never contains a zero byte, so it marks where photos begin.
  const end = bytes.indexOf(0);
  const {
    _v = 0,
    _photos,
    ...card
  } = JSON.parse(strFromU8(end < 0 ? bytes : bytes.subarray(0, end)));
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
    case 2:
      if (card.pages.length !== 2 || card.orientation !== "portrait")
        throw Error("Invalid layout");
      return readPhotos(
        card,
        _photos,
        end < 0 ? null : bytes.subarray(end + 1),
      );
    default:
      throw Error("Unsupported card format");
  }
}

function readPhotos(card, sizes = [], data) {
  if (!Array.isArray(sizes)) throw Error("Incomplete card");
  const photos = [];
  let at = 0;
  for (const size of sizes) {
    if (
      !Number.isInteger(size) ||
      size <= 0 ||
      !data ||
      at + size > data.length
    )
      throw Error("Incomplete card");
    const bytes = data.subarray(at, at + size);
    // The file signature names the format: WebP files begin with "RIFF".
    const type =
      bytes[0] === 0xff && bytes[1] === 0xd8
        ? "jpeg"
        : toBinary(bytes.subarray(0, 4)) === "RIFF" &&
            toBinary(bytes.subarray(8, 12)) === "WEBP"
          ? "webp"
          : null;
    if (!type) throw Error("Incomplete card");
    photos.push("data:image/" + type + ";base64," + btoa(toBinary(bytes)));
    at += size;
  }
  for (const page of card.pages)
    for (const layer of page)
      if (typeof layer.photo === "number") {
        if (!photos[layer.photo]) throw Error("Incomplete card");
        layer.photo = photos[layer.photo];
      }
  return card;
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
