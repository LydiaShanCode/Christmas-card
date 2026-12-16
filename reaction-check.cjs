const { chromium } = require("playwright");
const assert = require("node:assert/strict");
(async () => {
  const browser = await chromium.launch();
  try {
    const p = await browser.newPage({
      viewport: { width: 1360, height: 850 },
      hasTouch: true,
    });
    p.setDefaultTimeout(5000);
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    await p.goto(process.env.SITE || "http://localhost:5187");
    const card = p.locator(".card.ready > canvas").first();
    await card.waitFor();
    const sample = () =>
      card.evaluate((c) => {
        const ctx = c.getContext("2d");
        return [
          [800, 110, 320, 190],
          [1010, 584, 158, 71], // front hoof contact zone
          [0, 670, 1500, 290],
          [0, 0, 200, 960],
        ].map((r) => {
          const pix = ctx.getImageData(...r).data;
          let h = 0;
          for (let i = 0; i < pix.length; i += 4)
            h = Math.imul(h ^ pix[i], 16777619);
          return h;
        });
      });
    const pos = async () => {
      const b = await card.boundingBox();
      return [b.x + b.width * 0.55, b.y + b.height * 0.44];
    };
    const check = async (touch) => {
      await p.waitForTimeout(400);
      const before = await sample();
      const pt = await pos();
      if (touch) await p.touchscreen.tap(...pt);
      else await p.mouse.move(...pt);
      await p.waitForTimeout(690);
      const during = await sample();
      assert.notEqual(before[0], during[0]);
      assert.notEqual(before[1], during[1], "Forelegs must reach the ground");
      assert.deepEqual(before.slice(2), during.slice(2));
      await p.screenshot({
        path: touch ? "/tmp/touch-stag.jpg" : "/tmp/hover-stag.jpg",
      });
      await p.mouse.move(10, 10);
      await p.waitForTimeout(2050);
      const settled = await sample();
      assert.notDeepEqual(before, settled);
      assert.deepEqual(before.slice(2), settled.slice(2));
      if (!touch) await card.screenshot({ path: "/tmp/landed.png" });
      await p.waitForTimeout(780);
      assert.notDeepEqual(
        settled,
        await sample(),
        "Idle movement should continue",
      );
      await p.touchscreen.tap(...pt);
      await p.waitForTimeout(900);
      assert.notDeepEqual(settled, await sample());
    };
    // Old cards may still contain the retired per-layer preference.
    await p.evaluate(() => {
      const doc = JSON.parse(localStorage.imprint);
      doc.pages[0][0].interactive = false;
      localStorage.imprint = JSON.stringify(doc);
    });
    await p.reload();
    await card.waitFor();
    await check(false);
    await p.getByTitle("Material").click();
    await p.getByRole("menuitemradio", { name: "Metal" }).click();
    await p.getByRole("button", { name: "Preview", exact: true }).click();
    await p.setViewportSize({ width: 390, height: 844 });
    await check(true);
    await p.emulateMedia({ reducedMotion: "reduce" });
    await p.waitForTimeout(350);
    const before = await sample();
    await p.touchscreen.tap(...(await pos()));
    await p.waitForTimeout(400);
    assert.deepEqual(before, await sample());
    assert.deepEqual(errors, []);
    console.log(
      "Hover, touch, material isolation, persistent pose and reduced motion passed",
    );
  } finally {
    await browser.close();
  }
})();
