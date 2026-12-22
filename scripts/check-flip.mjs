import { createServer } from "vite";
import { chromium } from "playwright";
const s = await createServer({ server: { host: "127.0.0.1", port: 0 } });
await s.listen();
const b = await chromium.launch({ args: ["--enable-unsafe-swiftshader"] });
try {
  const p = await b.newPage({
    viewport: { width: 390, height: 800 },
    hasTouch: true,
    deviceScaleFactor: 2,
  });
  p.setDefaultTimeout(15000);
  await p.goto(s.resolvedUrls.local[0]);
  await p.waitForSelector(".card.ready.pearl-gl");
  const names = [
    "Scalloped cardstock",
    "Cardstock",
    "Metal",
    "Carved pearl",
    "Vellum",
    "Embroidered cardstock",
  ];
  for (const [i, name] of names.entries()) {
    if (i) {
      await p.locator(".material-trigger").tap();
      await p.getByRole("menuitemradio", { name, exact: true }).tap();
      await p.waitForSelector(".card.ready.pearl-gl");
    }
    await p.waitForTimeout(450);
    const worst = await p.evaluate(async (lace) => {
      // Step the turn at reproducible angles and read the rendered pixels before compositing.
      const card = document.querySelector(".card.ready");
      let cb,
        orig = requestAnimationFrame;
      window.requestAnimationFrame = (fn) =>
        fn.name === "tick" ? ((cb = fn), 0) : orig(fn);
      const btn = card.querySelector("canvas[role=button]");
      let worst = 0;
      for (let flip = 0; flip < 2; flip++) {
        cb = null;
        btn.dispatchEvent(
          new KeyboardEvent("keydown", { key: "Enter", bubbles: true }),
        );
        if (!cb) throw Error("no callback");
        cb(0);
        const metal =
          card.classList.contains("metal") || card.classList.contains("pearl");
        // Wider angles expose the lace perforations on purpose.
        const steps = lace ? 2 : 5;
        for (let step = -steps; step <= steps; step++) {
          const dt = step * 0.01;
          cb(
            (metal ? 0.56 + dt : 0.5 + dt) *
              (metal ? 1040 : card.classList.contains("vellum") ? 780 : 680),
          );
          const canvas = card.querySelector(".pearl-surface");
          const gl = canvas.getContext("webgl2");
          const w = canvas.width,
            h = canvas.height,
            pixels = new Uint8Array(w * 4);
          let gaps = 0;
          for (const y of [0.35, 0.45, 0.5, 0.55, 0.65]) {
            gl.readPixels(
              0,
              Math.floor(y * h),
              w,
              1,
              gl.RGBA,
              gl.UNSIGNED_BYTE,
              pixels,
            );
            let row = "";
            for (let j = 3; j < pixels.length; j += 4)
              row += pixels[j] > 35 ? "X" : " ";
            if (!row.includes("X")) throw Error("blank");
            if (row.trim().includes(" ")) gaps++;
          }
          worst = Math.max(worst, gaps);
        }
        cb(1100);
        await new Promise((r) => orig(r));
      }
      window.requestAnimationFrame = orig;
      return worst;
    }, name === "Embroidered cardstock");
    // Lace has intentional perforations. An actual slit crosses several scanlines.
    if (worst > (name === "Embroidered cardstock" ? 2 : 0))
      throw Error(name + " has a split edge across " + worst + " samples");
    console.log(name, "passed");
  }
} finally {
  await b.close();
  await s.close();
}
