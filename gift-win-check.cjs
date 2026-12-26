const { chromium } = require("playwright");
const assert = require("node:assert/strict");
(async () => {
  const browser = await chromium.launch();
  try {
    const p = await browser.newPage({
      viewport: { width: 390, height: 844 },
      hasTouch: true,
      reducedMotion: "reduce",
    });
    p.setDefaultTimeout(6500);
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    const click = (name) =>
      p.getByRole("button", { name, exact: true }).click();
    await p.addInitScript(() => {
      Object.defineProperty(navigator, "share", { value: undefined });
      Object.defineProperty(navigator, "clipboard", {
        value: { writeText: async (text) => (window.copied = text) },
      });
    });
    await p.goto(process.env.SITE || "http://localhost:5187");
    await p.waitForSelector(".card.ready");
    await click("Games");
    await click("Cookie Invasion · back");
    await click("Gift card");
    const gift = "https://example.org/gift?id=42#test";
    const field = p.locator("#gift-link");
    assert.equal(await field.inputValue(), "https://");
    await field.press("End");
    await p.keyboard.insertText(gift.slice(8));
    assert.equal(await field.inputValue(), gift);
    await field.fill("https://");
    await p.keyboard.insertText(gift);
    assert.equal(await field.inputValue(), gift);
    const gate = p.getByRole("checkbox", { name: "Win to unlock" });
    assert.equal(await gate.getAttribute("aria-checked"), "true");
    const checkGlyph = async () => {
      const style = await gate.evaluate(el => {
        const svg = el.querySelector("svg");
        const box = el.getBoundingClientRect();
        const glyph = svg.getBoundingClientRect();
        return [el.classList.contains("b-checkbox__box"), box.width, box.height,
          glyph.width, glyph.height, getComputedStyle(svg).strokeWidth];
      });
      assert.deepEqual(style, [true, 14, 14, 14, 14, "1.6px"]);
    };
    await checkGlyph();
    const tone = selector => p.locator(selector).evaluate(el => getComputedStyle(el).color);
    const heading = await tone(".gift-face .ql-editorial");
    assert.equal(await tone(".gift-face .b-checkbox__label"), heading);
    assert.equal(await tone("#gift-link"), heading);
    await gate.click();
    assert.equal(await gate.getAttribute("aria-checked"), "false");
    await checkGlyph();
    await gate.click();
    await p.locator("#gift-link").press("Enter");
    await p.waitForSelector(".gift-peek:visible");
    for (const [width, height] of [[320,568],[1440,900],[390,844]]) {
      await p.setViewportSize({width,height});
      await p.waitForTimeout(250);
      const giftBox = await p.locator(".gift-peek").boundingBox();
      const card = await p.locator(".card").boundingBox();
      assert.ok(giftBox.width < card.width * .6 && giftBox.height < card.height * .6);
      assert.ok(giftBox.x + giftBox.width <= width && giftBox.y + giftBox.height <= height);
      assert.ok(giftBox.x + giftBox.width > card.x + card.width + 12);
    }
    await click("Send");
    await p.getByLabel("Your name").fill("Robin Lee");
    await click("Seal envelope");
    await click("Copy link");
    const link = await p.evaluate(() => window.copied);
    // Exercise a loss first, then the last cookie on replay, using the real hit detection.
    await p.route("**/cookies.js*", async (route) => {
      const response = await route.fetch();
      const body = (await response.text())
        .replace("cookies: formation()", "cookies: [{x:300,y:100}]")
        .replace("drops: []", "drops: window.retry ? [] : [{x:300,y:277}]")
        .replace("fire: 0", "fire: window.retry ? 0 : 1");
      await route.fulfill({ response, body });
    });
    await p.goto("about:blank");
    await p.goto(link);
    await click("Open card");
    assert.equal(await p.locator(".keepsake").isVisible(), false);
    await click("Flip to see the back");
    await p.getByText("Play the game to unlock your gift").waitFor();
    await p.locator(".flight canvas").tap();
    const replay = p.getByRole("button", {name:"Play again"});
    await replay.waitFor();
    assert.equal(await replay.evaluate(el => el === document.activeElement), false);
    await replay.press("Enter");
    await replay.waitFor();
    assert.equal(await replay.evaluate(el => el === document.activeElement), true);
    assert.ok(await p.getByRole("button", {name:"Reveal gift card"}).isDisabled());
    assert.equal(await p.locator(".gift-reward").count(), 0);
    await p.evaluate(() => (window.retry = true));
    await replay.tap();
    await replay.waitFor();
    assert.equal(await replay.evaluate(el => el === document.activeElement), false);
    await p.evaluate(() => { window.open = url => { window.openedGift = url; }; });
    await p.locator(".reward-link .gift-face").click();
    assert.equal(await p.evaluate(() => window.openedGift), gift);
    assert.equal(await p.evaluate(() => window.copied), gift);
    await click("Close gift");
    await p.getByRole("button", { name: "Reveal gift card" }).press("Enter");
    await p.evaluate(() => {
      navigator.clipboard.writeText = async () => { throw Error("Denied"); };
      window.openedGift = null;
    });
    await click("Click to open");
    assert.equal(await p.evaluate(() => window.openedGift), gift);
    assert.equal(await p.getByLabel("Gift link", {exact:true}).inputValue(), gift);
    await click("Close gift");
    assert.deepEqual(errors, []);
    console.log("Locked gift, loss, replay, victory, copy and reopen passed");
  } finally {
    await browser.close();
  }
})();
