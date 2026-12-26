// Name the sender, seal with their initials, then open the link as the recipient.
import { chromium, devices } from "playwright";
import assert from "node:assert/strict";
import { cleanName, initials, withSender } from "../sender.js";
import { previewFor } from "../linkPreview.js";

assert.deepEqual(["Lydia", " lydia  shan ", "Mom & Dad", "Mary Ann O'Neil", "", "李雷"].map(initials),
  ["L", "LS", "MD", "MO", "", "李"]);
assert.equal(cleanName('<b>"Visit evil.com/x"</b>'), "bVisit evilcomxb");
const preview = (from) => previewFor(new URL(withSender("https://example.org/c/id#key", from)));
assert.deepEqual(preview("Lydia Shan"), { title: "Lydia Shan sent you a card", seal: "LS" });
assert.deepEqual(preview("Élodie"), { title: "Élodie sent you a card", seal: "E" });
assert.deepEqual(preview("李雷"), { title: "李雷 sent you a card", seal: null });
assert.deepEqual(preview(""), { title: null, seal: null });
assert.equal(withSender("https://example.org/c/id#key", "Lydia"), "https://example.org/c/id?from=Lydia#key");

const site = process.env.SITE || "http://localhost:5187/";
const browser = await chromium.launch();
async function send(name, seal) {
  const context = await browser.newContext({ ...devices["iPhone 13"] });
  const page = await context.newPage();
  page.setDefaultTimeout(12000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.addInitScript(() =>
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText: async (text) => (window.copied = text) },
    }));
  const click = (label) => page.getByRole("button", { name: label, exact: true }).click();
  await page.goto(site);
  await page.waitForSelector(".card.ready");
  await click("Send");
  const field = page.getByLabel("Your name");
  await field.waitFor();
  assert.equal(await page.locator(".pocket .seal").count(), 0, "No wax before the name");
  assert.equal(await field.getAttribute("placeholder"), "Your name");
  assert.ok(await field.evaluate((el) => parseFloat(getComputedStyle(el).fontSize) >= 16));
  const button = page.locator(".sender-step button");
  assert.equal(await button.isVisible(), false, "Wait for a name");
  await field.press("Enter");
  assert.ok(await field.isVisible(), "An empty name can't be sealed");
  await field.pressSequentially(name.slice(0, 2), { delay: 60 });
  assert.equal(await button.isVisible(), false, "Wait for typing to finish");
  await field.fill(name);
  await button.waitFor();
  await field.fill("");
  await button.waitFor({ state: "hidden" });
  await field.fill(name);
  await button.waitFor();
  // Leave room for the keyboard on a phone.
  const full = page.viewportSize();
  await page.setViewportSize({ width: 390, height: 330 });
  await page.waitForTimeout(700);
  const box = await button.boundingBox();
  assert.ok(box.y + box.height <= 330, "Button hidden by the keyboard");
  if (process.env.SHOT && seal === "LS") await page.screenshot({ path: process.env.SHOT + "-keyboard.png" });
  await page.setViewportSize(full);
  await page.waitForTimeout(700);
  if (process.env.SHOT && seal === "LS") await page.screenshot({ path: process.env.SHOT + "-name.png" });
  await click("Seal envelope");
  await page.locator(".pocket").getByLabel(seal + " wax seal").waitFor();
  await page.locator(".delivery").waitFor();
  if (process.env.SHOT && seal === "LS") {
    await page.waitForTimeout(600);
    await page.screenshot({ path: process.env.SHOT + "-sealed.png" });
  }
  await click("Copy link");
  await page.waitForFunction(() => window.copied);
  const link = await page.evaluate(() => window.copied);
  assert.equal(new URL(link).searchParams.get("from"), name);
  await click("Back");
  await click("Send");
  await field.waitFor();
  assert.equal(await field.inputValue(), name, "Remember the name");
  await page.goto("about:blank");
  await page.goto(link);
  await page.locator(".envelope:not([data-loading])").getByLabel(seal + " wax seal").waitFor();
  if (process.env.SHOT && seal === "LS") {
    await page.waitForTimeout(900);
    await page.screenshot({ path: process.env.SHOT + "-recipient.png" });
  }
  assert.deepEqual(errors, []);
  console.log("Passed:", name);
  await context.close();
}
try {
  await Promise.all([send("Lydia Shan", "LS"), send("Élodie", "É")]);
} finally {
  await browser.close();
}
