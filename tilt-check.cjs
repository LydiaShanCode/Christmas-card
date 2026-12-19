const { chromium } = require("playwright");
const assert = require("node:assert/strict");
(async () => {
  const gpu = process.argv.includes("--webgl");
  const browser = await chromium.launch({
    args: gpu
      ? [
          "--enable-unsafe-swiftshader",
          "--use-angle=swiftshader",
          "--enable-webgl",
          "--ignore-gpu-blocklist",
        ]
      : [],
  });
  try {
    const p = await browser.newPage({
      viewport: { width: 390, height: 844 },
      hasTouch: true,
      isMobile: true,
    });
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.setDefaultTimeout(gpu ? 20000 : 6500);
    // Keep the test frame readable after compositing without requiring a
    // preserved drawing buffer on phones in production.
    await p.addInitScript(() => {
      const getContext = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (type, options) {
        return getContext.call(
          this,
          type,
          type === "webgl2"
            ? { ...options, preserveDrawingBuffer: true }
            : options,
        );
      };
      window.permission = "granted";
      window.requests = 0;
      DeviceOrientationEvent.requestPermission = async () => {
        window.requests++;
        return window.permission;
      };
    });
    await p.goto(process.env.SITE || "http://localhost:5187");
    const button = (name) => p.getByRole("button", { name, exact: true });
    const card = p.locator(".card");
    const signature = () =>
      card
        .locator("canvas")
        .first()
        .evaluate((c) => {
          if (c.parentElement.classList.contains("pearl-gl")) {
            const mesh = c.parentElement.querySelector(".pearl-surface");
            c = document.createElement("canvas");
            c.width = mesh.width;
            c.height = mesh.height;
            c.getContext("2d").drawImage(mesh, 0, 0);
          }
          const pix = c
            .getContext("2d")
            .getImageData(0, 0, c.width, c.height).data;
          let hash = 0;
          for (let i = 0; i < pix.length; i += 116)
            hash = Math.imul(hash ^ pix[i], 16777619);
          return hash;
        });
    const send = async (beta, gamma) => {
      await p.evaluate(
        ([beta, gamma]) =>
          window.dispatchEvent(
            new DeviceOrientationEvent("deviceorientation", {
              alpha: 0,
              beta,
              gamma,
            }),
          ),
        [beta, gamma],
      );
      await p.waitForTimeout(95);
    };
    await p.getByTitle("Material").click();
    const material = process.argv[2] || "Metal";
    await p.getByRole("menuitemradio", { name: material }).click();
    await p.waitForSelector(
      ".material-picker [aria-label='Material: " + material + "']",
    );
    if (gpu) await p.waitForSelector(".pearl-gl");
    if (material === "Pearl") {
      await p.setViewportSize({ width: 1440, height: 960 });
      await card.screenshot({ path: "/tmp/pearl-final.png" });
      await p.setViewportSize({ width: 390, height: 844 });
    }
    await p.getByTitle("Material").tap();
    const initial = await signature();
    await send(33, 9);
    assert.equal(initial, await signature());
    assert.equal(await p.evaluate(() => window.requests), 0);
    const sensor = p.getByRole("menuitemcheckbox", { name: "Device tilt" });
    await sensor.tap();
    await sensor.waitFor({ state: "hidden" });
    await button("Share").tap();
    await p.locator(".unwrapping").waitFor({ state: "detached" });
    await send(43, 4);
    assert.equal(initial, await signature(), "First reading must calibrate");
    await send(43, 4.1);
    assert.equal(initial, await signature(), "Sensor jitter should be ignored");
    await send(43, 22);
    const tilted = await signature();
    assert.notEqual(initial, tilted);
    await send(62, 22);
    assert.notEqual(tilted, await signature());
    await p.screenshot({ path: "/tmp/tilt-preview.png" });
    await button("Back").tap();
    await button("Draw").tap();
    const frozen = await signature();
    await send(15, 0);
    assert.equal(frozen, await signature(), "Lighting changed during drawing");
    await button("Select").tap();
    await p.getByTitle("Material").tap();
    await sensor.tap();
    await send(15, -18);
    assert.equal(initial, await signature());
    await p.evaluate(() => (window.permission = "denied"));
    await p.getByTitle("Material").tap();
    await sensor.tap();
    await p.getByRole("status").waitFor();
    await send(24, -22);
    assert.equal(initial, await signature());
    assert.deepEqual(errors, []);
    console.log(
      "Device tilt, calibration, drawing freeze and permissions passed",
    );
  } finally {
    await browser.close();
  }
})();
