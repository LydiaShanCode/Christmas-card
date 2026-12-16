const { chromium } = require("playwright");
const assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch();
  try {
    const p = await b.newPage({ viewport: { width: 1240, height: 860 } });
    const errors = [];
    p.on("pageerror", (e) => {
      console.log(e.message);
      errors.push(e.message);
    });
    p.setDefaultTimeout(4500);
    async function snap(name) {
      await p.waitForTimeout(400);
      await p.screenshot({ path: "/tmp/" + name + ".jpg", quality: 90 });
    }
    const select = () => p.getByLabel("Brand", { exact: true });
    const root = () =>
      p.evaluate(() => [
        document.documentElement.dataset.brand,
        document.documentElement.dataset.theme,
      ]);
    if (process.env.BASE_DOCS) {
      await p.goto("http://localhost:5190/#/quiet-luxury");
      await select().selectOption("quiet-luxury");
      await snap("quiet");
      await p.getByLabel("Title in Base").fill("Winter");
      assert.equal(
        await p.getByLabel("Title in Quiet Luxury").inputValue(),
        "Winter",
      );
      const colors = await p
        .locator(".ds-pair .b-button[data-variant=primary]")
        .evaluateAll((items) =>
          items.map((el) => getComputedStyle(el).backgroundColor),
        );
      assert.equal(colors.length, 2);
      assert.notEqual(colors[0], colors[1]);
      await p.getByText("Dark", { exact: true }).first().click();
      await p.reload();
      await p.waitForSelector("[data-brand=quiet-luxury]");
      assert.deepEqual(await root(), ["quiet-luxury", "dark"]);
      await snap("quietdark");
      await p.goto("http://localhost:5190/#/");
      await snap("intro");
      await p.setViewportSize({ width: 390, height: 844 });
      await p.goto("http://localhost:5190/#/quiet-luxury");
      await snap("quietmobile");
      await p.getByRole("button", { name: "Menu", exact: true }).click();
      await p.getByRole("link", { name: "Button", exact: true }).click();
      await p.locator(".ds-title").first().waitFor();
      await snap("mobilebutton");
      await select().selectOption("base");
      await p.setViewportSize({ width: 1240, height: 860 });
    }
    await p.goto("http://localhost:5187");
    await p.waitForSelector(".ready");
    assert.deepEqual(await root(), ["quiet-luxury", "light"]);
    const draft = () => p.evaluate(() => localStorage.imprint);
    const before = await draft();
    await snap("qlstudio");
    await p.getByTitle("Card menu").click();
    await snap("qlfile");
    await select().selectOption("base");
    assert.deepEqual(await root(), ["base", "light"]);
    await p.getByLabel("Appearance", { exact: true }).selectOption("Dark");
    await p.reload();
    await p.waitForSelector(".ready");
    assert.deepEqual(await root(), ["base", "dark"]);
    await p.getByTitle("Card menu").click();
    await select().selectOption("quiet-luxury");
    await snap("qldark");
    assert.equal(await draft(), before);
    await p.setViewportSize({ width: 390, height: 844 });
    await snap("qlphone");
    assert.deepEqual(errors, []);
    console.log("Brand checks passed");
  } finally {
    await b.close();
  }
})();
