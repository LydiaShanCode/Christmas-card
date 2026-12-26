// iOS zooms the page when a focused field's computed font size is below 16px.
// Chromium doesn't zoom, so check the sizes that trigger it.
const { chromium, devices } = require("playwright");
const assert = require("node:assert/strict");

(async () => {
  const browser = await chromium.launch();
  try {
    const context = await browser.newContext({ ...devices["iPhone 13"] });
    const page = await context.newPage();
    page.setDefaultTimeout(6000);
    await page.goto(process.env.SITE || "http://localhost:5187");
    await page.waitForSelector(".card.ready");
    await page.getByRole("button", { name: "Text", exact: true }).click();
    await page.waitForTimeout(400);
    const card = await page.locator(".card").boundingBox();
    await page.touchscreen.tap(card.x + card.width / 2, card.y + card.height * 0.18);
    const editor = page.getByRole("textbox", { name: "Card text" });
    await editor.waitFor();
    await page.keyboard.type("Hello");
    const fontSize = (field) => field.evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
    const small = [];
    const check = async (name, field) => {
      const size = await fontSize(field);
      console.log(`${size >= 16 ? "ok   " : "SMALL"} ${name}: ${size}px`);
      if (size < 16) small.push(name);
    };
    const size = page.getByRole("spinbutton", { name: "Size", exact: true });
    for (const value of ["16", "60", "300"]) {
      await size.fill(value);
      await check(`Card text at size ${value}`, editor);
      // The enlarged font must still line up with the artwork underneath.
      const drawn = await editor.evaluate((el) => {
        const plane = el.closest(".letter-plane");
        const line = el.getBoundingClientRect().height;
        return line / (plane.getBoundingClientRect().width / 1200);
      });
      const leading = await page.evaluate(() => {
        const el = document.querySelector(".letter-field");
        return parseFloat(el.style.lineHeight);
      });
      assert.ok(Math.abs(drawn - value * leading) < 3, `Text drawn at the wrong size: ${drawn}`);
    }
    await size.fill("60");
    await check("Size", size);
    await check("Character spacing", page.getByRole("spinbutton", { name: "Character spacing" }));
    await page.locator(".font-picker button").first().click();
    await check("Font search", page.locator(".font-search input"));
    if (process.env.SHOT) await page.screenshot({ path: process.env.SHOT });
    assert.deepEqual(small, [], "These fields make iOS zoom in");
    console.log("Focus zoom checks passed");
  } finally {
    await browser.close();
  }
})();
