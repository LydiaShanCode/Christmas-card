import assert from "node:assert/strict";
import { chromium } from "playwright";
import { preview } from "vite";
import { readCard } from "../sharedCard.js";

const server = await preview({ preview: { host: "127.0.0.1", port: 0 } });
const browser = await chromium.launch({
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({
    viewport: { width: 390, height: 844 },
    reducedMotion: "reduce",
    permissions: ["clipboard-read", "clipboard-write"],
  });
  const click = (name) => p.getByRole("button", { name, exact: true }).click();
  const ready = async (name) => {
    await p.locator(".draft-title").filter({ hasText: name }).waitFor();
    await p.waitForSelector(".card.ready");
  };
  const errors = [];
  p.on("pageerror", (e) => {
    console.log(e.stack);
    errors.push(e.message);
  });
  await p.goto(server.resolvedUrls.local[0]);
  await p.waitForSelector(".card.ready");
  assert.equal(await p.locator(".material-trigger").getAttribute("aria-label"), "Material: Embroidered cardstock");
  assert.equal(await p.locator(".pile").count(), 0);
  await click("Send");
  await p.getByLabel("Your name").fill("Robin Lee");
  await click("Seal envelope");
  await click("Copy link");
  await p.getByText("Link copied").waitFor();
  await click("Back");
  await click("My cards");
  await p.waitForSelector(".pile .ghost-card");
  await click("Manage cards");
  await click("Rename Untitled card");
  await p.fill("dialog input", "Hanna");
  await click("Rename");
  await click("Duplicate design of Hanna");
  await p.fill("dialog input", "Sarah");
  await click("Duplicate");
  await ready("Sarah");
  await p.reload();
  await ready("Sarah");
  await click("Send");
  await p.getByLabel("Your name").fill("Robin Lee");
  await click("Seal envelope");
  await click("Copy link");
  await p.getByText("Link copied").waitFor();
  const link = await p.evaluate(() => navigator.clipboard.readText());
  assert.equal(new URL(link).pathname, "/open");
  assert.ok(new URL(link).hash.startsWith("#card="));
  const doc = readCard(new URL(link).hash);
  assert.equal(doc.m, 7);
  assert.equal(doc.embroidered, true);
  assert.ok(doc.pages.flat().some((o) => o.kind === "Stag"));
  assert.ok(doc.pages.flat().every((o) => !o.text && !o.photo && !o.pts));
  assert.ok(!JSON.stringify(doc).includes("Sarah"));
  await p.reload();
  await ready("Sarah");
  const box = await p.locator(".card.ready").boundingBox();
  await p.mouse.click(box.x + box.width / 2, box.y + box.height * 0.4);
  await click("Delete");
  await p.reload();
  await ready("Sarah");
  await click("My cards");
  await click("Manage cards");
  await p.getByText("Edited since last link").waitFor();
  await p.locator(".draft-open").filter({ hasText: "Hanna" }).click();
  await ready("Hanna");
  await p.setViewportSize({ width: 1280, height: 800 });
  await p.locator(".pile").hover();
  await p.waitForSelector(".pile-grid");
  assert.equal(
    await p.locator(".pile-grid small").first().innerText(),
    "Sarah",
  );
  await click("Manage cards");
  await p
    .locator(".draft")
    .filter({ hasText: "Sarah" })
    .getByText("Copy last link")
    .click();
  await p.getByText("Copied", { exact: true }).waitFor();
  assert.equal(await p.evaluate(() => navigator.clipboard.readText()), link);
  await click("Delete Sarah");
  await click("Delete");
  await p.locator(".draft").nth(1).waitFor({ state: "detached" });
  await click("New card");
  await p.fill("dialog input", "Blank");
  await click("Create card");
  await ready("Blank");
  assert.equal(await p.locator(".material-trigger").getAttribute("aria-label"), "Material: Embroidered cardstock");
  await click("My cards");
  await click("Manage cards");
  await click("Delete Blank");
  await click("Delete");
  await ready("Hanna");
  await p.setViewportSize({ width: 390, height: 844 });
  const undo = p.getByRole("button", { name: "Undo", exact: true });
  const redo = p.getByRole("button", { name: "Redo", exact: true });
  const stock = p.locator(".material-trigger");
  assert.equal(await stock.getAttribute("aria-label"), "Material: Embroidered cardstock");
  await stock.click();
  assert.equal(await p.getByRole("menuitemradio", { name: "Pearl", exact: true }).count(), 0);
  await p.getByRole("menuitemradio", { name: "Carved pearl", exact: true }).click();
  await p.waitForSelector(".card.ready.pearl");
  await stock.click();
  await p.getByRole("menuitemradio", { name: "Scalloped cardstock" }).click();
  await p.waitForSelector(".card.ready.cardstock");
  assert.ok(await redo.isDisabled());
  await undo.click();
  assert.equal(await stock.getAttribute("aria-label"), "Material: Carved pearl");
  await redo.click();
  await p.waitForSelector(".card.ready.cardstock");
  assert.equal(await stock.getAttribute("aria-label"), "Material: Scalloped cardstock");
  assert.ok(await redo.isDisabled());
  await click("Send");
  await p.getByLabel("Your name").fill("Robin Lee");
  await click("Seal envelope");
  await click("Copy link");
  await p.getByText("Link copied").waitFor();
  const scalloped = await p.evaluate(() => navigator.clipboard.readText());
  assert.equal(readCard(new URL(scalloped).hash).scalloped, true);
  assert.deepEqual(errors, []);
  console.log("Draft collection and share snapshots passed");
} finally {
  await browser.close();
  await server.close();
}
