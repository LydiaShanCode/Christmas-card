const { chromium } = require("playwright");
const check = require("node:assert/strict");
(async () => {
  const browser = await chromium.launch(),
    p = await browser.newPage({ viewport: { width: 1360, height: 850 } });
  try {
    p.setDefaultTimeout(4500);
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    await p.goto(process.env.SITE || "http://localhost:5187/");
    await p.waitForSelector(".ready");
    const snap = async (name) => {
      await p.waitForTimeout(450);
      await p.screenshot({ path: "/tmp/" + name + ".jpg", quality: 93 });
    };
    await snap("new");
    const state = () => p.evaluate(() => JSON.parse(localStorage.imprint));
    const tap = (title) => p.getByTitle(title, { exact: true }).click();
    check.deepEqual(await p.locator(".samples button").allTextContents(), [
      "Metal", "Vellum", "Pearl", "Cardstock",
    ]);
    check.equal((await state()).m, 7);
    await p.evaluate(() => {
      const draft = JSON.parse(localStorage.imprint);
      draft.m = 1;
      localStorage.imprint = JSON.stringify(draft);
    });
    await p.reload();
    await p.waitForSelector(".ready");
    check.equal((await state()).m, 7);
    check.equal((await state()).palette[7], "#ffffff");
    check.equal(await p.getByTitle("White").getAttribute("aria-pressed"), "true");
    await p.getByTitle("Fog").click();
    await p.reload();
    await p.waitForSelector(".ready");
    check.equal((await state()).palette[7], "#a4b4bf");
    await p.getByTitle("Carmine").click();
    check.equal((await state()).pages[0][0].color, "#faedcd");
    await snap("cardstock");
    await tap("Layers");
    await p.getByText("Stag", { exact: true }).click();
    await p.locator(".art-tools input[type=color]").fill("#ff0011");
    await p.getByText("Vellum", { exact: true }).click();
    check.equal((await state()).pages[0][0].color, "#ff0011");
    await p.reload();
    check.equal((await state()).pages[0][0].color, "#ff0011");
    await tap("Card menu");
    await p.getByText("Load stag design").click();
    await tap("Decorate");
    await snap("decor");
    await p.getByLabel("Share", { exact: true }).click();
    await p.fill("[placeholder=Recipient]", "Alex");
    await p.getByText("Preview envelope").click();
    await snap("mail");
    await p.keyboard.press("Escape");
    await p.locator(".envelope").waitFor({ state: "hidden" });
    await p.setViewportSize({ width: 390, height: 844 });
    await snap("phone");
    await p.setViewportSize({ width: 845, height: 670 });
    await snap("tablet");
    check.deepEqual(errors, []);
    console.log("passed");
  } finally {
    await browser.close();
  }
})();
