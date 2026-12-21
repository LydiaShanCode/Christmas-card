# Short links for shared Christmas cards

**Status** — Proposed. No storage provisioned or production changes made.

**Goal** — A recipient can open the complete card from one short URL, even when it contains photos. Keep the sealed-envelope preview, the opening animation and every existing link.

## Why now

The current `#card=` fragment carries the whole compressed card, including JPEGs. A photo can make the URL enormous. We saw an incomplete link after an Instagram redirect and an iMessage preview that reverted to plain text after sending. The exact cause of the preview change is unconfirmed. Short links remove payload size from the URL. Messaging apps still control preview display.

## Sender and recipient experience

1. Editing stays local. On Send, explain that sharing saves an encrypted copy and anyone with the complete link can open it. Start preparing the snapshot during sealing after the sender opts in.
2. Enable Share card once storage confirms the save. If sealing finishes first, show “Preparing your link…” using Quiet Luxury controls. Keep the final tap available to invoke native sharing directly.
3. Share only the URL. Where native sharing is unavailable, copy just the URL and offer manual copy if clipboard access fails. Cancelling the sheet leaves the link ready. Retry and repeat taps reuse the same snapshot.
4. Opening the link shows the same red envelope and wax seal. Load the card in the background. Keep names, photos, messages and gift details out of preview metadata.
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
