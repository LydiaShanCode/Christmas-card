// The sender's name appears in the link preview, so keep it to a plain name.
export function cleanName(value) {
  const name = String(value ?? "")
    .normalize("NFC")
    .replace(/[^\p{L}\p{M}\p{N}\s'’&-]/gu, "")
    .replace(/\s+/g, " ")
    .trim();
  return Array.from(name).slice(0, 40).join("").trim();
}

// Lydia → L, Lydia Shan → LS, Mom & Dad → MD
export function initials(value) {
  const letters = cleanName(value)
    .split(" ")
    .map((word) => word.match(/\p{L}/u)?.[0])
    .filter(Boolean);
  const pair = letters.length > 1 ? [letters[0], letters.at(-1)] : letters;
  return pair.join("").toLocaleUpperCase("en");
}

// Messaging apps never see anything after the #, so the name goes before it.
export function withSender(url, value) {
  const name = cleanName(value);
  if (!name) return url;
  const next = new URL(url);
  next.searchParams.set("from", name);
  return next.href;
}
