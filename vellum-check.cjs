const { chromium } = require("playwright");
const assert = require("node:assert/strict");
(async () => {
  const browser = await chromium.launch();
  try {
    const p = await browser.newPage({ viewport: { width: 1360, height: 850 } });
    p.setDefaultTimeout(5500);
    await p.goto(process.env.SITE || "http://localhost:5187");
    await p.waitForSelector(".card.ready");
    await p.getByTitle("Material").click();
    await p.getByRole("menuitemradio", { name: "Vellum" }).click();
    const card = p.locator(".card.ready.vellum");
    await card.waitFor();
    const read = () =>
      card
        .locator("canvas")
        .first()
        .evaluate((c) => {
          const data = c
            .getContext("2d")
            .getImageData(0, 0, c.width, c.height).data;
          let ink = 0,
            hash = 0;
          for (let i = 3; i < data.length; i += 4) {
            if (data[i] === 255 && data[i - 3] - data[i - 2] > 90) ink++;
            hash = (31 * hash + data[i]) | 0;
          }
          return [data[160003], ink, hash];
        });
    const first = await read();
    assert.ok(first[0] > 100 && first[0] < 225);
    assert.ok(first[1] > 1000);
    await p.waitForTimeout(300);
    await p.locator(".holder").screenshot({ path: "/tmp/vellum.png" });
    await p.screenshot({ path: "/tmp/veldesk.png" });
    await p.getByTitle("Layers").click();
    await p.getByTitle("Close").click();
    assert.deepEqual(await read(), first);
    await p.getByRole("button", { name: "Share", exact: true }).click();
    await p.getByText("Preview envelope").click();
    const env = p.locator(".envelope button");
    await env.click();
    await env.click();
    await p.waitForTimeout(950);
    await p.screenshot({ path: "/tmp/vel-open.png" });
    console.log("Vellum transmission and solid ink passed");
  } finally {
    await browser.close();
  }
})();
