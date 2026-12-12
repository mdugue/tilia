# Urahn site

The public site at `urahn.app`: what Urahn is, the downloads of the desktop app, questions and answers, guides, a comparison of programs, a page for the press, legal notice and privacy policy, in German and English.

It is built into plain HTML files by `scripts/build.ts` and has no dependencies, so the hosting needs no install and no access to private packages.

```bash
bun run --filter @urahn/site dev     # http://localhost:4174, built in memory on every request
bun run --filter @urahn/site build   # writes dist/
```

- Guides and comparisons (`src/pages/guides.ts`, under `/ratgeber/` and `/en/guides/`) answer questions that do not ask for Urahn ("How do I open a GEDCOM file?"), so that search engines and AI answers can quote them: the answer first, then steps or facts, each sentence readable on its own. They carry the author with photo and the day they first appeared (`src/articles.ts`; the day of the last change is only in their `Article` data); move `modified` only when the content changes. Every article has a picture at the top (`hero`), which also stands for it on the list of guides, newest first. Explainers (`EXPLAINER_IDS`, same file) answer what something is, in sections with an optional picture and table, and end with a link into the web app. A new guide is an id in `GUIDE_IDS` (`src/content/types.ts`), an address in `src/routes.ts`, a line in `PAGES` (`src/site.ts`), its dates in `src/articles.ts` and its text in both languages. Labels of other products are quoted as their own help pages give them and shown as a click path (`path` on a step), never as a screenshot of their site; prices and owners carry the month they were checked.
- The lexicon (`/lexikon/`, `/en/glossary/`, `src/pages/glossary.ts`) lists the terms of genealogy from A to Z on one page, each under an anchor taken from its name and marked up as a `DefinedTerm`. A new term is an id in `GLOSSARY_IDS` (`src/content/types.ts`), its text in `src/content/glossary-de.ts` and `glossary-en.ts`, and its links to other terms and to a longer page in `src/glossary.ts`. Examples come from the example family Lindner and name only what it really holds (`docs/DEMO_FAMILIES.md`).
- Writing: follow the `writing-site-texts` skill. `src/__tests__/wording.test.ts` fails on words that make a text sound machine-written. Search terms and page candidates: `docs/keywords.md`.
- "Neu in Urahn" (`/neu/`, `/en/whats-new/`, `src/pages/news.ts`) is built from `CHANGELOG.md` and, on the hosting, from the commits since the last version (`scripts/changes.ts`); the German lines are in `src/content/changes-de.ts`. A version with a story (`src/content/stories/`, `src/stories.ts`) is shown as its story tells it. The page of all versions shows each version's headline and highlights; every change is on the version's own page (`/neu/<version>/`, `src/news.ts`), and `src/feed.ts` writes the Atom feed `/neu/feed.xml`. See `docs/RELEASING.md`, "What's new, on the site" and "The story of a version".
- Texts: `src/content/de.ts` and `src/content/en.ts` (same shape, checked by the test).
- Who runs the site: `src/operator.ts`. The build refuses an empty field.
- Download links and the address of the web app: `src/links.ts`.
- Screenshots: `public/shots`, taken from the web app with the demo family in light and dark, in both languages, saved at 1920 × 1200 and 960 × 600. The home page uses a 1280 × 800 window; pictures within an article (all others) a 960 × 600 window, so that the text in them stays readable at the width of the text. A picture within a text has an alt text and a caption (`Figure`).
- The author's photo: `public/manuel-dugue.webp` (192 × 192).
- Pictures for shared links: `public/og-de.png` and `public/og-en.png` (1200 × 630), screenshots of the hero without header and buttons.
- Page views are counted by Vercel Web Analytics (the script in `src/pages/layout.ts`; the hosting serves it, so nothing is installed). The privacy page describes it.
- `public/sw.js` removes the service worker the web app left behind when it still lived at this address.
- GEDCOM extension tags: `src/gedcom.ts`. A GEDCOM 7 file written by Urahn declares each tag with the address `urahn.app/gedcom/ext/<tag>`; the pages there are English only and stay out of the sitemap. A tag of another program gets the overview (the rewrite in `vercel.json`). A test in `packages/core` fails when the exporter writes a tag this list does not have.
