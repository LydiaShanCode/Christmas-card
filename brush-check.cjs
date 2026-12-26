const { chromium } = require("playwright");
const assert = require("node:assert/strict");
(async () => {
  const browser = await chromium.launch();
  try {
    const p = await browser.newPage({
      viewport: { width: 1360, height: 900 },
      deviceScaleFactor: 1.5,
    });
    p.setDefaultTimeout(6000);
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    await p.goto(process.env.SITE || "http://localhost:5187");
    const card = p.locator(".card.ready > canvas");
    await card.waitFor();
    await card.click({ position: { x: 30, y: 30 } });
    await p.waitForSelector('[aria-label^="Back of card"]');
    await p.waitForTimeout(500);
    const box = await card.boundingBox();
    await p.getByTitle("Draw").click();
    assert.equal(await p.locator(".dock-page").count(), 0);
    const points = await p.evaluate(() => {
      const path = document.createElementNS(
        "http://www.w3.org/2000/svg",
        "path",
      );
      path.setAttribute(
        "d",
        "M365 348 C540 175 755 145 575 445 S375 792 628 554 S920 150 829 295 S590 795 852 601 S1020 330 960 454 S947 657 1180 436",
      );
      return Array.from({ length: 97 }, (_, i) => {
        const v = path.getPointAtLength((path.getTotalLength() * i) / 96);
        return [v.x, v.y];
      });
    });
    for (const [i, [x, y]] of points.entries()) {
      await p.mouse.move(
        box.x + (box.width * x) / 1500,
        box.y + (box.height * y) / 960,
      );
      if (!i) await p.mouse.down();
    }
    await p.mouse.up();
    await p.waitForTimeout(400);
    const stroke = await p.evaluate(
      () => JSON.parse(localStorage.imprint).pages[1][0],
    );
    assert.equal(stroke.pen, "Calligraphy");
    assert.equal(stroke.animation, "Draw on");
    assert.ok(stroke.pts.length >= 90);
    for (const material of ["Cardstock", "Metal", "Vellum"]) {
      await p.getByTitle("Material").click();
      await p.getByRole("menuitemradio", { name: material }).click();
      await p.waitForTimeout(400);
      await p.screenshot({
        path: "/tmp/brush-" + material + ".png",
        clip: {
          x: box.x + box.width * 0.21,
          y: box.y + box.height * 0.17,
          width: box.width * 0.61,
          height: box.height * 0.63,
        },
      });
    }
    const fingerprint = () =>
      card.evaluate((c) => {
        const data = c
          .getContext("2d")
          .getImageData(0, 0, c.width, c.height).data;
        let hash = 0;
        for (let i = 0; i < data.length; i += 16)
          hash = (31 * hash + data[i]) | 0;
        return hash;
      });
    const final = await fingerprint();
    const click = (name) =>
      p.getByRole("button", { name, exact: true }).click();
    await click("Send");
    await p.getByLabel("Your name").fill("Robin Lee");
    await click("Seal envelope");
    await p.locator(".delivery").waitFor();
    await p.evaluate(()=>Object.defineProperty(navigator,"clipboard",{value:undefined}));
    await click("Share card");
    const url = await p.getByLabel("Card link").inputValue();
    await p.goto("about:blank");
    await p.goto(url);
    await card.waitFor();
    await p.locator(".envelope button").click();
    await p.locator(".unwrapping").waitFor({state:"detached"});
    await p.waitForTimeout(850);
    await card.click({ position: { x: 30, y: 30 } });
    await p.waitForSelector('[aria-label^="Back of card"]', {
      state: "attached",
    });
    await p.waitForTimeout(600);
    assert.notEqual(await fingerprint(), final);
    await p.waitForTimeout(3400);
    assert.ok((await card.boundingBox()).width > 300);
    assert.equal(await fingerprint(), final);
    assert.deepEqual(errors, []);
    console.log("Brush checks passed");
  } finally {
    await browser.close();
  }
})();
