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
    const select = () => p.getByRole("button", { name: /^Brand: / });
    const choose = async (value) => {
      await select().click();
      const menu = p.getByRole("menu", { name: "Brand" });
      await menu.getByRole("menuitemradio", {
        name: value === "base" ? "No brand" : "Quiet Luxury",
      }).click();
      await menu.waitFor({ state: "hidden" });
    };
    const root = () =>
      p.evaluate(() => [
        document.documentElement.dataset.brand,
        document.documentElement.dataset.theme,
      ]);
    if (process.env.BASE_DOCS) {
      await p.goto("http://localhost:5190/#/quiet-luxury");
      await p.waitForURL("**/#/");
      assert.equal(await select().innerText(), "No brand");
      await select().press("ArrowDown");
      await p.getByRole("menuitemradio", { checked: true }).waitFor();
      await p.keyboard.press("ArrowDown");
      await p.keyboard.press("Escape");
      assert.equal(await select().getAttribute("aria-expanded"), "false");
      const materials = p.locator('nav a[href="#/quiet-luxury"]');
      assert.equal(await materials.count(), 0);
      assert.equal(await p.locator(".ql-proof").count(), 0);
      await choose("quiet-luxury");
      await materials.click();
      await p.waitForSelector(".ql-proof");
      await choose("base");
      await p.waitForURL("**/#/");
      assert.equal(await p.locator("[data-brand=quiet-luxury]").count(), 0);
      await choose("quiet-luxury");
      await materials.click();
      await snap("quiet");
      await p.getByLabel("Title in No brand").fill("Winter");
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
      await choose("base");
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
    await choose("base");
    assert.deepEqual(await root(), ["base", "light"]);
    await p.getByRole("button", { name: /^Appearance: / }).click();
    await p.getByRole("menuitemradio", { name: "Dark" }).click();
    await p.reload();
    await p.waitForSelector(".ready");
    assert.deepEqual(await root(), ["base", "dark"]);
    await p.getByTitle("Card menu").click();
    await choose("quiet-luxury");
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
