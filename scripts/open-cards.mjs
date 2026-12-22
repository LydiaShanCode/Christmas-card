import { cardHash } from "../sharedCard.js";
import { preview } from "vite";
import { chromium } from "playwright";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";

const cards = JSON.parse(readFileSync("compatibility/cards.json", "utf8"));
const server = await preview({ preview: { host: "127.0.0.1", port: 0 } });
let browser;
try {
  browser = await chromium.launch();
  for (const [name, { hash }] of Object.entries({
    ...cards,
    carved: { hash: cardHash({ ...cards["5-0"].expected, carved: true }) },
    broken: { hash: "#card=broken" },
  })) {
    const page = await browser.newPage({ reducedMotion: "reduce" });
    page.setDefaultTimeout(12000);
    const errors = [];
    page.on("pageerror", (e) => {
      console.error(e.message);
      errors.push(e.message);
    });
    await page.addInitScript(() => (localStorage.imprint = "untouched"));
    await page.goto(server.resolvedUrls.local[0] + hash);
    if (name === "broken") await page.getByRole("alert").waitFor();
    else {
      await page
        .getByRole("button", { name: "Open card", exact: true })
        .click();
      await page.waitForSelector(".card.ready");
      await page.waitForSelector(".flight canvas");
      if (name === "carved") await page.waitForSelector(".card.ready.pearl");
    }
    assert.doesNotMatch(
      await page.locator("body").innerText(),
      /\bversion\b|\bv\d+\b|_v/i,
    );
    assert.equal(await page.evaluate(() => localStorage.imprint), "untouched");
    assert.deepEqual(errors, []);
    console.log("Opened", name);
    await page.close();
  }
} finally {
  await browser?.close();
  await server.close();
}
