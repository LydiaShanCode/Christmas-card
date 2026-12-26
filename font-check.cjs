const selectArtwork = require("./select-artwork.cjs");
const { chromium } = require("playwright");
const assert = require("node:assert/strict");
(async () => {
  const browser = await chromium.launch();
  try {
    const p = await browser.newPage({ viewport: { width: 1360, height: 850 } });
    p.setDefaultTimeout(4500);
    await p.addInitScript(() => {
      window.requests = 0;
      window.queryLocalFonts = async () => {
        window.requests++;
        return [
          { family: "Arial" },
          { family: "Arial" },
          { family: "Verdana" },
        ];
      };
    });
    await p.goto(process.env.SITE || "http://localhost:5187/");
    const button = (name) => p.getByRole("button", { name, exact: true });
    const select = async () => {
      await p.waitForSelector(".card.ready");
      await selectArtwork(p, "Merry Christmas");
    };
    const option = (name) =>
      p.getByRole("menuitemradio", { name, exact: true });
    const state = () =>
      p.evaluate(
        () =>
          JSON.parse(localStorage.imprint).pages[0].find((o) => o.text).font,
      );
    await select();
    await button(/^Font:/).click();
    assert.equal(await p.evaluate(() => window.requests), 0);
    await option("Exposure VAR").click();
    const cut = () => button(/^Font variant:/);
    await cut().click();
    await option("-100").click();
    const pixels = () => p.evaluate(async () => {
      await document.fonts.ready;
      const c = document.createElement("canvas").getContext("2d");
      c.font = "40px " + getComputedStyle(document.querySelector(".letter-field")).fontFamily;
      c.fillText("Exposure", 0, 60);
      return c.canvas.toDataURL();
    });
    const first = await pixels();
    await cut().click();
    await option("+100").click();
    assert.notEqual(await pixels(), first);
    await cut().click();
    await option("Italic +50").click();
    await p.reload();
    await select();
    await button("Font variant: Italic +50").waitFor();
    await button("Font: Exposure VAR").click();
    await option("Minimal").click();
    assert.equal(await state(), "Minimal");
    await button("Font: Minimal").click();
    await button("Show device fonts").click();
    await p.getByLabel("Search fonts").fill("ari");
    await option("Arial").waitFor();
    assert.equal(await option("Arial").count(), 1);
    await p.screenshot({ path: "/tmp/font.png" });
    await option("Arial").click();
    assert.equal(await state(), "local:Arial");
    await p.reload();
    await select();
    await p.evaluate(() => (window.queryLocalFonts = undefined));
    await button("Font: Arial").click();
    await p.getByLabel("Search fonts").fill("Avenir Next");
    await p.getByRole("menuitem", { name: /Use “Avenir Next”/ }).click();
    assert.equal(await state(), "local:Avenir Next");
    await button("Done editing").click();
    await button("Send").click();
    await p.getByLabel("Your name").fill("Robin Lee");
    await button("Seal envelope").click();
    await p.locator(".delivery").waitFor();
    await p.locator(".delivery").waitFor();
    await p.getByRole("button",{name:"Share card"}).waitFor();
    console.log(
      "Font switching, permission trigger, search, persistence, manual entry and sharing passed",
    );
  } finally {
    await browser.close();
  }
})();
