const { chromium } = require("playwright");
const assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch();
  try {
    const p = await b.newPage({ hasTouch: true });
    p.setDefaultTimeout(3500);
    await p.addInitScript(() => localStorage.setItem("imprint-brand", "base"));
    await p.goto(process.env.SITE || "http://localhost:5187/");
    await p.waitForSelector(".card.ready");
    assert.equal(await p.locator("html").getAttribute("data-brand"), "quiet-luxury");
    const nav = p.locator(".editor-tools");
    const back = p.getByRole("button", { name: "Back to tools" });
    for (const width of [1280, 375, 320]) {
      await p.setViewportSize({ width, height: 780 });
      for (const name of ["Games", "Material", "Draw", "Decorate"]) {
        const tool = p.getByTitle(name, { exact: true });
        await tool.tap();
        await back.waitFor();
        await p.waitForTimeout(300);
        await nav.screenshot({ path: "/tmp/dock" + width + name + ".png" });
        assert.equal(await p.locator("aside").count(), 0);
        assert.ok(
          await nav.evaluate((n) => n.scrollWidth <= n.clientWidth + 2),
          name + width,
        );
        if (name === "Draw") {
          const slider = p.getByRole("slider", {name:"Width"});
          const before = Number(await slider.inputValue());
          await slider.press("ArrowRight");
          assert.equal(Number(await slider.inputValue()), before + 1);
          await p.getByRole("button", { name: /^Tool:/ }).click();
          await p.getByRole("menuitemradio", { name: "Brush" }).click();
        }
        if (name === "Games") await p.keyboard.press("Escape");
        else await back.tap();
        await tool.waitFor();
      }
    }
    console.log("Dock checks passed");
  } finally {
    await b.close();
  }
})();
