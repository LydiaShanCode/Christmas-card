import { preview } from "vite";
import { chromium } from "playwright";
import assert from "node:assert/strict";
import { seal, unseal } from "../shortLinks.js";
import { openStore } from "../server/database.js";
import { readFileSync } from "node:fs";
const fixture = JSON.parse(readFileSync("compatibility/cards.json"))["2-0"]
  .expected;
const photo =
  "data:image/jpeg;base64," +
  readFileSync("public/sealed-envelope.jpg").toString("base64");
const sample = {
  ...fixture,
  gift: "https://example.org/test-redeem",
  giftWin: false,
};
sample.pages[0].push({
  ...fixture.pages[0][0],
  kind: "Photo",
  photo,
  x: 600,
  y: 440,
  s: 0.5,
  rot: 0,
  framed: true,
  depth: 2,
});
const { body, fragment } = await seal(sample);
assert.deepEqual(await unseal(body, fragment), sample);
assert.equal(Buffer.from(body).includes("test-redeem"), false);
for (const { expected } of Object.values(
  JSON.parse(readFileSync("compatibility/cards.json")),
)) {
  const sealed = await seal(expected);
  assert.deepEqual(await unseal(sealed.body, sealed.fragment), expected);
}
const changed = body.slice();
changed[changed.length - 1] ^= 1;
await assert.rejects(unseal(changed, fragment));
const db = openStore(":memory:");
const expiry = db.write("test", body);
assert.equal(db.write("test", body), expiry);
const now = Date.now;
Date.now = () => expiry;
assert.equal(db.read("test"), undefined);
Date.now = now;
db.close();
const server = process.env.CHECK_PAGES ? null : await preview({ preview: { host: "127.0.0.1", port: 0 } });
const origin = server ? server.resolvedUrls.local[0] : "http://127.0.0.1:8793/";
const b = await chromium.launch({ args: ["--enable-unsafe-swiftshader"] });
try {
  const response = await fetch(origin + "api/cards", {
    method: "POST",
    headers: { "Content-Type": "application/octet-stream" },
    body,
  });
  assert.equal(response.status, 200);
  const saved = await response.json();
  const { id } = saved;
  const retry = await fetch(origin + "api/cards", {
    method: "POST", headers: { "Content-Type": "application/octet-stream" }, body,
  });
  assert.deepEqual(await retry.json(), saved);
  const link = origin + "c/" + id + "#" + fragment;
  assert.ok(link.length < 120);
  console.log(body.length, "encrypted bytes", link.length, "URL characters");
  const page = await b.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    reducedMotion: "reduce",
  });
  const errors = [];
  page.on("pageerror", (e) => {
    console.log(e.message);
    errors.push(e.message);
  });
  await page.route("**/api/cards?*", (route) => route.abort(), { times: 1 });
  await page.goto(link);
  await page.getByRole("button", { name: "Retry" }).click();
  await page.getByRole("button", { name: "Open card" }).waitFor();
  await page.reload();
  await page.getByRole("button", { name: "Open card" }).click();
  const downloadButton = page.getByRole("button", { name: "Save video" });
  // Finish the guided opening so the actions appear.
  await page.getByRole("button", { name: "Flip to see the back" }).click();
  await page.getByRole("button", { name: "Reveal gift card" }).press("Enter");
  await page.getByRole("button", { name: "Close gift" }).click();
  await downloadButton.waitFor();
  assert.equal(await page.getByRole("button", { name: "Create card" }).getAttribute("data-variant"), "secondary");
  const replay = page.getByRole("button", { name: "Replay", exact: true });
  await replay.click();
  await page.getByRole("button", { name: "Open card" }).waitFor();
  await downloadButton.waitFor();
  assert.deepEqual(await page.locator(".keepsake button").evaluateAll(buttons =>
    buttons.map(button => button.getAttribute("aria-label") || button.innerText)
  ), ["Replay", "Save video", "Create card"]);
  assert.equal(await downloadButton.getAttribute("data-variant"), "secondary");
  assert.equal(await page.locator(".keepsake small").count(), 0);
  assert.ok(await page.locator(".keepsake").evaluate(menu => {
    const style = getComputedStyle(menu);
    return style.backgroundImage.includes("url(") && style.boxShadow !== "none";
  }), "The mobile menu carries the Letterpress texture and relief");
  assert.ok(await page.locator(".keepsake button").evaluateAll(items =>
    items.every(button => {
      const style = getComputedStyle(button);
      return button.dataset.variant === "secondary" &&
        style.backgroundImage === "none" && style.boxShadow === "none" &&
        style.backgroundColor === "rgba(0, 0, 0, 0)";
    })
  ), "Resting actions share one surface");
  const actions = await page.locator(".keepsake").boundingBox();
  const card = await page.locator(".card.ready").boundingBox();
  assert.ok(actions.y > card.y + card.height && actions.y + actions.height <= 844);
  assert.ok(844 - actions.y - actions.height <= 25, "Mobile actions stay at the bottom");
  const buttons = await page.locator(".keepsake button").evaluateAll(items =>
    items.map(item => item.getBoundingClientRect().toJSON()));
  assert.equal(buttons[1].left - buttons[0].right, 12);
  assert.equal(buttons[2].left - buttons[1].right, 12);
  assert.ok(buttons.every(b => b.width === buttons[1].width && b.height >= 44));
  assert.ok(Math.abs(buttons[1].x + buttons[1].width / 2 - (card.x + card.width / 2)) < 1);
  assert.deepEqual(await page.locator(".keepsake button").allInnerTexts(), ["Replay", "Save video", "Create card"]);
  assert.ok(await replay.locator("svg.mobile-action").isVisible());
  assert.ok(Math.abs(actions.x + actions.width / 2 - 195) < 1);
  await page.screenshot({ path: "/tmp/short-open.jpg" });
  if (process.env.CHECK_VIDEO) {
    const download = page.waitForEvent("download", { timeout: 50000 });
    await page.getByRole("button", { name: "Save video" }).click();
    const file = await download;
    await file.saveAs("/tmp/short-" + file.suggestedFilename());
    console.log(file.suggestedFilename());
  }
  await page.getByRole("button", { name: "Create card" }).click();
  await page.locator(".editor-tools").waitFor();
  assert.equal(new URL(page.url()).pathname, "/");
  await page.goto(origin + "c/" + id);
  await page.reload();
  await page.getByRole("alert").waitFor();
  assert.equal(await page.locator(".editor-tools").count(), 0);
  assert.deepEqual(errors, []);
  console.log("Short links passed");
} finally {
  await b.close();
  await server?.close();
}
