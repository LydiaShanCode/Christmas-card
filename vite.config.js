import { snapshots } from "./server/snapshots.js";
import { openStore } from "./server/database.js";
import { join } from "node:path";
import { homedir } from "node:os";
import { mkdirSync } from "node:fs";

function localCards(server, preview = false) {
  const dir = join(homedir(), ".imprint");
  if (!preview) mkdirSync(dir, { recursive: true, mode: 0o700 });
  const store = openStore(preview ? ":memory:" : join(dir, "cards.sqlite"));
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
        return html.replace("https://better-christmas-card.vercel.app/", origin + "/");
      },
    },
    {
      name: "local-card-storage",
      configureServer: (server) => localCards(server),
      configurePreviewServer: (server) => localCards(server, true),
    },
  ],
};
