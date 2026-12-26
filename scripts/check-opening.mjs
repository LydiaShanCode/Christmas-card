// Walk through each guided opening on a phone, using synthetic cards.
import { chromium, devices } from "playwright";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { cardHash } from "../sharedCard.js";
import { isGame } from "../games.js";

const site = process.env.SITE || "http://localhost:5187/";
const base = JSON.parse(readFileSync("compatibility/cards.json", "utf8"))["5-1"].expected;
const pages = base.pages;
const game = pages.flat().find(isGame);
assert.ok(game, "The fixture needs a game");
const art = pages.map((page) => page.filter((o) => !isGame(o)));
const words = { ...game, kind: "Text", text: "Hello", font: "Correspondence", size: 60, line: 1.2, align: "center", curve: 0 };
const gift = "https://example.org/gift";
const flip = "Flip to see the back";
const click = "Click on your gift to open it";
const front = art[0].length ? art[0] : [words];
const cases = {
  "game, must win": [{ pages: [front, [game]], gift, giftWin: true }, "Play the game to unlock your gift"],
  "game on front, must win": [{ pages: [[game], [words]], gift, giftWin: true }, "Flip back to play for your gift"],
  "game, gift open": [{ pages: [front, [game]], gift }, click],
  "gift only": [{ pages: [front, [words]], gift }, click],
  "game only": [{ pages: [front, [game]] }, null],
  "plain card": [{ pages: [front, [words]] }, null],
  "blank back": [{ pages: [front, []] }, null, true],
};
const browser = await chromium.launch();
async function run([name, [change, next, skipFlip]]) {
  const context = await browser.newContext({ ...devices["iPhone 13"], reducedMotion: "reduce" });
  const page = await context.newPage();
  page.setDefaultTimeout(8000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const { gift: _, giftWin: __, ...card } = base;
  await page.goto(site + cardHash({ ...card, ...change }));
  await page.getByText("Click to open", { exact: true }).waitFor();
  assert.equal(await page.getByText("very special card").count(), 0);
  assert.equal((await page.locator(".envelope").innerText()).trim(), "Click to open");
  await page.getByRole("button", { name: "Open card" }).click();
  await page.waitForSelector(".card.ready");
  const hint = page.locator(".opening-hint");
  const menu = page.locator(".keepsake");
  const says = async (text) => {
    await page.waitForFunction((t) => document.querySelector(".opening-hint")?.textContent === t, text);
    assert.equal(await menu.isVisible(), false, name + ": menu must wait");
  };
  const place = () => page.locator(".holder").boundingBox();
  const before = await place();
  if (!skipFlip) {
    await says(flip);
    if (process.env.SHOT && next?.startsWith("Play")) {
      await page.waitForTimeout(1100);
      await page.screenshot({ path: process.env.SHOT + "-flip.png" });
    }
    await hint.getByRole("button").tap();
  }
  if (next) {
    await says(next);
    if (process.env.SHOT && next.startsWith("Play")) {
      await page.waitForTimeout(1100);
      await page.screenshot({ path: process.env.SHOT + "-play.png" });
    }
  }
  if (next === click) {
    // Only the corner of the gift shows from behind the card.
    const box = await page.getByRole("button", { name: "Reveal gift card" }).boundingBox();
    await page.touchscreen.tap(box.x + box.width * 0.9, box.y + box.height * 0.6);
    await page.locator(".gift-reward").waitFor();
    assert.equal(await menu.isVisible(), false, name + ": menu waits behind the gift");
    await page.getByRole("button", { name: "Close gift" }).tap();
  }
  if (!next || next === click) {
    await menu.waitFor();
    assert.equal(await hint.textContent(), "");
    if (process.env.SHOT && name === "gift only") {
      await page.waitForTimeout(1300);
      await page.screenshot({ path: process.env.SHOT + "-end.png" });
    }
  }
  assert.deepEqual(await place(), before, name + ": the card must not shift");
  assert.deepEqual(errors, []);
  console.log("Passed:", name);
  await context.close();
}
try {
  const all = Object.entries(cases);
  const failed = [];
  // Two at a time keeps software rendering responsive.
  await Promise.all([0, 1].map(async (lane) => {
    for (let i = lane; i < all.length; i += 2)
      await run(all[i]).catch((e) => failed.push(all[i][0] + ": " + e.message));
  }));
  assert.deepEqual(failed, []);
} finally {
  await browser.close();
}
