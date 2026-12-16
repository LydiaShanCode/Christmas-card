const { chromium } = require("playwright");
const assert = require("node:assert/strict");
(async () => {
  const browser = await chromium.launch();
  try {
    const p = await browser.newPage();
    p.setDefaultTimeout(5000);
    await p.goto(process.env.SITE || "http://localhost:5187/");
    await p.waitForSelector(".card.ready");
    const stocks = ["Cardstock", "Metal", "Pearl", "Vellum"];
    for (const stock of stocks) {
      await p.getByTitle("Material", {exact:true}).click();
      const options = p.getByRole("menuitemradio");
      assert.deepEqual(await options.allTextContents(), stocks);
      if (stock === stocks[0]) assert.equal(await options.first().getAttribute("aria-checked"), "true");
      await p.getByRole("menuitemradio", {name:stock}).click();
      await p.getByTitle("Decorate", {exact:true}).click();
      const grid = p.locator(".decor-grid");
      await grid.waitFor();
      assert.doesNotMatch(await grid.innerText(), /Village|Reindeer/);
      await p.waitForTimeout(300);
      await grid.screenshot({path:"/tmp/decor-"+stock+".png"});
      assert.ok(await grid.locator("canvas").evaluateAll(tiles => tiles.length === 11 && tiles.every(c => {
        const pixels = c.getContext("2d").getImageData(0,0,c.width,c.height).data;
        return pixels.some((v,i) => i%4 === 3 && v > 0);
      })));
      await p.getByRole("button", {name:"Back to tools"}).click();
    }
  } finally { await browser.close(); }
})();
