const selectArtwork = require("./select-artwork.cjs");
const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const { join } = require("node:path");
const { tmpdir } = require("node:os");
(async () => {
  const browser = await chromium.launch();
  try {
    const p = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.setDefaultTimeout(7000);
    await p.goto("http://localhost:5187/");
    await p.waitForSelector(".ready");
    const click = (name) =>
      p.getByRole("button", { name, exact: true }).click();
    const state = () => p.evaluate(() => JSON.parse(localStorage.imprint));
    const card = p.locator(".card");
    const capture = async (name) => {
      await card.screenshot({
        animations: "disabled",
        path: join(tmpdir(), "imprint-" + name + ".png"),
      });
    };
    const signature = async () => {
      await p.evaluate(
        () =>
          new Promise((done) =>
            requestAnimationFrame(() => requestAnimationFrame(() => done())),
          ),
      );
      return card.locator("canvas").first().evaluate((c) => {
        const pixels = c
          .getContext("2d")
          .getImageData(0, 0, c.width, c.height).data;
        let hash = 0;
        for (let i = 0; i < pixels.length; i += 68)
          hash = Math.imul(hash ^ pixels[i], 16777619);
        return hash;
      });
    };
    const original = (await state()).pages;
    await p.getByTitle("Material").click();
    await p.getByRole("menuitemradio", { name: "Metal" }).click();
    const base = await signature();
    await capture("silver");
    await p.mouse.move(1070, 520, { steps: 5 });
    assert.equal(await signature(), base, "Editor hover changed metal light");
    await p.mouse.move(110, 90);
    assert.equal(
      await signature(),
      base,
      "Leaving the card changed metal light",
    );
    await p.getByTitle("Material").click();
    await p.getByRole("menuitemradio", { name: "Cardstock" }).click();
    assert.deepEqual((await state()).pages, original);
    await p.getByTitle("Material").click();
    await p.getByRole("menuitemradio", { name: "Metal" }).click();
    await selectArtwork(p, "Merry Christmas");
    const finish = p.getByRole("button", { name: /^Finish: / });
    assert.equal(await finish.count(), 0);
    await click("Text effects and actions");
    await p.getByLabel("Depth", { exact: true }).fill("6");
    const high = await signature();
    assert.notEqual(high, base);
    await p.keyboard.press("Escape");
    await p
      .locator(".card.ready > canvas:first-child")
      .click({ position: { x: 65, y: 62 } });
    await p.waitForSelector('.card > canvas[aria-label^="Back"]');
    await p
      .locator(".card")
      .evaluate((el) => Promise.all(el.getAnimations().map((a) => a.finished)));
    await click("Draw");
    assert.equal(await finish.count(), 0);
    const bounds = await card.boundingBox();
    await p.mouse.move(bounds.x + bounds.width * .18, bounds.y + bounds.height * .6);
    await p.mouse.down();
    await p.mouse.move(bounds.x + bounds.width * .45, bounds.y + bounds.height * .3, { steps: 8 });
    await p.mouse.move(bounds.x + bounds.width * .78, bounds.y + bounds.height * .6, { steps: 8 });
    await p.mouse.up();
    const stroke = (await state()).pages[1][0];
    assert.equal(stroke.finish, "Emboss");
    assert.ok(stroke.pts.length > 8);
    await p.reload();
    await p.waitForSelector(".ready");
    await p
      .locator(".card.ready > canvas:first-child")
      .click({ position: { x: 65, y: 62 } });
    await p.waitForSelector('.card > canvas[aria-label^="Back"]');
    await p
      .locator(".card")
      .evaluate((el) => Promise.all(el.getAnimations().map((a) => a.finished)));
    assert.deepEqual((await state()).pages[1][0], stroke);
    await p
      .locator(".card.ready > canvas:first-child")
      .click({ position: { x: 65, y: 62 } });
    await p.waitForSelector('.card > canvas[aria-label^="Front"]');
    // Isolate the lighting test from the independently animated engraving.
    await selectArtwork(p, "Stag");
    assert.equal(
      await p.getByRole("switch", { name: "React to touch" }).count(),
      0,
    );
    await p.emulateMedia({ reducedMotion: "reduce" });
    await p.keyboard.press("Escape");
    await p.setViewportSize({ width: 390, height: 844 });
    await capture("mobile");
    // Send seals the envelope. Tilt is available on the opened recipient card.
    const { cardHash } = await import("./sharedCard.js");
    const link = p.url().split("#")[0] + cardHash(await state());
    await p.goto("about:blank");
    await p.goto(link);
    await click("Open card");
    await p.waitForSelector(".envelope", {state:"detached"});
    const initial = await signature();
    const geometry = () => card.evaluate((c) => c.style.transform);
    const fixed = await geometry();
    const box = await card.boundingBox();
    const x = box.x + box.width / 2,
      y = box.y + box.height / 2;
    await p.mouse.move(x, y, { steps: 5 });
    assert.equal(await signature(), initial);
    assert.equal(await geometry(), fixed);
    await p.mouse.down();
    await p.mouse.move(x + 58, y + 16, { steps: 5 });
    await p.mouse.up();
    assert.notEqual(await geometry(), fixed);
    const angled = await signature();
    assert.notEqual(angled, initial);
    await p.mouse.move(x - 80, y - 10, { steps: 4 });
    assert.equal(await signature(), angled);
    await p.reload();
    await click("Open card");
    await p.waitForSelector(".envelope", {state:"detached"});
    assert.equal(await signature(), initial);
    assert.deepEqual(errors, []);
    console.log("Metal checks passed");
  } finally {
    await browser.close();
  }
})();
