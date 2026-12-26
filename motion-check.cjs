const selectArtwork = require("./select-artwork.cjs");
const { chromium } = require("playwright");
const assert = require("node:assert/strict");
(async () => {
  const browser = await chromium.launch();
  try {
    const p = await browser.newPage({ viewport: { width: 1360, height: 850 } });
    p.setDefaultTimeout(8000);
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    await p.goto(process.env.SITE || "http://localhost:5187");
    await p.waitForSelector(".card.ready");
    const button = (name) => p.getByRole("button", { name, exact: true });
    const choose = async (from, to) => {
      await button(from).click();
      await p.getByRole("menuitemradio", { name: to, exact: true }).click();
    };
    const pixels = () =>
      p
        .locator(".card > canvas")
        .first()
        .evaluate((c) => {
          const data = c
            .getContext("2d")
            .getImageData(0, 0, c.width, c.height).data;
          let hash = 0;
          for (let i = 0; i < data.length; i += 68)
            hash = (hash * 31 + data[i]) | 0;
          return hash;
        });
    await p.getByTitle("Material").click();
    await p.getByRole("menuitemradio", { name: "Metal" }).click();
    await button("Draw").click();
    assert.equal(await button("Animation: Auto").count(), 0);
    for (const y of [520, 540]) {
      await p.mouse.move(440, y);
      await p.mouse.down();
      await p.mouse.move(630, y - 35, { steps: 14 });
      await p.mouse.up();
    }
    assert.equal(await button("Animate").count(), 0);
    assert.equal(await button("Pan").count(), 0);
    await selectArtwork(p, "Merry Christmas");
    await button("Text effects and actions").click();
    await choose("Animation: Auto", "Write on");
    const final = await pixels();
    await button("Replay").click();
    await button("Stop").waitFor();
    assert.notEqual(await pixels(), final);
    await button("Replay").waitFor();
    assert.equal(await pixels(), final);
    await p.reload();
    await p.waitForSelector(".card.ready");
    await button("Send").click();
    await p.getByLabel("Your name").fill("Robin Lee");
    await button("Seal envelope").click();
    await p.waitForTimeout(3700);
    assert.equal(await pixels(), final);
    await p.locator(".delivery").waitFor();
    await p.evaluate(()=>Object.defineProperty(navigator,"clipboard",{value:undefined}));
    await p.locator(".delivery").waitFor();
    await button("Share card").click();
    const url = await p.inputValue("[readonly]");
    await p.goto("about:blank");
    await p.goto(url);
    await p.waitForSelector(".card.ready");
    await p.locator(".envelope button").click();
    await p.locator(".unwrapping").waitFor({state:"detached"});
    await p.waitForTimeout(3700);
    assert.equal(await pixels(), final);
    await p.emulateMedia({ reducedMotion: "reduce" });
    await p.setViewportSize({ width: 390, height: 844 });
    await p.reload();
    await p.waitForSelector(".card.ready");
    await p.locator(".envelope button").click();
    await p.locator(".unwrapping").waitFor({state:"detached"});
    await p.waitForTimeout(300);
    assert.equal(await pixels(), final);
    assert.equal(await p.locator("header,nav,footer").count(), 0);
    assert.deepEqual(errors, []);
    console.log(
      "Animation, final pixels, preview and recipient playback passed",
    );
  } finally {
    await browser.close();
  }
})();
