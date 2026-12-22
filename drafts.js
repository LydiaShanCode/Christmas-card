// The editor owns its library. Recipient URLs never open this database.
let db;
const gifts = new Map();
export function newDraft(doc, name = "Untitled card") {
  return { id: crypto.randomUUID(), name, doc, created: Date.now(), updated: Date.now() };
}

export async function resumeDraft(doc) {
  db = await new Promise((resolve, reject) => {
    const request = indexedDB.open("imprint-cards", 1);
    request.onupgradeneeded = () => {
      request.result.createObjectStore("cards", { keyPath: "id" });
      request.result.createObjectStore("settings");
    };
    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result);
  });
  return new Promise((resolve, reject) => {
    const tx = db.transaction(["cards", "settings"]);
    const active = tx.objectStore("settings").get("active");
    let card;
    active.onsuccess = () => {
      if (active.result) card = tx.objectStore("cards").get(active.result);
    };
    tx.oncomplete = () => {
      const draft = card?.result ?? newDraft(doc);
      draft.created ??= draft.updated;
      resolve(draft);
    };
    tx.onabort = () => reject(tx.error);
  });
}

export function saveDraft(card, activate = false, removeId) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(["cards", "settings"], "readwrite");
    const cards = tx.objectStore("cards");
    // Never persist redemption codes, including inside a serialized share URL.
    const { gift, ...doc } = card.doc;
    cards.put({
      ...card,
      doc,
      needsGift: !!gift || card.needsGift,
      url: gift ? undefined : card.url,
    });
    if (activate) tx.objectStore("settings").put(card.id, "active");
    if (removeId) cards.delete(removeId);
    tx.oncomplete = () => {
      if (gift) gifts.set(card.id, gift);
      else gifts.delete(card.id);
      if (removeId) gifts.delete(removeId);
      resolve();
    };
    tx.onabort = () => reject(tx.error);
  });
}

export function listDrafts() {
  return new Promise((resolve, reject) => {
    const req = db.transaction("cards").objectStore("cards").getAll();
    req.onerror = () => reject(req.error);
    req.onsuccess = () => {
      for (const card of req.result) {
        if (gifts.has(card.id)) card.doc.gift = gifts.get(card.id);
      }
      resolve(req.result.sort((a, b) => b.updated - a.updated));
    };
  });
}

export function designOnly({
  m,
  carved,
  ornateMetal,
  embroidered,
  scalloped,
  palette,
  orientation,
  format,
  env,
  customEnvelope,
  wax,
  stamp,
  pages,
}) {
  return {
    m,
    carved,
    ornateMetal,
    embroidered,
    scalloped,
    palette,
    orientation,
    format,
    env,
    customEnvelope,
    wax,
    stamp,
    to: "",
    from: "",
    address: "",
    pages: pages.map((page) =>
      page.filter(
        (o) =>
          o.kind &&
          o.kind !== "Photo" &&
          !("text" in o || "pts" in o || "photo" in o),
      ),
    ),
  };
}
