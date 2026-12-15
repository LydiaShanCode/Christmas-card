# Imprint

A Christmas card studio built with React, Vite and the Base design system. Draw, edit text and illustrations, change materials, then preview the card and its envelope.

![Imprint showing a red stag on ivory linen](previews/studio.jpg)

## Run locally

Use Node.js 22 and npm.

```sh
npm ci
npm run dev -- --port 5187
```

Open [the editor](http://localhost:5187/). The card menu next to the title lets you load the stag design or start with a blank card.

## Check and build

Keep the local server running on port 5187 for the browser checks.

```sh
npx playwright install chromium
npm test
node design-check.cjs
npm run build
```

The production build goes into `dist/` and can be served by a static host.

## Sharing

Drafts save in the current browser. Share links contain the compressed card and envelope details in the URL fragment. Anyone with the link can read them. Use a hosted copy to generate links that work on other devices.

[Velvet preview](previews/velvet.jpg) · [Mobile preview](previews/mobile.jpg)
