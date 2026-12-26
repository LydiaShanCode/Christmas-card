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
    await click("Gift card");
    const gift = p.getByLabel("Gift card link");
    await gift.fill("javascript:alert(1)");
    await gift.press("Enter");
    await p.getByRole("alert").waitFor();
    await gift.fill("https://example.org/gift?id=123#code");
    await gift.press("Enter");
    await p.locator(".gift-peek:visible").waitFor();
    assert.ok(
      !(await p.evaluate(() => localStorage.imprint.includes("example.org"))),
    );
    await click("Send");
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
      } while (!document.querySelector(".sender-step") && samples.length < 180);
      return samples;
    });
    for (const [width, gap, back, front] of frames) {
      assert.ok(Math.abs(width-openWidth)<1 && gap<1, "Envelope shifted during sealing");
      assert.notEqual(back,front,"Exactly one flap should be visible");
    }
    await p.getByLabel("Your name").fill("Robin Lee");
    await click("Seal envelope");
    await p.waitForSelector(".delivery");
    await p.screenshot({ path: "/tmp/share-sealed.png" });
    await p.locator('[aria-label="RL wax seal"] .wax-die').waitFor();
    assert.equal(await p.evaluate(() => window.shared), undefined);
    assert.equal(await p.locator(".gift-editor, .gift-slot").count(), 0);
    await click("Share card");
    const url = await p.evaluate(() => window.shared);
    assert.match(url, /^https?:\/\/[^\s]+#card=\S+$/);
    assert.equal(await p.locator(".delivery input").count(), 0);
    await p.evaluate(() => Object.defineProperty(navigator, "share", {
      configurable: true, value: async data => { window.nativeShare = data; }
    }));
    await p.locator(".delivery button").click();
    assert.deepEqual(await p.evaluate(() => window.nativeShare), { url });
    await p.evaluate(() => delete navigator.share);
    const q = await browser.newPage({ viewport: { width: 390, height: 844 } });
    await q.goto(url);
    await q.locator('[aria-label="RL wax seal"] .wax-die').waitFor();
    // Names in older cards stay in the data but are never shown.
    assert.doesNotMatch(await q.locator(".envelope").innerText(), /Alex|Jamie/);
    assert.equal(await q.locator(".recipient-gift").count(), 0);
    await q.locator(".envelope button").click();
    await q.locator(".unwrapping").waitFor({ state: "detached" });
    await q.waitForSelector(".card.ready");
    await q.evaluate(() => (window.open = (url) => (window.giftURL = url)));
    const insert = q.getByRole("button", { name: "Reveal gift card" });
    await insert.click({position: {x: 0.94 * await insert.evaluate(el => el.clientWidth), y: 60}});
    await q.locator(".reward-caption").click();
    assert.equal(
      await q.evaluate(() => window.giftURL),
      "https://example.org/gift?id=123#code",
    );
    await click("Back");
    await p.setViewportSize({ width: 390, height: 844 });
    await p.emulateMedia({ reducedMotion: "reduce" });
    await click("Gift card");
    await p.getByRole("menuitem", { name: "Edit link" }).click();
    await gift.fill("https://example.org/gift");
    await gift.press("Enter");
    const peek = await p.locator(".gift-peek").boundingBox();
    const mainCard = await p.locator(".card").boundingBox();
    assert.ok(peek.y + peek.height > mainCard.y + mainCard.height * .9);
    await p.mouse.click(mainCard.x + mainCard.width + 10, peek.y + peek.height * .48);
    await p.getByRole("menuitem", { name: "Remove gift card" }).click();
    assert.equal(await p.locator(".gift-peek:visible").count(), 0);
    await click("Send");
    await p.getByLabel("Your name").fill("Robin Lee");
    await click("Seal envelope");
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
    await click("Send");
    await p.getByLabel("Your name").fill("Robin Lee");
    await click("Seal envelope");
    await click("Share card");
    await p.getByRole("button",{name:"Copied"}).waitFor();
    await p.locator(".delivery").waitFor();
    await p.screenshot({ path: "/tmp/share-mobile.png" });
    await p.getByLabel("RL wax seal").waitFor();
    assert.deepEqual(errors, []);
    console.log(
      "Sealing, clipboard sharing, recipient link, mobile reduced motion and editing passed",
    );
  } finally {
    await browser.close();
  }
})();
