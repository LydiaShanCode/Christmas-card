const { chromium } = require("playwright");
const assert = require("node:assert/strict");
(async () => {
  const { fresh, advance, jump, deerX, paceAt } = await import("./flight-physics.js");
  const run = fresh();
  jump(run);
  advance(run, 1 / 120);
  const speed = run.speed;
  jump(run);
  assert.equal(run.speed, speed);
  const cleared = new Map();
  for (let i = 0; i < 9000 && run.score < 40; i++) {
    const next = run.items.find((item) => !item.passed);
    if (
      next.x - deerX < paceAt(run.score) * 0.49 &&
      next.x > deerX &&
      run.lift === 0
    )
      jump(run);
    const before = run.score;
    assert.ok(advance(run, 1 / 120));
    if (run.score > before) cleared.set(next.kind, next);
  }
  assert.equal(run.score, 40);
  assert.equal(cleared.size, 8);
  assert.ok(paceAt(10) > paceAt(0) * 1.4);
  assert.ok(paceAt(40) > paceAt(10));
  for (const obstacle of cleared.values()) {
    const collision = fresh();
    collision.items[0] = { ...obstacle, passed: false, x: deerX };
    assert.equal(advance(collision, 1 / 120), false);
  }
  const bounce = process.argv.includes("--bounce");
  const stocking = process.argv.includes("--stocking");
  if (bounce) {
    const {freshSnowball, advanceSnowball} = await import("./snowball.js");
    const state = freshSnowball();
    state.gifts = [{x:300, y:108}];
    state.x = 300;
    state.y = 130;
    for (let i=0;i<3;i++) advanceSnowball(state, 1/120);
    assert.equal(state.score, 1);
    assert.equal(state.gifts.length, 27);
    assert.ok(state.vy < 0);
    state.y = 270;
    state.vy = 200;
    advanceSnowball(state, 1/120);
    assert.ok(state.vy < 0);
  }
  if (stocking) {
    const { freshStocking, advanceStocking, steer, directions } =
      await import("./stocking.js");
    const g = freshStocking();
    steer(g, directions.ArrowLeft);
    for (let i = 0; i < 5; i++) assert.ok(advanceStocking(g, 0.26));
    assert.equal(g.score, 1);
    assert.equal(g.trail.length, 6);
    for (const d of ["ArrowUp", "ArrowLeft", "ArrowDown"])
      steer(g, directions[d]);
    assert.ok(advanceStocking(g, 0.26));
    assert.ok(advanceStocking(g, 0.26));
    steer(g, directions.ArrowDown);
    assert.equal(advanceStocking(g, 0.26), false);
  }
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
    for (const width of [320, 390, 1280]) {
      await p.setViewportSize({ width, height: 820 });
      const bar = await p.locator(".editor-tools").boundingBox();
      assert.ok(bar.x >= 0 && bar.x + bar.width <= width);
    }
    await button(p, "Decorate").click();
    await button(p, "Back to tools").click();
    assert.equal(await p.locator(".game-picker").count(), 0);
    await button(p, "Games").click();
    await button(
      p,
      bounce ? "Snowball Bounce · back" : stocking ? "Stocking · back" : "Reindeer run · back",
    ).click();
    await p.waitForTimeout(400);
    const game = p.locator(".flight canvas");
    const del = button(p, "Delete game");
    const restore = async () => {
      await game.waitFor({ state: "detached" });
      await p.keyboard.press("Control+z");
      await game.waitFor();
    };
    await p.setViewportSize({ width: 390, height: 844 });
    await del.tap();
    await restore();
    await game.focus();
    await p.keyboard.press("Backspace");
    await restore();
    await button(p, "Games").click();
    await button(
      p,
      bounce ? "Delete Snowball Bounce · back" : stocking ? "Delete Stocking · back" : "Delete Reindeer run · back",
    ).click();
    await restore();
    await p.setViewportSize({ width: 1280, height: 820 });
    await game.screenshot({
      path: bounce ? "/tmp/bounce.png" : stocking ? "/tmp/stocking.png" : "/tmp/flight.png",
    });
    assert.equal(await button(p, "Play again").count(), 0);
    await game.tap();
    await button(p, "Play again").waitFor();
    assert.equal(await del.count(), 0, "Game over should hide the delete button");
    const result = await p.locator(".flight-result > span").innerText();
    if (stocking) assert.match(result, /^Score [1-9]/);
    else assert.equal(result, "Score 1");
    await button(p, "Play again").click();
    await p.keyboard.press(stocking ? "ArrowUp" : "Space");
    await button(p, "Play again").waitFor();
    assert.equal(await del.count(), 0, "Game over should hide the delete button");
    if (stocking)
      assert.equal(
        await p.locator(".flight-result > span").innerText(),
        "Score 0",
      );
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
    assert.equal(await button(q, "Delete game").count(), 0);
    if (stocking) {
      const b = await q.locator(".flight canvas").boundingBox();
      const cdp = await q.context().newCDPSession(q);
      for (const [type, y] of [
        ["touchStart", 0.6],
        ["touchMove", 0.2],
        ["touchEnd", 0],
      ])
        await cdp.send("Input.dispatchTouchEvent", {
          type,
          touchPoints: y
            ? [{ x: b.x + b.width / 2, y: b.y + b.height * y }]
            : [],
        });
    } else await q.locator(".flight canvas").tap();
    await button(q, "Play again").waitFor();
    if (stocking)
      assert.equal(
        await q.locator(".flight-result > span").innerText(),
        "Score 0",
      );
    assert.deepEqual(errors, []);
    console.log("Game, replay and recipient touch passed");
  } finally {
    await browser.close();
  }
})();
