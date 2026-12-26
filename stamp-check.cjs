const { chromium } = require("playwright");
const assert = require("node:assert/strict");
(async () => {
  const browser = await chromium.launch({
    args: [
      "--enable-unsafe-swiftshader",
      "--use-angle=swiftshader",
      "--enable-webgl",
      "--ignore-gpu-blocklist",
    ],
  });
  try {
    const p = await browser.newPage({
      viewport: { width: 1100, height: 900 },
      deviceScaleFactor: 2,
    });
    p.setDefaultTimeout(16000);
    p.on("pageerror", (e) => console.log(e.message));
    await p.addInitScript(() => {
      const get = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (type, options) {
        return get.call(
          this,
          type,
          type === "webgl2"
            ? { ...options, preserveDrawingBuffer: true }
            : options,
        );
      };
    });
    await p.goto(process.env.SITE || "http://localhost:5187");
    await p.waitForSelector(".card.ready");
    const now = new Date("2026-12-18T15:00:00Z");
    await p.clock.install({ time: now });
    await p.clock.pauseAt(new Date(+now + 10000));
    await p.getByRole("button", { name: "Send" }).evaluate(el=>el.click());
    await p.clock.fastForward(880);
    await p.waitForSelector(".packing");
    await p.clock.fastForward(1240);
    await p.getByLabel("Your name").fill("Robin Lee");
    await p.clock.fastForward(710);
    await p.getByRole("button", { name: "Seal envelope" }).evaluate(el=>el.click());
    await p.waitForFunction(
      () => document.querySelector(".stamp-tool canvas")?.width >= 480,
      null,
      { polling: 100 },
    );
    await p.waitForSelector(".stamp-ready");
    const frames = await p.evaluate(() => {
      const el = document.querySelector(".stamp-ready"),
        c = el.querySelector("canvas"),
        rect = c.getBoundingClientRect(),
        wax = document.querySelector(".seal").getBoundingClientRect();
      return {
        samples: [],
        delta: Math.hypot(
          rect.x + rect.width / 2 - wax.x - wax.width / 2,
          rect.y + rect.height / 2 - wax.y - wax.height / 2,
        ),
      };
    });
    for (const step of [222, 444, 455]) {
      await p.clock.fastForward(step);
      frames.samples.push(
        await p.locator(".stamp-ready canvas").evaluate((c) => c.toDataURL()),
      );
    }
    await p.clock.resume();
    console.log(
      frames.delta,
      frames.samples.map((x) => x.length),
    );
    frames.samples.forEach((s, i) =>
      require("fs").writeFileSync(
        "/tmp/stamp-" + i + ".png",
        Buffer.from(s.split(",")[1], "base64"),
      ),
    );
    assert.ok(frames.delta < 1);
    assert.equal(new Set(frames.samples).size, 3);
    await p.waitForSelector(".delivery");
  } finally {
    await browser.close();
  }
})();
