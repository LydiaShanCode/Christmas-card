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
  for (let i = 0; i < 9000 && !run.won; i++) {
    const next = run.items.find((item) => !item.passed);
    if (
      next && next.x - deerX < paceAt(run.score) * 0.49 &&
      next.x > deerX &&
      run.lift === 0
    )
      jump(run);
    const before = run.score;
    assert.equal(advance(run, 1 / 120), !run.won);
    if (run.score > before) cleared.set(next.kind, next);
  }
  assert.equal(run.score, 15);
  assert.ok(run.won && run.finishX <= deerX);
  for(let n=1;n<=15;n++) assert.ok(paceAt(n)>paceAt(n-1));
  assert.equal(cleared.size, 8);
  assert.ok(paceAt(1) > paceAt(0) * 1.15);
  assert.ok(paceAt(15) > paceAt(0) * 2);
  for (let n = 1; n <= 15; n++) assert.ok(paceAt(n) - paceAt(n - 1) >= 18);
  assert.ok(paceAt(40) > paceAt(10));
  for (const obstacle of cleared.values()) {
    const collision = fresh();
    collision.items[0] = { ...obstacle, passed: false, x: deerX };
    assert.equal(advance(collision, 1 / 120), false);
  }
  const bounce = process.argv.includes("--bounce");
  const cookies = process.argv.includes("--cookies");
  if (bounce) {
    const {freshSnowball, advanceSnowball} = await import("./snowball.js");
    const state = freshSnowball();
    state.gifts = [{x:300, y:108}];
    state.x = 300;
    state.y = 130;
    for (let i=0;i<3;i++) advanceSnowball(state, 1/120);
    assert.equal(state.score, 1);
    assert.equal(state.gifts.length, 0);
    assert.ok(state.won);
    assert.equal(advanceSnowball(state,1/120),false);
    Object.assign(state,freshSnowball());
    assert.ok(state.vy < 0);
    state.y = 270;
    state.vy = 200;
    advanceSnowball(state, 1/120);
    assert.ok(state.vy < 0);
  }
  if (cookies) {
    const {freshCookies, advanceCookies} = await import("./cookies.js");
    const s = freshCookies();
    assert.deepEqual([...new Set(s.cookies.map(c=>c.y))].map(y=>s.cookies.filter(c=>c.y===y).length), [7,5,3,1]);
    assert.ok(advanceCookies(s,1/120));
    assert.equal(s.beam.y,164);
    assert.equal(s.score,1);
    Object.assign(s, freshCookies(), {cookies:[{x:300,y:100}], drop:0});

    assert.equal(advanceCookies(s,1/120), false);
    assert.equal(s.score,1);
    assert.ok(s.won);
    assert.equal(s.cookies.length,0);
    Object.assign(s,freshCookies());
    s.drops.push({x:300,y:280});
    assert.equal(advanceCookies(s,1/120),false);
  }
  const browser = await chromium.launch();
  try {
    const p = await browser.newPage({
      hasTouch: true,
      viewport: { width: 1280, height: 820 },
    });
    const errors = [];
    function watch(page) {
      page.setDefaultTimeout(12000);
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
      bounce ? "Snowball Bounce · back" : cookies ? "Cookie Invasion · back" : "Reindeer run · back",
    ).click();
    await p.waitForTimeout(400);
    const game = p.locator(".flight canvas");
    const del = button(p, "Delete");
    const restore = async () => {
      await game.waitFor({ state: "detached" });
      await p.keyboard.press("Control+z");
      await game.waitFor();
    };
    await p.setViewportSize({ width: 390, height: 844 });
    await del.tap();
    await restore();
    await game.click({force:true});
    await p.keyboard.press("Backspace");
    await restore();
    await button(p, "Games").click();
    await p.locator(".game-picker").waitFor();
    assert.equal(await p.getByRole("button", {name: /^Delete .* · (front|back)$/}).count(), 0);
    await button(p, "Back to tools").click();
    await p.setViewportSize({ width: 1280, height: 820 });
    await game.screenshot({
      path: bounce ? "/tmp/bounce.png" : cookies ? "/tmp/cookies.png" : "/tmp/flight.png",
    });
    assert.equal(await button(p, "Play again").count(), 0);
    await game.click({force:true});
    await button(p, "Resize top left").waitFor();
    await button(p, "Rotate layer").waitFor();
    await button(p, "Play game").click();
    await button(p, "Play again").waitFor();
    assert.equal(await del.count(), 0, "Game over should hide the delete button");
    const result = await p.locator(".flight-result > span").innerText();
    if (cookies) assert.match(result, /^Score [1-9]/);
    else assert.equal(result, "Score 1");
    await button(p, "Play again").click();
    await p.keyboard.press(cookies ? "ArrowLeft" : "Space");
    await button(p, "Play again").waitFor();
    assert.equal(await del.count(), 0, "Game over should hide the delete button");
    if (cookies) assert.match(await p.locator(".flight-result > span").innerText(), /^Score /);
    assert.equal(await p.locator(".selection, .art-tools").count(), 0);
    await p.locator('canvas[aria-label*="of card"]').click({position: {x: 9, y: 9}});
    await button(p, "Play game").waitFor({timeout: 3000});
    assert.equal(await p.locator(".flight-result").count(), 0);
    await button(p, "Send").click();
    await p.getByLabel("Your name").fill("Robin Lee");
    await button(p, "Seal envelope").click();
    await p.locator(".delivery").waitFor();
    await p.evaluate(()=>Object.defineProperty(navigator,"clipboard",{value:undefined}));
    await button(p, "Share card").click();
    const url = await p.getByLabel("Card link").inputValue();
    const q = await browser.newPage({
      hasTouch: true,
      viewport: { width: 390, height: 844 },
    });
    watch(q);
    await q.goto(url);
    await q.waitForSelector(".card.ready");
    await q.locator(".envelope button").click();
    await q.locator(".unwrapping").waitFor({state:"detached"});
    await q.waitForTimeout(900);
    await q.locator(".card > canvas[role=button]").tap({ position: { x: 15, y: 15 } });
    await q.locator(".flight canvas").waitFor();
    await q.waitForTimeout(600);
    assert.equal(await button(q, "Delete game").count(), 0);
    if (cookies) {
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
    if (cookies) assert.match(await q.locator(".flight-result > span").innerText(), /^Score /);
    assert.deepEqual(errors, []);
    console.log("Game, replay and recipient touch passed");
  } finally {
    await browser.close();
  }
})();
