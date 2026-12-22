import assert from "node:assert/strict";
import { onRequest } from "../functions/api/cards.js";
import { seal, unseal } from "../shortLinks.js";
import { readFileSync } from "node:fs";
const card = JSON.parse(readFileSync("compatibility/cards.json"))["2-0"]
  .expected;
card.pages[1].push({
  kind: "Photo",
  photo:
    "data:image/jpeg;base64," +
    readFileSync("public/sealed-envelope.jpg").toString("base64"),
});
const { body, fragment } = await seal(card);
const objects = new Map();
const env = {
  CARDS: {
    async put(id, body, options) {
      assert.equal(options.onlyIf.etagDoesNotMatch, "*");
      if (objects.has(id)) return null;
      return objects.set(id, { body, customMetadata: options.customMetadata });
    },
    head: (id) => objects.get(id),
    get: (id) => objects.get(id),
  },
};
const call = (id, site = "same-origin") =>
  onRequest({
    request: new Request(
      "https://example.org/api/cards" + (id ? "?id=" + id : ""),
      {
        headers: {
          "Sec-Fetch-Site": site,
          "Content-Length": String(body.length),
          "Content-Type": "application/octet-stream",
        },
        method: id ? "GET" : "POST",
        body: id ? undefined : body,
      },
    ),
    env,
  });
assert.equal((await call(null, "cross-site")).status, 403);
const saved = await (await call()).json();
assert.equal(saved.id.length, 22);
assert.deepEqual(await (await call()).json(), saved);
const result = await call(saved.id);
assert.deepEqual(
  await unseal(new Uint8Array(await result.arrayBuffer()), fragment),
  card,
);
objects.get(saved.id).customMetadata.expires = "1";
assert.equal((await call(saved.id)).status, 404);
for (let i = 2; i < 15; i++) await call();
assert.equal((await call()).status, 429);
console.log("Pages Function with simulated R2 passed");
