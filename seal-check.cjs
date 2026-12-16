const { chromium } = require("playwright");
const assert = require("node:assert/strict");
(async () => {
  const browser = await chromium.launch();
  try {
    const p = await browser.newPage({
      viewport: { width: 1360, height: 850 },
      hasTouch: true,
    });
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
    // Existing saved envelopes still carry sender and recipient data.
    await p.evaluate(() => {
      const draft = JSON.parse(localStorage.imprint);
      localStorage.imprint = JSON.stringify({...draft, to:"Alex", from:"Jamie Lee"});
    });
    await p.reload();
    await p.waitForSelector(".card.ready");
    await click("Share");
    await p.waitForTimeout(750);
    assert.equal(
      await p.locator("header,nav,footer,aside,.letter-tools").count(),
      0,
    );
    const card = p.locator(".card > canvas").first();
    await p.screenshot({ path: "/tmp/share-open.png" });
    const box = await card.boundingBox();
    const x = box.x + box.width / 2,
      y = box.y + box.height / 2;
    for (const distance of [0.18, 0.82]) {
      await p.mouse.move(x, y);
      await p.mouse.down();
      await p.mouse.move(x, y + box.height * distance, { steps: 10 });
      if (distance > 0.5) await p.screenshot({ path: "/tmp/share-insert.png" });
      await p.mouse.up();
      if (distance < 0.5) {
        await p.waitForTimeout(450);
        assert.equal(await p.locator(".packing").count(), 0);
      }
    }
    await p.waitForSelector(".packing .pocket-front");
    await p.waitForSelector(".delivery");
    await p.screenshot({ path: "/tmp/share-sealed.png" });
    assert.equal(await p.locator(".monogram").innerText(), "JL");
    assert.equal(await p.evaluate(() => window.shared), undefined);
    await click("Share");
    const payload = await p.evaluate(() => window.shared);
    assert.equal(payload.title, "A card from Jamie Lee");
    await click("Copy card link");
    assert.equal(await p.getByLabel("Card link").inputValue(), payload.url);
    const q = await browser.newPage({ viewport: { width: 390, height: 844 } });
    await q.goto(payload.url);
    assert.equal(await q.locator(".monogram").innerText(), "JL");
    assert.match(await q.locator(".envelope").innerText(), /Alex/);
    for (let i = 0; i < 3; i++) await q.locator(".envelope button").click();
    await q.waitForSelector(".card.ready");
    await click("Edit card");
    await p.setViewportSize({ width: 390, height: 844 });
    await p.emulateMedia({ reducedMotion: "reduce" });
    await click("Share");
    const mobileBox = await card.boundingBox();
    const cdp = await p.context().newCDPSession(p);
    const touch = async (type, fraction) =>
      cdp.send("Input.dispatchTouchEvent", {
        type,
        touchPoints:
          type === "touchEnd"
            ? []
            : [
                {
                  x: mobileBox.x + mobileBox.width * 0.42,
                  y: mobileBox.y + mobileBox.height * fraction,
                },
              ],
      });
    await touch("touchStart", 0.4);
    await touch("touchMove", 0.6);
    await touch("touchMove", 1.25);
    await touch("touchEnd");

    await p.locator(".delivery").waitFor({ timeout: 1800 });
    assert.equal(await p.locator(".pocket .seal").isVisible(), true);
    await click("Edit card");
    await p.evaluate(() => {
      const draft = JSON.parse(localStorage.imprint);
      localStorage.imprint = JSON.stringify({...draft,from:"",initials:""});
    });
    await p.reload();
    await p.waitForSelector(".card.ready");
    await click("Share");
    await click("Insert card");
    await p.getByLabel("Your initials").fill("al");
    await click("Stamp seal");
    await p.locator(".delivery").waitFor();
    await p.screenshot({ path: "/tmp/share-mobile.png" });
    assert.equal(await p.locator(".monogram").innerText(), "AL");
    assert.deepEqual(errors, []);
    console.log(
      "Sealing, mock share sheet, recipient link, mobile reduced motion and editing passed",
    );
  } finally {
    await browser.close();
  }
})();
