import { compressCard, parseCard } from "./sharedCard.js";
import { maxUpload, maxDecoded, validId, format } from "./linkFormat.js";

const encode = (bytes) =>
  btoa(String.fromCharCode(...bytes))
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replace(/=+$/, "");
const decode = (key) =>
  Uint8Array.from(atob(key.replaceAll("-", "+").replaceAll("_", "/")), (c) =>
    c.charCodeAt(0),
  );

export function recipientOrigin(origin = location.origin) {
  const configured = import.meta.env?.VITE_RECIPIENT_ORIGIN;
  return configured && origin === "https://christmas-card.lydiashan.com"
    ? new URL(configured).origin : origin;
}

export function shortAddress(url) {
  const id = url.pathname.slice(3);
  const key = url.hash.slice(1);
  if (
    !url.pathname.startsWith("/c/") ||
    !validId.test(id) ||
    !/^[A-Za-z0-9_-]{43}$/.test(key) ||
    encode(decode(key)) !== key
  )
    throw Error("Incomplete link");
  return { id, key };
}

export async function seal(card) {
  const compressed = compressCard(card, maxDecoded);
  if (compressed.length + 29 > maxUpload)
    throw new RangeError("Card too large");
  const secret = crypto.getRandomValues(new Uint8Array(32));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await crypto.subtle.importKey("raw", secret, "AES-GCM", false, [
    "encrypt",
  ]);
  const encrypted = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    key,
    compressed,
  );
  const body = new Uint8Array(13 + encrypted.byteLength);
  body[0] = format;
  body.set(iv, 1);
  body.set(new Uint8Array(encrypted), 13);
  return { body, fragment: encode(secret) };
}

export async function publish({ body, fragment }, signal) {
  const response = await fetch("/api/cards", {
    method: "POST",
    body,
    signal,
    headers: { "Content-Type": "application/octet-stream" },
  });
  if (response.status === 413) throw new RangeError("Card too large");
  if (!response.ok) throw Error("Upload failed");
  const { id, expires } = await response.json();
  if (typeof id !== "string" || !validId.test(id))
    throw Error("Invalid response");
  return { url: recipientOrigin() + "/c/" + id + "#" + fragment, expires };
}

export async function unseal(body, fragment) {
  if (body.length < 30 || body.length > maxUpload || body[0] !== format)
    throw Error("Invalid snapshot");
  const key = await crypto.subtle.importKey(
    "raw",
    decode(fragment),
    "AES-GCM",
    false,
    ["decrypt"],
  );
  const compressed = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: body.subarray(1, 13) },
    key,
    body.subarray(13),
  );
  const reader = new Blob([compressed])
    .stream()
    .pipeThrough(new DecompressionStream("deflate"))
    .getReader();
  const parts = [];
  let size = 0;
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > maxDecoded) {
      await reader.cancel();
      throw Error("Invalid size");
    }
    parts.push(value);
  }
  return parseCard(await new Blob(parts).text());
}

export async function loadShort(url, signal) {
  const { id, key } = shortAddress(url);
  const response = await fetch("/api/cards?id=" + id, {
    signal,
    cache: "no-store",
  });
  if (
    !response.ok ||
    Number(response.headers.get("content-length")) > maxUpload
  )
    throw Error("Card unavailable");
  return {
    doc: await unseal(new Uint8Array(await response.arrayBuffer()), key),
    expires: Number(response.headers.get("X-Card-Expires")),
  };
}
