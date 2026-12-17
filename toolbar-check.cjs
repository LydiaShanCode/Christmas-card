const { chromium } = require("playwright");
const assert = require("node:assert/strict");
(async () => {
  const browser = await chromium.launch();
  try {
    const p = await browser.newPage({ deviceScaleFactor: 2 });
    p.setDefaultTimeout(4000);
    await p.goto(process.env.SITE || "http://localhost:5187/");
    await p.waitForSelector(".card.ready");
    assert.equal(await p.getByTitle("Layers").count(), 0);
    assert.equal(await p.getByTitle("Card").count(), 0);
    assert.equal(await p.locator("header input").count(), 0);
    assert.equal(await p.locator("header .watermark").innerText(), "Imprint");
    const photos = p.locator(".editor-tools .tool-photo img");
    assert.equal(await photos.count(), 6);
    await photos.evaluateAll((images) =>
      Promise.all(images.map((img) => img.decode())),
    );
    for (const width of [1280, 390, 320]) {
      await p.setViewportSize({ width, height: 800 });
      await p.getByRole("button", { name: "Text", exact: true }).click();
      await p.mouse.move(0, 0);
      await p.waitForTimeout(400);
      const bar = await p.locator(".editor-tools").boundingBox();
      const active = await p
        .locator(".editor-tools .active .tool-object")
        .boundingBox();
      await p.screenshot({
        path: "/tmp/bar" + width + ".png",
        clip: {
          x: Math.max(0, bar.x - 8),
          y: bar.y - 45,
          width: Math.min(width, bar.width + 16),
          height: 800 - bar.y + 45,
        },
      });
      assert.ok(bar.x >= 0 && bar.x + bar.width <= width);
      assert.ok(active.y < bar.y);
      await p.getByTitle("Material").click();
      const name = width === 390 ? "Pearl" : "Metal";
      const option = p.getByRole("menuitemradio", { name });
      await option.hover();
      const selected = p.locator('.material-picker [role="menuitemradio"][aria-checked="true"]');
      assert.equal(await selected.count(), 1);
      assert.equal(await option.evaluate(el => getComputedStyle(el).backgroundColor), "rgba(0, 0, 0, 0)");
      assert.equal(await selected.locator(".b-menu__icon").evaluate(el => getComputedStyle(el).outlineStyle), "solid");
      await option.press("ArrowRight");
      assert.equal(await p.locator(".material-picker [role=menuitemradio]:focus-visible").count(), 1);
      await option.click();
      assert.equal(
        await p
          .locator(".stock-fan span:last-child")
          .getAttribute("data-stock"),
        name,
      );
    }
    console.log("Toolbar checks passed");
  } finally {
    await browser.close();
  }
})();
