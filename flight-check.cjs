const { chromium } = require("playwright");
const assert = require("node:assert/strict");
(async () => {
  const { fresh, advance } = await import("./flight-physics.js");
  const run = fresh();
  for (let i = 0; i < 275; i++) {
    if (i % 81 === 0) run.speed = -220;
    assert.ok(advance(run, 1 / 120));
  }
  assert.equal(run.score, 1);
  assert.equal(fresh().score, 0);
  const collision = fresh();
  collision.gates[0].x = 106;
  collision.y = 45;
  assert.equal(advance(collision, 1 / 120), false);
  const browser = await chromium.launch();
  try {
    const p = await browser.newPage({
      hasTouch: true,
      viewport: { width: 1280, height: 820 },
    });
    const errors = [];
    function watch(page) {
      page.setDefaultTimeout(5000);
      page.on("pageerror", (e) => errors.push(e.message));
    }
    watch(p);
    const button = (page, name) =>
      page.getByRole("button", { name, exact: true });
    await p.goto(process.env.SITE || "http://localhost:5187");
    await p.waitForSelector(".card.ready");
    await button(p, "Decorate").click();
    await button(p, "Game on back").click();
    await p.waitForTimeout(400);
    const game = p.locator(".flight canvas");
    await game.screenshot({ path: "/tmp/flight.png" });
    assert.equal(await button(p, "Play again").count(), 0);
    await game.tap();
    await button(p, "Play again").waitFor();
    assert.equal(
      await p.locator(".flight-result > span").innerText(),
      "Score 0",
    );
    await button(p, "Play again").click();
    await p.keyboard.press("Space");
    await button(p, "Play again").waitFor();
    await button(p, "Share").click();
    await button(p, "Insert card").click();
    await p.getByLabel("Your initials").fill("LS");
    await button(p, "Stamp seal").click();
    await button(p, "Copy card link").click();
    const url = await p.getByLabel("Card link").inputValue();
    const q = await browser.newPage({
      hasTouch: true,
      viewport: { width: 390, height: 844 },
    });
    watch(q);
    await q.goto(url);
    await q.waitForSelector(".card.ready");
    for (let i = 0; i < 3; i++) await q.locator(".envelope button").click();
    await q.waitForTimeout(900);
    await q.locator(".card > canvas").tap({ position: { x: 15, y: 15 } });
    await q.locator(".flight canvas").waitFor();
    await q.waitForTimeout(600);
    await q.locator(".flight canvas").tap();
    await button(q, "Play again").waitFor();
    assert.deepEqual(errors, []);
    console.log("Game, replay and recipient touch passed");
  } finally {
    await browser.close();
  }
})();
