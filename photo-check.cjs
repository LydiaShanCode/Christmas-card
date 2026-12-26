const { chromium } = require("playwright"),
  assert = require("node:assert/strict");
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
    const p = await b.newPage({
      viewport: { width: 900, height: 790 },
      reducedMotion: "reduce",
    });
    p.setDefaultTimeout(15000);
    const errors = [];
    p.on("pageerror", (e) => {
      errors.push(e.message);
      console.log(e.message);
    });
    p.on("console", (m) => {
      if (m.type() === "error") console.log(m.text().slice(0, 200));
    });
    await p.addInitScript(() =>
      Object.defineProperty(navigator, "clipboard", {
        value: { writeText: async (text) => (window.copied = text) },
      }),
    );
    await p.goto(process.env.SITE || "http://localhost:5187");
    const card = p.locator(".card.ready.pearl-gl");
    const click = (name) =>
      p.getByRole("button", { name, exact: true }).click();
    await card.waitFor();
    await p.evaluate(() => {
      const d = JSON.parse(localStorage.imprint);
      d.pages = [[], []];
      localStorage.imprint = JSON.stringify(d);
    });
    await p.reload();
    await card.waitFor();
    const chooser = p.waitForEvent("filechooser");
    await click("Upload photo");
    await (await chooser).setFiles("tools/typewriter.png");
    await p.waitForFunction(() =>
      JSON.parse(localStorage.imprint).pages[0].some((o) => o.kind === "Photo"),
    );
    await p.keyboard.press("Escape");
    for (const m of ["Cardstock", "Metal", "Pearl", "Vellum"]) {
      if (m !== "Cardstock") {
        await p.getByTitle("Material").click();
        await p.getByRole("menuitemradio", { name: m }).click();
      }
      await card.waitFor();
      await p.waitForTimeout(450);
      await card.screenshot({ path: "/tmp/photo-" + m + ".png" });
      console.log(m);
    }
    const print = p.getByRole("button", { name: "Replace photo" });
    const bounds = await card.boundingBox();
    const frame = print.locator("span");
    assert.ok(await print.evaluate(el => el.offsetWidth===el.parentElement.offsetWidth && el.offsetHeight===el.parentElement.offsetHeight));
    await p.screenshot({path:"/tmp/stack.png"});
    const before = await frame.boundingBox();
    await p.mouse.move(bounds.x+bounds.width*1.05,bounds.y+bounds.height*.35);
    await p.waitForTimeout(450);
    await p.screenshot({path:"/tmp/peek.png"});
    assert.ok((await frame.boundingBox()).x > before.x);
    const swap = p.waitForEvent("filechooser");
    await p.mouse.down();
    await p.mouse.up();
    await (await swap).setFiles("tools/console.png");
    await p.waitForFunction(() => document.querySelector(".instant-print:enabled"));
    assert.equal(await p.evaluate(()=> JSON.parse(localStorage.imprint).pages[0].length),1);
    await p.reload();
    await card.waitFor();
    await click("Send");
    await p.getByLabel("Your name").fill("Robin Lee");
    await click("Seal envelope");
    await p.locator(".delivery").waitFor();
    await p.locator(".delivery").waitFor();
    await click("Share card");
    const url = await p.evaluate(() => window.copied);
    assert.ok(url.includes("#card="));
    await p.goto("about:blank");
    await p.goto(url);
    await click("Open card");
    await card.waitFor();
    await card.screenshot({ path: "/tmp/photo-recipient.png" });
    assert.deepEqual(errors, []);
    console.log("recipient", url.length);
  } finally {
    await b.close();
  }
})();
