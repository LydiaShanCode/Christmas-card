const { chromium } = require("playwright");
const assert = require("node:assert/strict");
(async () => {
  const browser = await chromium.launch();
  try {
    const p = await browser.newPage({
      viewport: { width: 390, height: 844 },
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
    await p.goto("http://localhost:5187");
    await p.waitForSelector(".card.ready");
    await click("Games");
    await click("Cookie Invasion · back");
    await click("Gift card");
    const gift = "https://example.org/gift?id=42#test";
    await p.locator("#gift-link").fill(gift);
    const gate = p.getByRole("switch", { name: "Win to unlock" });
    assert.equal(await gate.getAttribute("aria-checked"), "true");
    await gate.click();
    assert.equal(await gate.getAttribute("aria-checked"), "false");
    await gate.click();
    await p.locator("#gift-link").press("Enter");
    await p.waitForSelector(".gift-peek:visible");
    await click("Send");
    await click("Share card");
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
    await click("Flip to play for your gift");
    await p.locator(".flight canvas").click();
    await p.getByText("Play again").waitFor();
    assert.equal(await p.getByText("Open gift card").count(), 0);
    assert.equal(await p.locator(".gift-reward").count(), 0);
    await p.evaluate(() => (window.retry = true));
    await click("Play again");
    await p.getByText("Gift unlocked!").waitFor();
    await click("Copy link");
    assert.equal(await p.evaluate(() => window.copied), gift);
    await click("Close gift");
    await click("View gift card");
    await click("Close gift");
    assert.deepEqual(errors, []);
    console.log("Locked gift, loss, replay, victory, copy and reopen passed");
  } finally {
    await browser.close();
  }
})();
