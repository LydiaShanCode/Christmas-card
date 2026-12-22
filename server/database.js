import { DatabaseSync } from "node:sqlite";

export function openStore(filename, limit = 1024 * 1024 * 1024) {
  const db = new DatabaseSync(filename);
  db.exec(`PRAGMA busy_timeout=3000;
 PRAGMA secure_delete=ON;
 CREATE TABLE IF NOT EXISTS cards(id TEXT PRIMARY KEY, data BLOB NOT NULL, expires INTEGER NOT NULL);
 CREATE INDEX IF NOT EXISTS expiry ON cards(expires);`);
  const find = db.prepare(
    "SELECT data,expires FROM cards WHERE id=? AND expires>?",
  );
  const clean = db.prepare("DELETE FROM cards WHERE expires<=?");
  const usage = db.prepare(
    "SELECT coalesce(sum(length(data)),0) AS used FROM cards",
  );
  const insert = db.prepare("INSERT INTO cards VALUES(?,?,?)");
  const purge = () => clean.run(Date.now());
  purge();
  const timer = setInterval(purge, 3600000);
  timer.unref();
  return {
    read(id) {
      return find.get(id, Date.now());
    },
    write(id, data) {
      db.exec("BEGIN IMMEDIATE");
      try {
        purge();
        const existing = find.get(id, Date.now());
        if (existing) return existing.expires;
        if (usage.get().used + data.length > limit) throw Error("Storage full");
        const expires = new Date();
        expires.setUTCFullYear(expires.getUTCFullYear() + 1);
        insert.run(id, data, +expires);
        return +expires;
      } finally {
        db.exec("COMMIT");
      }
    },
    close() {
      clearInterval(timer);
      db.close();
    },
  };
}
