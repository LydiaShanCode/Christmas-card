import { createHash } from "node:crypto";
import { maxUpload, validId, format } from "../linkFormat.js";

// A burst limit per server process. Bound memory even for many IPs.
export function snapshots(store) {
  const hits = new Map();
  let reset = 0;
  return async function handler(req, res) {
    res.setHeader("Cache-Control", "private, no-store");
    res.setHeader("X-Content-Type-Options", "nosniff");
    const fail = (code) => {
      res.statusCode = code;
      res.end();
    };
    try {
      if (req.method === "GET") {
        const id = new URL(req.url, "https://local.invalid").searchParams.get(
          "id",
        );
        if (!validId.test(id)) return fail(400);
        const card = await store.read(id);
        if (!card) return fail(404);
        res.setHeader("Content-Type", "application/octet-stream");
        res.setHeader("X-Card-Expires", String(card.expires));
        return res.end(card.data);
      }
      if (req.method !== "POST") return fail(405);
      if (
        req.headers["sec-fetch-site"] === "cross-site" ||
        req.headers["content-type"] !== "application/octet-stream"
      )
        return fail(403);
      if (Number(req.headers["content-length"]) > maxUpload) return fail(413);
      if (Date.now() >= reset) {
        hits.clear();
        reset = Date.now() + 60000;
      }
      const ip = req.socket.remoteAddress;
      if ((hits.get(ip) || 0) >= 15 || hits.size >= 10000) return fail(429);
      hits.set(ip, (hits.get(ip) || 0) + 1);
      let bytes = req.body;
      if (bytes == null) {
        const chunks = [];
        let size = 0;
        for await (const chunk of req) {
          size += chunk.length;
          if (size > maxUpload) return fail(413);
          chunks.push(chunk);
        }
        bytes = Buffer.concat(chunks);
      }
      if (!Buffer.isBuffer(bytes) || bytes.length < 30 || bytes[0] !== format)
        return fail(400);
      if (bytes.length > maxUpload) return fail(413);
      // Randomized ciphertext makes IDs opaque and retries idempotent.
      const id = createHash("sha256")
        .update(bytes)
        .digest()
        .subarray(0, 16)
        .toString("base64url");
      const expires = await store.write(id, bytes);
      res.setHeader("Content-Type", "application/json");
      res.end(JSON.stringify({ id, expires }));
    } catch {
      fail(503);
    }
  };
}
