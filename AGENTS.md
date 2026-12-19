# Agent rules

Rules for any coding agent working in this repository.

## Deploying

When I say "deploy", "push to main", "save", "ship it" or anything like that, I want the whole loop, without further questions:
**commit → push → deploy → send me the link so I can preview it.**
Push to the branch I named (or to `main` if I said "push to main"), let Vercel deploy it, and finish by giving me the live preview URL.

Deploy to **Vercel** using the Vercel CLI's browser sign-in. Never ask for, create or use an API token, and never paste credentials into chat.

1. Sign in: run `npx -y vercel@latest login` in the background and send me the `https://vercel.com/oauth/device?user_code=…` link it prints. Wait for "Logged in". If the code expires, start a new login and send the new link. In a cloud session the sign-in doesn't persist, so sign in again each session.
2. The session's network must allow `vercel.com` and `api.vercel.com`. If either is blocked, ask me to allow it in the environment.
3. First deploy of a repo: `npx vercel link --yes --project <repo-name>`. This creates the project and connects GitHub, so later pushes deploy automatically (`main` is production, other branches get previews).
4. Deploy: `npx vercel deploy --prod --yes`.
5. Reply with the live site URL, including the page path (e.g. `https://<project>.vercel.app/some-page/`), not the Vercel dashboard or deployment-inspector link. For a branch push, the preview URL is in the "Vercel Preview Comments" check run on the commit.

## General

- Don't put specific AI model names in code, comments, docs or rule files.

## Design system controls

**Quiet Luxury is the default for every UI component unless the user explicitly requests an override.** Use the shared components from `./base` with the Quiet Luxury brand, including dialogs, toolbars, menus, inputs, checkboxes and their icons. Preserve the system’s typography, sizing, texture, shadows and interaction states. Keep app layout rules scoped to their containers. Never resize component glyphs through global SVG styles. Keep requested exceptions local to the requested element.

Check the rendered component against the Quiet Luxury source in both mobile and desktop layouts, including checked, unchecked and keyboard focus states where applicable. Verify computed styles as well as imports.

- Never use native HTML `<select>` elements, including in examples, prototypes, or brand-specific UI. Use the shared `Dropdown` built on `Menu` for single selection and `Menu` for actions.
- If a control is missing, add and document it in design-system-base for all brands before using it. Keep Imprint's copy in sync.

## Text editing

Use inline WYSIWYG rich text editing for authored content. Edit directly on the rendered surface, keep common formatting in a compact contextual toolbar, and put advanced settings behind a disclosure. Do not use a separate large properties panel for writing. Use the shared RichText component across brands.

## UI audio

Only use published Raphael Salaja presets from https://audio.raphaelsalaja.com/library via @web-kits/audio. Never generate or compose custom UI sounds. Keep the original definitions intact. Playback volume may be lowered. If no preset fits, stay silent.

## Imprint shadow style

Keep every shadow light, translucent and textured, from tool buttons and popovers to stationery folds, wax, artwork and games. Let the receiving material show through. Use the Imprint shadow tokens on Quiet Luxury stock and a grain mask for broad cast shadows. Aim for 4–8% opacity for ambient shadows and 6–12% for small contact shadows. Avoid opaque dark rims and stacked heavy blurs. Use fixed grain in material coordinates so it never flickers. Preserve directional highlights, readable carved details and accessible focus rings. Check both the editor and recipient view when changing shadows.

## Imprint surface colors

Use one neutral grayscale palette for all interface surfaces. Keep the Imprint overrides in surfaces.css and use Quiet Luxury semantic tokens everywhere else, including dialogs, menus, controls and toolbars. Use --bg-canvas for the workspace and --bg-surface or --bg-raised for panels and fields. Both panel and field use the same stock color. Use grain, edges and shadows to show depth. Change only lightness for hover, selection and overlays. Do not introduce local cream, ivory or tan fills.

Use --imprint-stock for the white gift card reverse in WebGL and CSS. Preserve intentional material colors in the artwork, including cardstock, metal, pearl, vellum, photographs, ribbon and envelope. Check adjacent surfaces together in light and dark mode after theme changes.

## Shared card compatibility

Keep the public #card= link format stable. Version metadata belongs only inside the compressed payload. Never display it to recipients. Treat missing metadata as legacy format 0. Preserve old readers and add explicit migrations for incompatible changes, including changes to layout defaults, game IDs, gift unlock rules and artwork mappings. Keep draft-only rewrites out of the recipient path.

Preserve historical assets and their mappings. Add changed fonts, illustrations, game art and textures under new names and keep older references available. Treat compatibility/cards.json and compatibility/assets.json as append-only. Add synthetic examples for each new format. Never commit real recipient links or gift codes. Run npm run build and npm run test:links before deployment.
