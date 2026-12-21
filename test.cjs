const { chromium } = require("playwright");
(async () => {
  const b = await chromium.launch(),
    p = await b.newPage({ viewport: { width: 1360, height: 850 } });
  p.on("pageerror", console.error);
  await p.goto("http://localhost:5187");
  await p.waitForTimeout(1300);
  await p.screenshot({ path: "/tmp/studio.jpg" });
  await p.setViewportSize({ width: 390, height: 844 });
  await p.screenshot({ path: "/tmp/mobile.jpg" });
  await flow(p, b);
  await b.close();
})();
async function flow(p, b) {
  p.setDefaultTimeout(3500);
  await p.setViewportSize({ width: 1360, height: 850 });
  await p.locator(".card.ready > canvas").click({ position: { x: 65, y: 62 } });
  await p.waitForSelector('.card > canvas[aria-label^="Back"]');
  await p
    .locator(".card")
    .evaluate((el) => Promise.all(el.getAnimations().map((a) => a.finished)));
  await p.click("[title=Draw]");
  await p.mouse.move(500, 400);
  await p.mouse.down();
  await p.mouse.move(700, 500, { steps: 8 });
  await p.mouse.up();
  await p.keyboard.press("Control+z");
  await p.keyboard.press("Control+Shift+z");
  await p.getByTitle("Material").click();
  await p.getByRole("menuitemradio", { name: "Metal" }).click();
  await p.reload();
  await p.locator(".card.ready > canvas").click({ position: { x: 65, y: 62 } });
  await p.waitForSelector('.card > canvas[aria-label^="Back"]');
  await p
    .locator(".card")
    .evaluate((el) => Promise.all(el.getAnimations().map((a) => a.finished)));
  console.log(
    await p.evaluate(
      async () => {
        const cards = await new Promise((resolve) => {
          const request = indexedDB.open("imprint-cards");
          request.onsuccess = () => {
            const db = request.result;
            const all = db.transaction("cards").objectStore("cards").getAll();
            all.onsuccess = () => resolve(all.result);
            db.close();
          };
        });
        return cards[0].doc.pages[1][0].pts.length;
      },
    ),
  );
  await p.click("[title=Card]");
  await p.fill("[placeholder=Recipient]", "Sam");
  await p.click("[aria-label=Share]");
  await p.getByRole("button", { name: "Insert card" }).click();
  await p.getByLabel("Your initials").fill("LS");
  await p.getByRole("button", { name: "Stamp seal" }).click();
  await p.locator(".delivery").waitFor();
  await p.click("text=Copy card link");
  let url = await p.inputValue("[readonly]"),
    q = await b.newPage();
  q.setDefaultTimeout(4000);
  await q.goto(url);
  console.log(await q.innerText(".envelope"));
  await q.locator(".envelope button").click();
    await q.locator(".unwrapping").waitFor({state:"detached"});
  await q.locator(".card.ready > canvas").click({ position: { x: 65, y: 62 } });
  await q.waitForSelector('.card > canvas[aria-label^="Back"]');
  console.log("opened");
}
