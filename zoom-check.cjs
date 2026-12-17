const { chromium } = require("playwright");
const assert = require("node:assert/strict");

(async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ hasTouch: true });
    page.setDefaultTimeout(4000);
    await page.goto(process.env.SITE || "http://localhost:5187");
    await page.waitForSelector(".card.ready");
    assert.equal(await page.locator("footer, .zoom").count(), 0);
    const card = page.locator(".card.ready");
    const scale = () => card.evaluate(el => Number(el.style.scale));
    const background = () => page.locator(".serving-paper, .stationery.pocket").evaluateAll(
      nodes => nodes.map(n => n.getBoundingClientRect().toJSON()));
    const fixed = await background();
    assert.equal(fixed.length, 2);
    const before = await card.boundingBox();
    await page.mouse.move(before.x + 24, before.y + 24);
    await page.mouse.down();
    await page.mouse.move(before.x + 114, before.y + 64, { steps: 6 });
    await page.mouse.up();
    const moved = await card.boundingBox();
    assert.equal(moved.x - before.x, 90);
    assert.equal(moved.y - before.y, 40);
    assert.deepEqual(await background(), fixed);
    await page.keyboard.press("0");
    const check = async (test) => {
      await page.waitForTimeout(250);
      assert.ok(test(await scale()));
      assert.deepEqual(await background(), fixed);
    };
    await page.keyboard.press("=");
    await check(x => x > 1);
    await page.keyboard.press("-");
    await check(x => x === 1);
    await page.mouse.move(640, 360);
    await page.mouse.wheel(0, 110);
    await check(x => x < 1);
    await page.keyboard.down("Control");
    await page.mouse.wheel(0, -100);
    await page.keyboard.up("Control");
    await check(x => x > 1);
    await page.keyboard.press("0");
    await check(x => x === 1);
    const cdp = await page.context().newCDPSession(page);
    const pinch = (type, gap) => cdp.send("Input.dispatchTouchEvent", {
      type, touchPoints: gap ? [640-gap,640+gap].map(x => ({x,y:360})) : [],
    });
    await pinch("touchStart", 60);
    await pinch("touchMove", 100);
    await check(x => x > 1);
    await pinch("touchMove", 45);
    await check(x => x < 1);
    await pinch("touchEnd");
    console.log("Zoom checks passed");
  } finally {
    await browser.close();
  }
})();
