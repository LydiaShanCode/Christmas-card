import { maxUpload, validId, format } from "../../linkFormat.js";

const headers = { "Cache-Control": "private, no-store" };
const fail = (status) => new Response(null, { status, headers });

// Pages isolates do not share counters. Bound memory and blunt local bursts.
const uploads = new Map();
let resetAt = 0;
export async function onRequest({ request, env }) {
  if (!env.CARDS) return fail(503);
  try {
    if (request.method === "GET") {
      const id = new URL(request.url).searchParams.get("id");
      if (!validId.test(id)) return fail(400);
      const card = await env.CARDS.get(id);
      const expires = Number(card?.customMetadata?.expires);
      if (!card || !Number.isFinite(expires) || expires <= Date.now())
        return fail(404);
      return new Response(card.body, {
        headers: {
          ...headers,
          "Content-Type": "application/octet-stream",
          "X-Card-Expires": String(expires),
        },
      });
    }
    if (request.method !== "POST") return fail(405);
    if (request.headers.get("Content-Type") !== "application/octet-stream")
      return fail(415);
    if (Number(request.headers.get("Content-Length")) > maxUpload)
      return fail(413);
    if (request.headers.get("Sec-Fetch-Site") === "cross-site")
      return fail(403);
    const key = request.headers.get("CF-Connecting-IP") || "unknown";
    if (Date.now() >= resetAt) {
      uploads.clear();
      resetAt = Date.now() + 60000;
    }
    const count = uploads.get(key) || 0;
    if (count >= 15 || uploads.size >= 10000) return fail(429);
    uploads.set(key, count + 1);
    const length = Number(request.headers.get("Content-Length"));
    if (!Number.isInteger(length) || length < 30) return fail(400);
    const bytes = new Uint8Array(await request.arrayBuffer());
    if (bytes.length > maxUpload) return fail(413);
    if (bytes.length < 30 || bytes[0] !== format) return fail(400);
    const digest = await crypto.subtle.digest("SHA-256", bytes);
    const id = btoa(String.fromCharCode(...new Uint8Array(digest, 0, 16)))
      .replaceAll("+", "-")
      .replaceAll("/", "_")
      .replace(/=+$/, "");
    const date = new Date();
    let expires = date.setUTCFullYear(date.getUTCFullYear() + 1);
    const saved = await env.CARDS.put(id, bytes, {
      onlyIf: { etagDoesNotMatch: "*" },
      customMetadata: { expires: String(expires) },
    });
    if (!saved) {
      expires = Number((await env.CARDS.head(id))?.customMetadata?.expires);
      if (!Number.isFinite(expires) || expires <= Date.now()) return fail(409);
    }
    return Response.json({ id, expires }, { headers });
  } catch {
    return fail(503);
  }
}
