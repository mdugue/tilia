---
name: outgoing-voice-and-visuals
description: The tone and the look of everything Urahn says and shows outside the app (store listings, the site's hero and meta texts, directory entries, social bios and posts, press texts, release stories, mails to users, screenshots and product pictures). Use before writing or changing any such text or picture, in any language, and when asked why a text sounds wooden or a screenshot looks dull.
---

# What goes out: one voice, one look

Manuel set this on 2026-12-14 while reworking the Microsoft Store listing ("Halte diesen Ton und die Entscheidungen so fest, dass sie für alle rausgehenden Texte und Visualisierungen gelten"). ADR 017 holds the reasons. The approved listing in five languages is the reference text: `docs/store/microsoft-store-listing.md`.

Texts of urahn.app also follow `writing-site-texts` (search terms, checks against machine wording); social posts also follow the `urahn-social-creative` skill. Where they differ on tone or on what comes first, this file wins.

## What we say, in this order

1. **Simple, because it is thought through.** The first argument everywhere: you just start, no manual. One page per record for reading and editing, one click puts another person in the centre, what you learn once works the same everywhere. Users have confirmed this, so it is said plainly, without "intuitive", "modern" or "innovative". Show it with a concrete thing the reader will do.
2. **Stays with you.** Second, close behind. The fixed wording:
   - de: „Dein Stammbaum bleibt bei dir: kein Konto, keine Cloud.“ As a heading: „Bleibt bei dir“.
   - en: “Your tree stays with you: no account, no cloud.” Heading: “Stays with you”.
   - es: «Tu árbol se queda contigo: sin cuenta, sin nube.» fr: « Votre arbre reste chez vous : sans compte, sans cloud. » pt: “A sua árvore fica com você: sem conta, sem nuvem.” The benefit first, then the fact. Not: „lässt deine Forschung auf deinem eigenen Rechner“, „liegt auf deinem Gerät“, „lokal gespeichert“, "local-first", "your data is stored locally". An answer to "where is my tree stored?" (FAQ, privacy page) still names the place exactly; that is a fact, not a pitch.
3. **Then what is special in the work itself:** bring what you already have (GEDCOM, nothing is lost), as precise as the source ("um 1702"), the relationship by its name with the path, the people around a life (Umfeld), many views of one family.

The start page of urahn.app is the one exception to this order: its headline is „Dein Stammbaum. Und er bleibt bei dir.“, chosen by Manuel (D-166), and the lead goes on with the simplicity.

## How it sounds

- Start from the reader's question, not from the product: „Wer waren die Menschen vor dir?“
- Short sentences in the present tense, the reader as the one who acts: „Du legst einfach los.“ The reader never "muss", "braucht nur" or "kann ganz einfach"; say what happens.
- A light closing is welcome where it is true: „ganz ohne Popup-Chaos“. One per block at most, never a slogan.
- No technology in a pitch: no SQLite, GEDZIP, OPFS, "local-first", version numbers of formats in running text. They belong in feature lists, FAQ and docs.
- "Viele Blicke", not a number of views: lists, map and figures are views too, and the number changes.
- No promise about price after the beta: „Die Beta kostet nichts.“ Never „ohne Abo“, „für immer kostenlos“.
- No competitor names in a pitch (comparison pages name them, fairly).
- No big words: "revolutionär", "mächtig", "nahtlos", "ultimativ", "powerful", "seamless". No exclamation marks.
- Long descriptions are built from short blocks with a heading that states the benefit (EINFACH, WEIL DURCHDACHT · VIELE BLICKE AUF EINE FAMILIE · BLEIBT BEI DIR · BRING MIT, WAS DU SCHON HAST · SO GENAU WIE DIE QUELLE · AUCH DIE MENSCHEN DRUMHERUM).
- German is written first and must read as natural German; the other languages are written anew from it, not translated word by word (es "tú", fr "vous", pt-BR "você"; view names and kinship terms as the app has them).
- Nothing is submitted, posted or sent without Manuel's yes.

## "Wir" or "ich"

Who speaks decides it (D-160, Manuel 2026-12-23: "we" under someone else's post "wirkt sehr unpersönlich").

- **"Wir" / "we" where Urahn speaks as Urahn:** the site, store listings, release stories, bios, press texts, the account's own posts about the app or the demo family ("our made-up demo family"), mails to users. The reader meets the product and the people behind it.
- **"Ich" / "I", or no pronoun at all, where a person talks with a person:** replies under someone else's post, answers to comments, mentions and direct messages, conversations in a thread or a forum. Manuel reads and approves every one of these, so the "I" is him; it never claims more than that. Most good replies need no pronoun: the tip comes first ("Then 1850 might be the way in."). Never "we'd suggest", "on our part", "we love this" in a reply.
- A reply that speaks about Urahn itself (someone asks what it does) may say "I make Urahn" or "in Urahn you …"; it still does not turn into a pitch.

## How pictures look

- **At most one picture shows the whole window.** All others show one detail that carries one idea: the term and the path, one person's page, one chart.
- **The content is the picture, not the UI around it.** Cut toolbars, pickers and side panels away. Where a word is the point (a kinship term), set it large in Bricolage Grotesque on the ground next to the object, with one sentence and a few figures; no white chips or boxes for it.
- **Ground:** pastel, one tone per picture, as a soft radial gradient (light centre right of the middle, darker edge), with fine grain. Tones: sage, mist, sand, rose, petrol, lilac, paper. No two neighbours in a set share a tone.
- **Depth:** the detail lies as a card with rounded corners in perspective (CSS `perspective` 1300–2000 px, `rotateY` ±10–22°, `rotateX` 5–38°, a little `rotateZ`), turned around its left edge so nothing is cut off, with a soft three-step shadow. The full-window picture stays straight.
- **People:** real historical portraits (public domain or CC0, see the imprint's credits) wherever the licence allows. They exist only in the demo family that the welcome's "Beispielfamilie ansehen" loads, and only for persons born before about 1905; later persons are drawings. So pictures are rooted on persons between 1700 and 1900. Never real user data.
- **Fill the view.** Pick the person whose view is rich (Umfeld: Johann Gottlieb Lindner, born 1758; fan: Hermann Otto Lindner; kinship: Walter ↔ Friederike Lindner, related in three ways). If the demo family lacks the case, add it to the demo family, not only to the picture.
- Store rules still hold: no logos or slogans inside screenshots; the caption carries the message.
- Light scheme, German for German listings, English for all others.

## How to build them

Recipe and scripts are in the project folder `store/source/` (Playwright captures from the dev web app at 1440×900, details clipped at device scale 3; `compose.cjs` lays cards on grounds and renders 2880×1800 PNG). Routes: `#/tree/{graph,fan,pedigree,circle}/<id>`, `#/person/<id>`, `#/kinship/<a>/<b>`, `#/numbers`, `#/media`. Shadow: `0 2px 6px rgba(29,28,26,.08), 0 30px 60px rgba(29,28,26,.16), 0 80px 140px rgba(29,28,26,.14)`. Grain: SVG `feTurbulence` (fractalNoise, 0.9, 2 octaves), desaturated, `mix-blend-mode: overlay`, opacity 0.22. Fonts from `apps/video/public/fonts`.

Show Manuel a contact sheet of the whole set before anything is uploaded.

## Check before it goes out

- [ ] Does the first sentence speak about the reader, and the second about simplicity?
- [ ] Is the privacy point in the fixed wording, once, after simplicity?
- [ ] Any "muss", any technology word, any price promise, any big word?
- [ ] Read aloud: would you say it like that to a person?
- [ ] Pictures: one idea each, at most one full window, grounds alternate, real portraits, nothing empty.
