// Make a link preview photo for every pair of initials. Runs after the build.
import { chromium } from "playwright";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";

const site = "http://seals.test/";
const types = { css: "text/css", png: "image/png", jpg: "image/jpeg", ttf: "font/ttf", js: "text/javascript", svg: "image/svg+xml" };
const alphabet = [..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"];
const names = alphabet.flatMap((a) => [a, ...alphabet.map((b) => a + b)]);
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 3240, height: 3120 } });
  await page.route(site + "**", (route) => {
    const path = new URL(route.request().url()).pathname.slice(1);
    if (!path)
      return route.fulfill({
        contentType: "text/html",
        body: `<!doctype html><link rel="stylesheet" href="/stationery.css"><style>
          @font-face { font-family: "Exposure VAR"; src: url("/fonts/ExposureTrialVAR.ttf"); }
          body { margin: 0; background: transparent; display: grid; grid-template-columns: repeat(27, 120px); }
          span { display: block; } .cell { width: 120px; height: 120px; }
        </style>`,
      });
    return route.fulfill({ contentType: types[path.split(".").pop()], body: readFileSync(path) });
  });
  await page.goto(site);
  await page.evaluate(async (names) => {
    const { drawMonogram } = await import("/monogram.js");
    await document.fonts.load('100px "Exposure VAR"');
    for (const name of names) {
      const canvas = Object.assign(document.createElement("canvas"), { width: 256, height: 256 });
      const c = canvas.getContext("2d");
      c.translate(128, 128);
      drawMonogram(c, name, 240);
      const cell = document.createElement("span");
      cell.className = "cell";
      cell.innerHTML = `<span class="wax-face" style="--wax:transparent"><span class="wax-die" style="--seal-color:#921518"><span style="--impression:url(${canvas.toDataURL()})"></span></span></span>`;
      document.body.append(cell);
    }
    const wax = new Image();
    wax.src = "/wax-stag.png";
    await wax.decode();
  }, names);
  await page.waitForLoadState("networkidle");
  const sheet = await page.screenshot({ omitBackground: true });
  const photos = await page.evaluate(async ({ sheet, count }) => {
    const load = async (src) => {
      const image = new Image();
      image.src = src;
      await image.decode();
      return image;
    };
    const [seals, envelope] = await Promise.all([load(sheet), load("/public/sealed-envelope.jpg")]);
    const canvas = Object.assign(document.createElement("canvas"), { width: 800, height: 420 });
    const c = canvas.getContext("2d");
    c.imageSmoothingQuality = "high";
    return Array.from({ length: count }, (_, i) => {
      c.drawImage(envelope, 0, 0, 800, 420);
      // Cover the stag seal in the photo exactly.
      c.drawImage(seals, (i % 27) * 120, Math.floor(i / 27) * 120, 120, 120, 358.4, 189.5, 82.4, 82.4);
      return canvas.toDataURL("image/jpeg", 0.8).split(",")[1];
    });
  }, { sheet: "data:image/png;base64," + sheet.toString("base64"), count: names.length });
  mkdirSync("dist/seals", { recursive: true });
  let bytes = 0;
  photos.forEach((photo, i) => {
    const file = Buffer.from(photo, "base64");
    bytes += file.length;
    writeFileSync(`dist/seals/${names[i]}.jpg`, file);
  });
  console.log(`Made ${photos.length} seal previews, ${(bytes / 1e6).toFixed(1)} MB`);
} finally {
  await browser.close();
}
