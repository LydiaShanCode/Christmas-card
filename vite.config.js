import { snapshots } from "./server/snapshots.js";
import { openStore } from "./server/database.js";
import { join } from "node:path";
import { homedir } from "node:os";
import { mkdirSync } from "node:fs";

function localCards(server, preview = false) {
  const dir = join(homedir(), ".imprint");
  if (!preview) mkdirSync(dir, { recursive: true, mode: 0o700 });
  const store = openStore(preview ? ":memory:" : join(dir, "cards.sqlite"));
  server.middlewares.use((req, _res, next) => {
    if (preview && req.url.startsWith("/c/")) req.url = "/open.html";
    next();
  });
  server.middlewares.use("/api/cards", snapshots(store));
  server.httpServer?.once("close", () => store.close());
}
export default {
  define: {
    "import.meta.env.VITE_SHORT_LINKS": JSON.stringify(
      process.env.VITE_SHORT_LINKS ||
        (process.env.VERCEL && !process.env.CARD_SERVER_ORIGIN ? "off" : "on"),
    ),
  },
  esbuild: { jsx: "automatic" },
  plugins: [
    {
      name: "recipient-preview-image",
      transformIndexHtml(html) {
        const origin = process.env.VITE_RECIPIENT_ORIGIN;
        if (!origin) return html;
        const url = new URL(origin);
        if (url.protocol !== "https:" || !url.hostname.endsWith(".pages.dev") || url.origin !== origin)
          throw Error("Expected a Pages HTTPS origin without trailing slash");
        return html.replaceAll("https://better-christmas-card.vercel.app/", origin + "/");
      },
    },
    {
      // Crawlers never receive the card fragment. Both recipient paths serve
      // the same static HTML without reading any private card data.
      name: "recipient-preview-title",
      enforce: "post",
      generateBundle(_, bundle) {
        const home = bundle["index.html"].source;
        this.emitFile({
          type: "asset", fileName: "open.html",
          source: home.replaceAll("Best Christmas card maker", "You’ve been sent a very special card"),
        });
      },
    },
    {
      name: "local-card-storage",
      configureServer: (server) => localCards(server),
      configurePreviewServer: (server) => localCards(server, true),
    },
  ],
};
