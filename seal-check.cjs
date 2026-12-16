const { chromium } = require("playwright");
const assert = require("node:assert/strict");
(async () => {
  const browser = await chromium.launch();
  try {
    const p = await browser.newPage({ viewport: { width: 1360, height: 850 } });
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.setDefaultTimeout(8500);
    await p.addInitScript(() => {
      navigator.share = async (data) => {
        window.shared = data;
      };
    });
    await p.goto(process.env.SITE || "http://localhost:5187");
    await p.waitForSelector(".card.ready");
    const click = (name) =>
      p.getByRole("button", { name, exact: true }).click();
    await click("Share");
    await p.getByPlaceholder("Recipient").fill("Alex");
    await p.getByPlaceholder("Sender").fill("Jamie");
    await click("Seal envelope");
    await p.waitForSelector(".packing .pocket-front");
    await p.waitForSelector(".delivery");
    assert.equal(await p.evaluate(() => window.shared), undefined);
    await click("Share");
    const payload = await p.evaluate(() => window.shared);
    assert.equal(payload.title, "A card from Jamie");
    await click("Copy card link");
    assert.equal(await p.getByLabel("Card link").inputValue(), payload.url);
    const q = await browser.newPage({ viewport: { width: 390, height: 844 } });
    await q.goto(payload.url);
    assert.match(await q.locator(".envelope").innerText(), /Alex/);
    for (let i = 0; i < 3; i++) await q.locator(".envelope button").click();
    await q.waitForSelector(".card.ready");
    await click("Edit card");
    await p.setViewportSize({ width: 390, height: 844 });
    await p.emulateMedia({ reducedMotion: "reduce" });
    await click("Share");
    await click("Seal envelope");
    await p.locator(".delivery").waitFor({ timeout: 1800 });
    assert.equal(await p.locator(".pocket .seal").isVisible(), true);
    await click("Edit card");
    assert.deepEqual(errors, []);
    console.log(
      "Sealing, mock share sheet, recipient link, mobile reduced motion and editing passed",
    );
  } finally {
    await browser.close();
  }
})();
