import { createServer } from "node:http";
import { openStore } from "./database.js";
import { snapshots } from "./snapshots.js";
if (!process.env.CARD_DB)
  throw Error("Set CARD_DB to a persistent SQLite file outside the web root.");
const store = openStore(process.env.CARD_DB);
const handler = snapshots(store);
createServer((req, res) => {
  if (req.url.split("?")[0] !== "/api/cards") {
    res.writeHead(404).end();
    return;
  }
  handler(req, res);
}).listen(Number(process.env.PORT || 8787), "127.0.0.1");
