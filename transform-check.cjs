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
    p.on("pageerror", console.error);
    await p.goto(process.env.SITE || "http://localhost:5187/");
    await p.waitForSelector(".card.ready");
    const button = (name) => p.getByRole("button", { name, exact: true });
    await button("Layers").click();
    await button("Stag").click();
    await p.waitForSelector(".selection");
    assert.equal(await p.locator("aside").count(), 0);
    const state = () =>
      p.evaluate(() =>
        JSON.parse(localStorage.imprint).pages[0].find(
          (o) => o.kind === "Stag",
        ),
      );
    const drag = async (name, dx, dy) => {
      const b = await button(name).boundingBox(),
        x = b.x + b.width / 2,
        y = b.y + b.height / 2;
      await p.mouse.move(x, y);
      await p.mouse.down();
      await p.mouse.move(x + dx, y + dy, { steps: 6 });
      await p.mouse.up();
      await p.waitForTimeout(120);
    };
    await p.screenshot({ path: "/tmp/handles.png" });
    const initial = await state();
    const corner = () => button("Resize top left").boundingBox();
    const before = await corner();
    await drag("Resize bottom right", 50, 35);
    assert.ok((await state()).s > initial.s);
    const after = await corner();
    assert.ok(Math.hypot(before.x - after.x, before.y - after.y) < 2);
    assert.equal(await button("Undo").count(), 0);
    assert.equal(await button("Redo").count(), 0);
    const resized = await state();
    await p.keyboard.press("Control+z");
    await p.waitForTimeout(150);
    assert.deepEqual(await state(), initial);
    await p.keyboard.press("Control+y");
    await p.waitForTimeout(150);
    assert.deepEqual(await state(), resized);
    await p.keyboard.press("Control+z");
    await p.waitForTimeout(150);
    assert.deepEqual(await state(), initial);
    if (!(await p.locator(".selection").count())) {
      await button("Layers").click();
      await button("Stag").click();
    }
    await drag("Rotate layer", 75, -15);
    assert.ok(Math.abs((await state()).rot - initial.rot) > 5);
    await drag("Move artwork", 40, 30);
    assert.ok((await state()).x > initial.x + 20);
    await button("Done editing").tap();
    assert.equal(await p.locator(".selection").count(), 0);
    console.log("Transform checks passed");
  } finally {
    await browser.close();
  }
})();
