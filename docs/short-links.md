# Short links for shared Christmas cards

## Cloudflare Pages rollout

Both hostnames serve the same build. Copied links stay on the origin where the card was made, so cards from christmas-card.lydiashan.com open there. Keep the pages.dev deployment online for links sent before this change. VITE_RECIPIENT_ORIGIN now only sets where link preview images load from. Only photos require an upload. Each browser calls /api/cards on its own origin. The Pages Function reads and writes encrypted bytes through the private CARDS binding.

The sender's name travels in the visible part of the link (`?from=Lydia`) because messaging apps never send anything after `#`. On Pages, [linkPreview.js](../linkPreview.js) uses it to write “Lydia sent you a card” and pick a photo from `/seals/`. `npm run build:pages` creates those photos with [make-seals.mjs](../scripts/make-seals.mjs). Links made before names were added, or with initials outside A–Z, the preview shows the stag seal.

1. Create a private R2 Standard bucket matching wrangler.jsonc and configure lifecycle deletion after 367 days. The function rejects reads after one calendar year. Monitor storage and write usage. Local burst counters reset per isolate and do not cap total costs.
2. Cloudflare assigned https://christmascard-37z.pages.dev to the christmascard project. Run npm run build:pages for this project. Use Node 22.13 or newer. Build with VITE_RECIPIENT_ORIGIN set to the assigned HTTPS origin without a trailing slash, then deploy dist from the repo root so functions/api/cards.js is included. Use a separate bucket if enabling remote previews.
3. Verify a photo round trip on the Pages address. Add christmas-card.lydiashan.com under Pages custom domains and follow its DNS instructions for that subdomain only. Verify both types of copied links in a second browser. Keep previous deployments accessible for older links. Local drafts remain on their original browser origin.
4. Run node scripts/check-worker.mjs for storage simulation. For local integration, run npm run build, then npx wrangler pages dev dist --ip 127.0.0.1 --port 8793 and in another terminal CHECK_PAGES=1 npm run test:short. No Cloudflare credentials are needed for emulated storage.

## Local implementation

- Run Node 22.13 or newer. The development server stores encrypted cards at `~/.imprint/cards.sqlite`. Preview builds use an in-memory database for tests. Localhost links work only on the originating computer while the server is running.
- Copy link encrypts the compressed card and photos together. The URL fragment holds the key. Treat a complete link as private, especially when a gift is attached. New links expire one calendar year after creation. Reusing a link preserves its expiry. The service rejects expired reads immediately and removes expired rows hourly and at startup.
- Recipients can record both faces in their browser. Video export shows the artwork and a static game pose. It omits gift redemption URLs and interactive behavior. Older self-contained links retain their original behavior.
- The service limits stored payloads to 1 GiB total and 4 MiB per upload, with 16 MiB decoded per short link. When full it refuses new uploads. Backups and filesystem overhead require additional space.
- For self-hosting, set `CARD_DB` to a private absolute file path on persistent disk and run `npm run start:links`. The service binds to loopback port 8787. Forward only `/api/cards` over HTTPS, preserving query strings and binary bodies. Configure per-client limits at the proxy. The server limits uploads to 15 per minute per connecting address, which a reverse proxy may share across visitors.
- Vercel deployments keep the original long-link writer until `CARD_SERVER_ORIGIN` points to a persistent HTTPS service. Set `VITE_SHORT_LINKS=off` to disable new short links without disabling reads. Keep the storage service online for all issued links.
- Check with `npm run build`, `npm run test:short`, `node scripts/check-drafts.mjs` and `npm run test:links`. Set `CHECK_VIDEO=1` for the optional browser recording test.

## Original product brief

**Goal** — A recipient can open the complete card from one short URL, even when it contains photos. Keep the sealed-envelope preview, the opening animation and every existing link.

## Why now

The current `#card=` fragment carries the whole compressed card, including JPEGs. A photo can make the URL enormous. We saw an incomplete link after an Instagram redirect and an iMessage preview that reverted to plain text after sending. The exact cause of the preview change is unconfirmed. Short links remove payload size from the URL. Messaging apps still control preview display.

## Sender and recipient experience

