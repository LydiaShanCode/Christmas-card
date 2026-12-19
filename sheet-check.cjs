const { chromium } = require("playwright");
const assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch({
    args: [
      "--enable-unsafe-swiftshader",
      "--use-angle=swiftshader",
      "--enable-webgl",
      "--ignore-gpu-blocklist",
    ],
  });
  try {
    const p = await b.newPage({ viewport: { width: 920, height: 740 } });
    p.setDefaultTimeout(12000);
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("console", (m) => {
      if (m.type() === "error") console.log(m.text().slice(0, 180));
    });
    await p.goto(process.env.SITE || "http://localhost:5187");
    for (const material of ["Cardstock", "Metal", "Vellum", "Pearl"]) {
      if (material !== "Cardstock") {
        await p.getByTitle("Material").click();
        await p.getByRole("menuitemradio", { name: material }).click();
        await p.keyboard.press("Escape");
      }
      const card = p.locator(".card.ready.pearl-gl");
      await card.waitFor();
      await p.waitForTimeout(350);
      await card.screenshot({ path: "/tmp/check-" + material + ".png" });
      for (const label of ["Back", "Front"]) {
        await card
          .locator("canvas")
          .first()
          .click({ position: { x: 72, y: 66 } });
        await p.waitForSelector(
          '.card.ready:not(.sheet-turn,.pearl-turn) > canvas[aria-label^="' +
            label +
            '"]',
        );
      }
      console.log(material, "passed");
    }
    assert.deepEqual(errors, []);
  } finally {
    await b.close();
  }
})();
