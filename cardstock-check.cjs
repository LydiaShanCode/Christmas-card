const { chromium } = require("playwright");
const assert = require("node:assert/strict");
(async () => {
  const browser = await chromium.launch();
  try {
    const p = await browser.newPage({ viewport: { width: 1440, height: 960 } });
    p.setDefaultTimeout(5500);
    await p.goto(process.env.SITE || "http://localhost:5187");
    const card = p.locator(".card.ready > canvas").first();
    await card.waitFor();
    await p.evaluate(() => {
      const doc = JSON.parse(localStorage.imprint);
      for (const layer of doc.pages[0])
        Object.assign(layer, { finish: "Emboss", explicitFinish: true });
      localStorage.imprint = JSON.stringify(doc);
    });
    await p.reload();
    await card.waitFor();
    const read = () => card.evaluate((c) => c.toDataURL());
    const first = await read();
    await card.screenshot({ path: "/tmp/paper.png" });
    await p.getByTitle("Material").click();
    await p.getByRole("menuitemradio", { name: "Metal" }).click();
    await p.waitForSelector(".metal.ready");
    assert.ok(first !== (await read()));
    await p.getByTitle("Material").click();
    await p.getByRole("menuitemradio", { name: "Cardstock" }).click();
    await p.waitForSelector(".card.ready:not(.metal)");
    assert.ok(first === (await read()));
    console.log("Embossed cardstock matches after material swap");
  } finally {
    await browser.close();
  }
})();
