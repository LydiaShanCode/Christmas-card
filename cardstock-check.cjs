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
    const read = () => card.evaluate((c) => c.toDataURL());
    const first = await read();
    await card.screenshot({ path: "/tmp/paper.png" });
    await p.evaluate(() => {
      const doc = JSON.parse(localStorage.imprint);
      for (const o of doc.pages[0])
        Object.assign(o, { finish: "Ink", explicitFinish: true });
      localStorage.imprint = JSON.stringify(doc);
    });
    await p.reload();
    await card.waitFor();
    assert.ok(
      first === (await read()),
      "Legacy ink layers should emboss automatically",
    );
    await p.getByTitle("Material").click();
    await p.getByRole("menuitemradio", { name: "Metal" }).click();
    await p.waitForSelector(".metal.ready");
    assert.ok(first !== (await read()));
    await p.getByTitle("Material").click();
    await p.getByRole("menuitemradio", { name: "Cardstock" }).click();
    await p.waitForSelector(".card.ready:not(.metal)");
    assert.ok(first === (await read()));
    // The same red ink should only appear on Vellum.
    for (const name of ["Cardstock", "Pearl", "Vellum"]) {
      await p.getByTitle("Material").click();
      await p.getByRole("menuitemradio", { name }).click();
      const red = await card.evaluate((c) => {
        const pixels = c
          .getContext("2d")
          .getImageData(0, 0, c.width, c.height).data;
        let count = 0;
        for (let i = 0; i < pixels.length; i += 4)
          if (pixels[i] - pixels[i + 1] > 90) count++;
        return count;
      });
      assert.equal(red > 1000, name === "Vellum", name);
    }
    console.log("Automatic relief, legacy layers and flat Vellum passed");
  } finally {
    await browser.close();
  }
})();
