const selectArtwork = require("./select-artwork.cjs");
const { chromium } = require("playwright");
const assert = require("node:assert/strict");
(async () => {
  const browser = await chromium.launch();
  try {
    // Freeze the interactive stag so both reads compare the same pose.
    const p = await browser.newPage({ reducedMotion: "reduce", viewport: { width: 1360, height: 850 } });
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
        .evaluate(async (c) => {
          const {surface} = await import("/render.js");
          const sheet = surface(4, "#ffffff").getContext("2d").getImageData(0,0,c.width,c.height).data;
          const data = c
            .getContext("2d")
            .getImageData(0, 0, c.width, c.height).data;
          let ink = 0,
            hash = 0;
          for (let i = 3; i < data.length; i += 4) {
            if (data[i-3] < 185 && sheet[i-3] > 220 && sheet[i] < 210) {
              // Multiply attenuates the sheet and transmitted backdrop equally.
              const front = data[i-3]*data[i]/(sheet[i-3]*sheet[i]);
              const back = (255-data[i])/(255-sheet[i]);
              if (Math.abs(front-back) > .04) throw Error("Non-multiplicative ink");
              ink++;
            }
            if (data[i - 3] - data[i - 2] > 15) throw Error("Colored ink");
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
    await selectArtwork(p, "Stag");
    await p.waitForSelector(".art-tools");
    assert.equal(await p.locator(".art-tools input[type=color]").count(), 0);
    await p.getByLabel("Done editing").click();
    assert.deepEqual(await read(), first);
    await p.getByRole("button", { name: "Share", exact: true }).click();
    await p.locator(".mailing .lining").waitFor();
    await p.waitForTimeout(950);
    await p.screenshot({ path: "/tmp/vel-open.png" });
    console.log("Vellum transmission and textured light grey ink passed");
  } finally {
    await browser.close();
  }
})();
