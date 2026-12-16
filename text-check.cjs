const { chromium } = require("playwright");
const assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch();
  try {
    const p = await b.newPage({ viewport: { width: 1360, height: 850 } });
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.setDefaultTimeout(4000);
    const btn = (name) => p.getByRole("button", { name, exact: true });
    const state = () =>
      p.evaluate(() => JSON.parse(localStorage.imprint).pages[0].at(-1));
    await p.goto(process.env.SITE || "http://localhost:5187");
    await p.waitForSelector(".card.ready");
    await btn("Layers").click();
    await btn("Merry Christmas").click();
    const editor = p.getByRole("textbox", { name: "Card text" });
    await editor.waitFor();
    await p.keyboard.type("Happy days");
    assert.equal((await state()).text, "Happy days");
    for (let i = 0; i < 4; i++) await p.keyboard.press("Shift+ArrowLeft");
    await btn("Bold").click();
    assert.equal((await state()).marks, "0000001111");
    await p.keyboard.press("Control+i");
    assert.equal((await state()).marks, "0000003333");
    await p.keyboard.press("Meta+z");
    assert.equal((await state()).marks, "0000001111");
    await p.keyboard.press("Meta+Shift+z");
    assert.equal((await state()).marks, "0000003333");
    await p.reload();
    await p.waitForSelector(".card.ready");
    await btn("Layers").click();
    await btn("Happy days").click();
    assert.equal((await state()).marks, "0000003333");
    await p.screenshot({ path: "/tmp/rich.png" });
    await p.setViewportSize({ width: 390, height: 844 });
    await p.waitForTimeout(350);
    await p.screenshot({ path: "/tmp/richmobile.png" });
    await btn("Done editing").click();
    await btn("Text").click();
    await p.waitForTimeout(250);
    const card = await p.locator(".card").boundingBox();
    await p.mouse.click(card.x + card.width * 0.5, card.y + card.height * 0.37);
    await editor.waitFor();
    await p.keyboard.type("Hello");
    await p.keyboard.press("Enter");
    await p.keyboard.type("Sam");

    assert.equal((await state()).text, "Hello\nSam");
    await p.keyboard.press("Backspace");
    assert.equal((await state()).text, "Hello\nSa");
    await btn("Done editing").click();
    await btn("Share").click();
    await p.getByRole("button", { name: "Insert card" }).click();
    await p.getByLabel("Your initials").fill("LS");
    await p.getByRole("button", { name: "Stamp seal" }).click();
    await p.locator(".delivery:not(form)").waitFor();
    await btn("Copy card link").click();
    const link = await p.getByLabel("Card link").inputValue();
    const q = await b.newPage();
    await q.goto(link);
    await q.waitForSelector(".card.ready");
    for (let i = 0; i < 3; i++) await q.locator(".envelope button").click();
    await q.waitForTimeout(800);
    assert.deepEqual(errors, []);
    console.log(
      "Inline typing, multiline deletion, partial formatting, reload and recipient opening passed",
    );
  } finally {
    await b.close();
  }
})();
