const selectArtwork = require("./select-artwork.cjs");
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
    const checkClearance = async () => {
      const bar = await p.locator(".letter-tools").boundingBox();
      const text = await p.locator(".selection").boundingBox();
      assert.ok(bar.y + bar.height < text.y || bar.y > text.y + text.height);
    };
    const state = () =>
      p.evaluate(() => JSON.parse(localStorage.imprint).pages[0].at(-1));
    await p.goto(process.env.SITE || "http://localhost:5187");
    await p.waitForSelector(".card.ready");
    await selectArtwork(p, "Merry Christmas");
    const editor = p.getByRole("textbox", { name: "Card text" });
    await editor.waitFor();
    await p.keyboard.type("Happy days");
    await checkClearance();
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
    await selectArtwork(p, "Happy days");
    assert.equal((await state()).marks, "0000003333");
    const spacing = p.getByRole("spinbutton", { name: "Character spacing" });
    const rendered = () =>
      p.locator(".card > canvas").evaluate((c) => c.toDataURL());
    const pixels = await rendered();
    const before = await editor.boundingBox();
    await spacing.fill("6.5");
    await spacing.press("Enter");
    assert.equal((await state()).spacing, 6.5);
    assert.ok((await rendered()) !== pixels);
    assert.ok((await editor.boundingBox()).width > before.width);
    await p.screenshot({ path: "/tmp/rich.png" });
    await p.setViewportSize({ width: 390, height: 844 });
    await p.waitForTimeout(350);
    await p.screenshot({ path: "/tmp/richmobile.png" });
    await btn("Spacing and layout").click();
    await p.getByRole("slider", { name: "Letter spacing" }).fill("-2.5");
    assert.equal(await spacing.inputValue(), "-2.5");
    await btn("Done editing").click();
    await btn("Text").click();
    await p.waitForTimeout(250);
    const card = await p.locator(".card").boundingBox();
    await p.mouse.click(card.x + card.width * 0.5, card.y + card.height * 0.18);
    await editor.waitFor();
    await p.keyboard.type("Hello");
    await p.keyboard.press("Enter");
    await p.keyboard.type("Sam");
    await checkClearance();

    assert.equal((await state()).text, "Hello\nSam");
    await p.keyboard.press("Backspace");
    assert.equal((await state()).text, "Hello\nSa");
    await btn("Done editing").click();
    await btn("Send").click();
    await p.getByLabel("Your name").fill("Robin Lee");
    await btn("Seal envelope").click();
    await p.locator(".delivery").waitFor();
    await p.evaluate(()=>Object.defineProperty(navigator,"clipboard",{value:undefined}));
    await p.locator(".delivery").waitFor();
    await btn("Share card").click();
    const link = await p.getByLabel("Card link").inputValue();
    const q = await b.newPage();
    await q.goto(link);
    await q.waitForSelector(".card.ready");
    await q.locator(".envelope button").click();
    await q.locator(".unwrapping").waitFor({state:"detached"});
    await q.waitForTimeout(800);
    assert.deepEqual(errors, []);
    console.log(
      "Inline typing, multiline deletion, partial formatting, reload and recipient opening passed",
    );
  } finally {
    await b.close();
  }
})();
