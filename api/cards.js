// Optional bridge when the static app and the SQLite host are separate.
export default async function handler(req, res) {
  const host = process.env.CARD_SERVER_ORIGIN;
  res.setHeader("Cache-Control", "private, no-store");
  if (!host || !host.startsWith("https://")) return res.status(503).end();
  if (!["GET", "POST"].includes(req.method)) return res.status(405).end();
  if (req.headers["sec-fetch-site"] === "cross-site")
    return res.status(403).end();
  const url = new URL("/api/cards", host);
  url.search = new URL(req.url, "https://local.invalid").search;
  try {
    const response = await fetch(url, {
      method: req.method,
      body: req.method === "POST" ? req.body : undefined,
      headers: {
        "content-type": req.headers["content-type"] || "",
        "x-card-client": req.headers["x-vercel-forwarded-for"] || "unknown",
      },
      redirect: "error",
      signal: AbortSignal.timeout(15000),
    });
    for (const name of ["content-type", "x-card-expires"])
      if (response.headers.has(name))
        res.setHeader(name, response.headers.get(name));
    res.status(response.status).end(Buffer.from(await response.arrayBuffer()));
  } catch {
    res.status(503).end();
  }
}
