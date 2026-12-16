const { chromium } = require("playwright");
const assert = require("node:assert/strict");
(async () => {
  const browser = await chromium.launch();
  try {
    const p = await browser.newPage({
      viewport: { width: 1360, height: 850 },
      hasTouch: true,
    });
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    await p.goto(process.env.SITE || "http://localhost:5187");
    const card = p.locator(".card.ready > canvas").first();
    await card.waitFor();
    const kinds = ["Tree", "Bow", "Heart", "Ornament", "Sparkle"];
    await p.evaluate((kinds) => {
      const doc = JSON.parse(localStorage.imprint);
      doc.m = 4;
      doc.pages[0] = kinds.map((kind, i) => ({
        ...doc.pages[0][0],
        kind,
        x: 150 + i * 300,
        y: 480,
        s: 1,
      }));
      localStorage.imprint = JSON.stringify(doc);
    }, kinds);
    await p.reload();
    await card.waitFor();
    const box = await card.boundingBox();
    const read = () =>
      card.evaluate((c) =>
        Array.from({ length: 5 }, (_, i) => {
          const data = c
            .getContext("2d")
            .getImageData(i * 300, 340, 300, 280).data;
          let h = 0;
          for (let k = 0; k < data.length; k += 4) h = (h * 31 + data[k]) | 0;
          return h;
        }),
      );
    const start = await read();
    for (let i = 0; i < 5; i++) {
      await p.touchscreen.tap(
        box.x + (box.width * (150 + 300 * i)) / 1500,
        box.y + box.height * 0.5,
      );
      await p.waitForTimeout(165);
      const now = await read();
      assert.notEqual(now[i], start[i], kinds[i]);
      if (i > 0) assert.notEqual(now[0], start[0], "Tree reset");
    }
    await p.waitForTimeout(2100);
    const settled = await read();
    assert.notEqual(settled[0], start[0]);
    assert.notEqual(settled[1], start[1]);
    assert.deepEqual(errors, []);
    console.log(
      "Tree, bow, heart, ornament and sparkle reactions passed together",
    );
  } finally {
    await browser.close();
  }
})();