1. Editing stays local. On Send, explain that sharing saves an encrypted copy and anyone with the complete link can open it. Start preparing the snapshot during sealing after the sender opts in.
2. Enable Share card once storage confirms the save. If sealing finishes first, show “Preparing your link…” using Quiet Luxury controls. Keep the final tap available to invoke native sharing directly.
3. Share only the URL. Where native sharing is unavailable, copy just the URL and offer manual copy if clipboard access fails. Cancelling the sheet leaves the link ready. Retry and repeat taps reuse the same snapshot.
4. Opening the link shows the same red envelope and wax seal. Load the card in the background. The preview may show only the sender's name and initials, which they type before sealing. Keep photos, messages and gift details out of preview metadata.
5. Later edits produce a new link on the next send. Previously sent cards remain unchanged. No accounts, visible version numbers or changes to the editor tools.

## Proposed implementation

- **Keep one card format.** Extract the existing payload preparation from `cardLink()` in [main.jsx](../main.jsx), including the gift and game rules. Reuse [sharedCard.js](../sharedCard.js) for encoding and decoding. Keep the existing `#card=` reader and migrations intact. No bulk migration of old links.
- **Store one immutable snapshot per share.** Encrypt the compressed payload in the browser with authenticated encryption using Web Crypto, a fresh random key and nonce per snapshot. Store only the encrypted bytes, nonce and encryption format version in [Vercel Private Blob](https://vercel.com/docs/vercel-blob/private-storage). Keep photos inside the snapshot for the first release.
- **Use a short address** such as `/c/<random-id>#<key>`. Use independent, cryptographically random IDs and URL-safe encoding. Keep the key in the fragment and out of server requests, analytics and logs. Target under 120 characters on the production domain regardless of photo size. Confirm that messaging apps preserve the fragment before launch.
- **Add a small API.** Create a snapshot with a size-limited, rate-limited upload and return its ID only after successful storage. Fetch by validated ID through a server function. Keep storage credentials server-side. Disallow listing and overwrites. Limit decoded payload size as well as upload size.
- **Serve the app at every valid card path.** Configure direct loads and refreshes of `/c/<id>` to return the app HTML with the existing static Open Graph tags. Check root-relative asset URLs. The client retrieves, decrypts and passes the result to the existing reader. Enter recipient mode before fetching so a failed request never opens or overwrites a local draft.

## Failure and privacy rules

| Situation | Expected behavior |
| --- | --- |
| Offline, timeout, quota or upload failure | Preserve the draft, show Retry and Back, and never copy an unconfirmed URL. |
| Sender edits while a save is pending | Ignore the stale result. Prepare a new snapshot for the edited card. |
| Missing key, corrupted data or missing card | Explain that the complete link is needed. Offer retry for temporary failures. Never display a different card. |
| Link is forwarded | Anyone with the complete link can open it. A lost key cannot be reconstructed from storage. |
| Gift requires a game win | Preserve the existing reveal behavior. Client-side gating does not secure a monetary gift against a link holder. |

## Decisions before enabling uploads

- Set retention, deletion and backup policies, including abandoned shares. Prefer no automatic expiry for sent cards if affordable. Avoid promising permanent storage.
- Measure typical and largest photo payloads against current [Vercel function limits](https://vercel.com/docs/functions/limitations). Decide whether oversized cards need direct uploads or a clear size limit.
- Set a monthly budget, abuse controls and alerts for writes, reads and stored bytes. Track aggregate success rates without recording full URLs or card contents.

## Rollout and acceptance checks

1. **Start here.** Create synthetic text-only, multi-photo and game-plus-gift fixtures. Measure existing URL and compressed byte lengths. Build a local prototype that round-trips those fixtures through the new storage interface before provisioning production storage.
2. Ship the short-link reader first. Gate new short-link creation behind a feature flag. Run `npm run build` and `npm run test:links`. Extend [the link tests](../scripts/open-cards.mjs) for short links, reloads, invalid IDs, missing keys and network retries. Preserve all legacy fixtures.
3. Verify each material, both faces, vellum photos, handwriting, game wins and gift reveal on a second device. Check that edits never change a sent card and that opening a link leaves an existing draft untouched.
4. Send real test links with synthetic content through iMessage, Instagram and WhatsApp. Check the delivered link, preview and recipient experience after redirects. Test native sharing, browser copy fallback and pasting into a fresh browser. Record preview behavior separately from successful opening.
5. Enable new writes gradually after tests pass. If failures rise, disable new short-link creation while keeping the reader and storage online for all issued links. Never roll back to a build that cannot read already-issued links.
