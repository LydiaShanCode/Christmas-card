const { chromium } = require("playwright");
const assert = require("node:assert/strict");
(async () => {
  const browser = await chromium.launch();
  try {
    const p = await browser.newPage({
      viewport: { width: 580, height: 724 },
      hasTouch: true,
    });
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.setDefaultTimeout(8500);
    await p.addInitScript(() => {
      Object.defineProperty(navigator, "clipboard", {
        value: {
          writeText: async (text) => {
            window.shared = text;
          },
        },
      });
    });
    await p.goto(process.env.SITE || "http://localhost:5187");
    await p.waitForSelector(".card.ready");
    const click = (name) =>
      p.getByRole("button", { name, exact: true }).click();
    // Existing saved envelopes still carry sender and recipient data.
    await p.evaluate(() => {
      const draft = JSON.parse(localStorage.imprint);
      localStorage.imprint = JSON.stringify({
        ...draft,
        to: "Alex",
        pages: [[...draft.pages[0], { ...draft.pages[0][0], kind: "Bow" }], []],
        from: "Jamie Lee",
      });
    });
    await p.reload();
    await p.waitForSelector(".card.ready");
    await click("Share");
    assert.equal(await p.locator(".unwrapping").count(), 0);
    assert.equal(await p.locator(".delivery").count(),0);
    assert.equal(
      await p.locator("header,nav,footer,aside,.letter-tools").count(),
      0,
    );
    const card = p.locator(".card > canvas").first();
    await p.locator(".holder").evaluate(async (el) => {
      await Promise.all(
        el
          .getAnimations({ subtree: true })
          .filter(
            (a) =>
              a instanceof Animation && a.effect.getTiming().duration === 570,
          )
          .map((a) => a.finished),
      );
    });
    await p.screenshot({ path: "/tmp/share-open.png" });
    const pocket = p.locator(".pocket");
    const openWidth = (await pocket.boundingBox()).width;
    await p.waitForSelector(".packing .pocket-front");
    const frames = await p.evaluate(async () => {
      const holder = document.querySelector(".holder");
      const samples = [];
      do {
        await new Promise(requestAnimationFrame);
        const [back,front] = holder.querySelectorAll(".stationery");
        const a = back.getBoundingClientRect(), b = front.getBoundingClientRect();
        const visible = layer => getComputedStyle(layer.querySelector(".pocket-flap")).visibility === "visible";
        samples.push([b.width, Math.abs(a.top-b.top), visible(back), visible(front)]);
      } while (!holder.classList.contains("stamped") && samples.length < 180);
      return samples;
    });
    for (const [width, gap, back, front] of frames) {
      assert.ok(Math.abs(width-openWidth)<1 && gap<1, "Envelope shifted during sealing");
      assert.notEqual(back,front,"Exactly one flap should be visible");
    }
    await p.waitForSelector(".delivery");
    await p.screenshot({ path: "/tmp/share-sealed.png" });
    await p.locator('[aria-label="Bow wax seal"] .wax-die').waitFor();
    assert.equal(await p.evaluate(() => window.shared), undefined);
    await click("Add gift card link");
    const gift = p.getByLabel("Gift card URL");
    await gift.fill("javascript:alert(1)");
    assert.ok(await p.getByRole("button", { name: "Share card" }).isDisabled());
    await gift.fill("https://example.org/gift?id=123#code");
    await gift.press("Enter");
    assert.ok(
      !(await p.evaluate(() => localStorage.imprint.includes("example.org"))),
    );
    await click("Share card");
    const url = await p.evaluate(() => window.shared);
    assert.ok(url.includes("#card="));
    const q = await browser.newPage({ viewport: { width: 390, height: 844 } });
    await q.goto(url);
    await q.locator('[aria-label="Bow wax seal"] .wax-die').waitFor();
    assert.match(await q.locator(".envelope").innerText(), /Alex/);
    assert.equal(await q.locator(".gift-open").count(), 0);
    await q.locator(".envelope button").click();
    await q.locator(".unwrapping").waitFor({ state: "detached" });
    await q.waitForSelector(".card.ready");
    await q.evaluate(() => (window.open = (url) => (window.giftURL = url)));
    await q.getByRole("button", { name: "Open gift card" }).click();
    assert.equal(
      await q.evaluate(() => window.giftURL),
      "https://example.org/gift?id=123#code",
    );
    await click("Back");
    await p.setViewportSize({ width: 390, height: 844 });
    await p.emulateMedia({ reducedMotion: "reduce" });
    await click("Share");
    await click("Add gift card link");
    await gift.fill("https://example.org/gift");
    await gift.press("Enter");
    await click("Edit gift card link");
    await click("Remove gift");
    await p.getByText("Add a gift card link").waitFor();
    await p.locator(".delivery").waitFor({ timeout: 1800 });
    assert.equal(await p.locator(".pocket .seal").isVisible(), true);
    await click("Back");
    await p.evaluate(() => {
      const draft = JSON.parse(localStorage.imprint);
      localStorage.imprint = JSON.stringify({
        ...draft,
        from: "",
        initials: "AB",
        pages: [[], []],
      });
    });
    await p.reload();
    await p.waitForSelector(".card.ready");
    await click("Share");
    await click("Share card");
    await p.getByRole("button",{name:"Copied"}).waitFor();
    await p.locator(".delivery").waitFor();
    await p.screenshot({ path: "/tmp/share-mobile.png" });
    await p.getByLabel("Stag wax seal").waitFor();
    assert.deepEqual(errors, []);
    console.log(
      "Sealing, clipboard sharing, recipient link, mobile reduced motion and editing passed",
    );
  } finally {
    await browser.close();
  }
})();
