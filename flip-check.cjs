const { chromium } = require("playwright"),
  assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch();
  try {
    const p = await b.newPage({
      hasTouch: true,
      viewport: { width: 1360, height: 850 },
    });
    p.setDefaultTimeout(5000);
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    await p.goto(process.env.SITE || "http://localhost:5187");
    const card = p.locator(".card.ready > canvas").first();
    await card.waitFor();
    const face = async (name) => {
      await p.waitForSelector(
        '.card.ready > canvas[aria-label^="' + name + '"]',
      );
      await p.waitForTimeout(300);
    };
    const blank = { position: { x: 62, y: 60 } };
    assert.equal(await p.locator(".tabs").count(), 0);
    await card.click(blank);
    await face("Back");
    await card.tap(blank);
    await face("Front");
    await p.getByRole("button", { name: "Preview", exact: true }).click();
    await card.tap(blank);
    await face("Back");
    await card.press("Enter");
    await face("Front");
    await p.evaluate(() => {
      const doc = JSON.parse(localStorage.imprint);
      doc.pages = [
        doc.pages[0],
        [{ ...doc.pages[0][1], text: "Hello" }],
        [{ ...doc.pages[0][1], text: "World" }],
      ];
      doc.format = "Folded";
      localStorage.imprint = JSON.stringify(doc);
    });
    await p.setViewportSize({ width: 390, height: 844 });
    await p.emulateMedia({ reducedMotion: "reduce" });
    await p.reload();
    await face("Front");
    await card.tap(blank);
    await face("Back");
    const doc = await p.evaluate(() => JSON.parse(localStorage.imprint));
    assert.equal(doc.pages.length, 2);
    assert.deepEqual(
      doc.pages[1].map((o) => o.text),
      ["Hello", "World"],
    );
    assert.deepEqual(errors, []);
    console.log(
      "Click, tap, preview, keyboard, reduced motion and legacy migration passed",
    );
  } finally {
    await b.close();
  }
})();
