const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const metal = require("./compatibility/cards.json")["2-1"].expected;

(async () => {
  const browser = await chromium.launch({
    args: ["--enable-unsafe-swiftshader", "--use-angle=swiftshader"],
  });
  try {
    for (const fallback of [false, true]) {
      const page = await browser.newPage();
      page.setDefaultTimeout(20000);
      await page.addInitScript(
        ({ metal, fallback }) => {
          localStorage.imprint = JSON.stringify(metal);
          if (fallback) {
            const get = HTMLCanvasElement.prototype.getContext;
            HTMLCanvasElement.prototype.getContext = function (type, ...args) {
              return type === "webgl2" ? null : get.call(this, type, ...args);
            };
          }
        },
        { metal, fallback },
      );
      let release;
      const gate = new Promise((resolve) => (release = resolve));
      await page.route("**/pearlGL*.js*", async (route) => {
        await gate;
        await route.continue();
      });
      await page.goto(process.env.SITE || "http://localhost:5187/", {
        waitUntil: "domcontentloaded",
      });
      const card = page.locator(".card.metal");
      await card.waitFor({ state: "attached" });
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(500);
      assert.equal(
        await card.evaluate((el) => getComputedStyle(el).opacity),
        "0",
      );
      assert.equal(await page.locator(".flight").count(), 0);
      release();
      await page.waitForSelector(".card.ready .flight canvas");
      assert.equal(
        await card.evaluate((el) => el.classList.contains("pearl-gl")),
        !fallback,
      );
      assert.equal(
        await card.evaluate((el) => getComputedStyle(el).opacity),
        "1",
      );
      await page.close();
      console.log(fallback ? "Confirmed fallback" : "Confirmed delayed WebGL");
    }
  } finally {
    await browser.close();
  }
})();
