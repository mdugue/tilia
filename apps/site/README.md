# Urahn site

The public site at `urahn.app`: what Urahn is, the downloads of the desktop app, questions and answers, a page for the press, legal notice and privacy policy, in German and English.

It is built into plain HTML files by `scripts/build.ts` and has no dependencies, so the hosting needs no install and no access to private packages.

```bash
bun run --filter @tilia/site dev     # http://localhost:4174, built in memory on every request
bun run --filter @tilia/site build   # writes dist/
```

- Texts: `src/content/de.ts` and `src/content/en.ts` (same shape, checked by the test).
- Who runs the site: `src/operator.ts`. The build refuses an empty field.
- Download links and the address of the web app: `src/links.ts`.
- Screenshots: `public/shots`, taken from the web app with the demo family at 1280 × 800 in light and dark, in both languages.
- Pictures for shared links: `public/og-de.png` and `public/og-en.png` (1200 × 630), screenshots of the hero without header and buttons.
- `public/sw.js` removes the service worker the web app left behind when it still lived at this address.
