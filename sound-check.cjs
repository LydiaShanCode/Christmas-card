const { chromium } = require("playwright");
const assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch();
  try {
    const p = await b.newPage();
    p.setDefaultTimeout(5000);
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("console", (m) => {
      if (m.text().includes("Audio unavailable")) errors.push(m.text());
    });
    await p.addInitScript(() => {
      window.peak = 0;
      const connect = AudioNode.prototype.connect;
      AudioNode.prototype.connect = function (dest, ...args) {
        if (dest === this.context.destination) {
          const meter = this.context.createAnalyser();
          meter.fftSize = 4096;
          connect.call(this, meter);
          const samples = new Float32Array(meter.fftSize);
          setInterval(() => {
            meter.getFloatTimeDomainData(samples);
            for (const x of samples)
              window.peak = Math.max(window.peak, Math.abs(x));
          }, 15);
        }
        return connect.call(this, dest, ...args);
      };
    });
    await p.goto(process.env.SITE || "http://localhost:5187");
    await p.waitForSelector(".card.ready");
    const click = (name) =>
      p.getByRole("button", { name, exact: true }).click();
    async function check(action, audible = true) {
      await p.waitForTimeout(300);
      await p.evaluate(() => (window.peak = 0));
      await action();
      await p.waitForTimeout(250);
      const peak = await p.evaluate(() => window.peak);
      console.log(peak.toFixed(4));
      assert.equal(peak > 0, audible);
      assert.ok(peak < 1);
    }
    await p.getByTitle("Material").click();
    await check(() => p.getByRole("menuitemradio", {name: "Metal"}).click());
    await check(() => click("Games"));
    await check(() => click("Back to tools"));
    await click("Sound");
    await check(() => click("Draw"), false);
    await check(() => click("Select"), false);
    await check(() => click("Sound"));
    await click("Draw");
    const card = p.locator(".card > canvas").first();
    await check(() => card.click({ position: { x: 60, y: 60 } }));
    await click("Select");
    await check(() => card.click({ position: { x: 120, y: 60 } }));
    await click("Send");
    await p.getByLabel("Your name").fill("Robin Lee");
    await click("Seal envelope");
    await check(async () => {
    await p.locator(".delivery").waitFor();
      await p.waitForTimeout(2050);
    });
    assert.deepEqual(errors, []);
    console.log("Audio checks passed");
  } finally {
    await b.close();
  }
})();
