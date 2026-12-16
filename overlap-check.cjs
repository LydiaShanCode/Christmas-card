const { chromium } = require("playwright");
const assert = require("node:assert/strict");
(async () => {
  const browser = await chromium.launch();
  try {
    const p = await browser.newPage({ viewport: { width: 1440, height: 960 } });
    await p.goto(process.env.SITE || "http://localhost:5187");
    const card = p.locator(".card.ready > canvas").first();
    await card.waitFor();
    const render = async (m, order) => {
      await p.evaluate(
        ({ m, order }) => {
          const doc = JSON.parse(localStorage.imprint);
          const stag = {
            ...doc.pages[0].find((o) => o.kind === "Stag"),
            x: 710,
            y: 425,
          };
          const bow = {
            ...stag,
            kind: "Bow",
            x: 930,
            y: 370,
            s: 1.95,
            depth: 3,
          };
          doc.m = m;
          doc.pages[0] = order.map((key) => (key === "s" ? stag : bow));
          localStorage.imprint = JSON.stringify(doc);
        },
        { m, order },
      );
      await p.reload();
      await card.waitFor();
      return card.evaluate((c) => {
        const pix = c
          .getContext("2d")
          .getImageData(0, 0, c.width, c.height).data;
        let hash = 0;
        for (const v of pix) hash = Math.imul(hash ^ v, 16777619);
        return hash;
      });
    };
    for (const m of [2, 7, 5]) {
      const pair = await render(m, ["s", "b"]);
      await card.screenshot({ path: "/tmp/overlap" + m + ".png" });
      assert.equal(
        pair,
        await render(m, ["b", "s"]),
        "Reversing overlapping dies should not change lighting",
      );
      assert.equal(
        pair,
        await render(m, ["s", "b", "b"]),
        "Coincident dies must not double the lighting",
      );
      assert.notEqual(pair, await render(m, ["s"]));
    }
    console.log("Merged relief passed on metal, cardstock and pearl");
  } finally {
    await browser.close();
  }
})();
