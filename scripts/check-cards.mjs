import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { cardHash, readCard } from "../sharedCard.js";
import { strToU8, zlibSync } from "fflate";

const json = (path) => JSON.parse(readFileSync(path, "utf8"));
const lock = json("package-lock.json").packages;
for (const [path, digest] of Object.entries(
  json("compatibility/assets.json"),
)) {
  const actual = path.startsWith("node_modules/")
    ? lock[path]?.integrity
    : createHash("sha256").update(readFileSync(path)).digest("hex");
  assert.equal(actual, digest, "Preserve historical card asset " + path);
}
for (const [name, { hash, expected }] of Object.entries(
  json("compatibility/cards.json"),
)) {
  const decoded = readCard(hash);
  assert.deepEqual(decoded, expected, name);
  assert.deepEqual(readCard(cardHash(decoded)), expected);
}
assert.throws(() => readCard("#card=broken"));
const future = { ...json("compatibility/cards.json")["4-1"].expected, _v: 999 };
assert.throws(
  () =>
    readCard(
      "#card=" +
        Buffer.from(zlibSync(strToU8(JSON.stringify(future)))).toString(
          "base64",
        ),
    ),
  /Unsupported/,
);
console.log("Shared card compatibility checks passed");
