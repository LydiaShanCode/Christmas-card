import { cleanName, initials } from "./sender.js";

// Personalize the static page for messaging apps. The name comes from the
// visible part of the link. The card itself stays private after the #.
export function previewFor(url) {
  const name = cleanName(url.searchParams.get("from"));
  // Preview photos exist for A–Z, so É uses the E seal.
  const letters = initials(name).normalize("NFD").replace(/\p{M}/gu, "");
  return {
    title: name ? name + " sent you a card" : null,
    seal: /^[A-Z]{1,2}$/.test(letters) ? letters : null,
  };
}

export async function onRequest({ request, env }) {
  const url = new URL(request.url);
  const page = await env.ASSETS.fetch(new URL("/open", url));
  const { title, seal } = previewFor(url);
  let image = "/sealed-envelope.jpg";
  if (seal) {
    const path = "/seals/" + seal + ".jpg";
    const found = await env.ASSETS.fetch(new URL(path, url), { method: "HEAD" });
    if (found.ok && found.headers.get("Content-Type")?.startsWith("image/")) image = path;
  }
  const set = (value) => ({
    element: (el) => {
      el.setAttribute("content", value);
    },
  });
  const rewriter = new HTMLRewriter()
    .on('meta[property="og:image"], meta[name="twitter:image"]', set(url.origin + image));
  if (title)
    rewriter.on('meta[property="og:title"], meta[name="twitter:title"]', set(title));
  if (image.startsWith("/seals/"))
    rewriter
      .on('meta[property="og:image:width"]', set("800"))
      .on('meta[property="og:image:height"]', set("420"))
      .on('meta[property="og:image:alt"], meta[name="twitter:image:alt"]',
      set("A red envelope sealed with the initials " + seal + " in red wax"));
  const response = new Response(page.body, page);
  // The page differs by name, so the static file's validators don't apply.
  response.headers.delete("ETag");
  response.headers.set("Referrer-Policy", "no-referrer");
  response.headers.set("X-Robots-Tag", "noindex, nofollow");
  return rewriter.transform(response);
}
