# ADR 017 — One voice and one look for everything that goes out

**Status:** accepted · 2026-12-14 · Manuel's direction, from three rounds on the Microsoft Store listing

**Context.** The first Store listing (2026-12-09) opened with where the data is stored and named SQLite and GEDZIP; its screenshots were four full windows from the site. Manuel called the text "sehr mittelmäßig" ("Interessiert da irgend jemanden, dass das SQLite verwendet?") and the pictures "lahm". A look at how others write there showed the same faults: listings start with runtime requirements or limits of a demo, or stay vague. What people who keep a tree on their own computer expect is plain: the file is theirs, it works without the net, sources stay at the claims, an exchange loses nothing. Over three rounds Manuel then set what Urahn says first and how it sounds, and asked that this hold for every text and picture that leaves the project.

**Decision.**

1. **Simplicity comes first, privacy second.** Urahn's main argument, everywhere, is that it is simple because its handling is thought through and consistent (users have said so). "Stays with you" follows, a little less heavy. The special things of the work itself come after.
2. **Privacy has one wording.** "Dein Stammbaum bleibt bei dir: kein Konto, keine Cloud." (heading "Bleibt bei dir"; the other languages in the skill). The earlier forms ("auf deinem eigenen Rechner lassen", "liegt auf deinem Gerät") sounded wooden and are no longer used in a pitch. Pages that answer where a tree is stored keep naming the place exactly.
3. **The tone** starts from the reader's question, lets the reader act, never says "muss", allows a light closing ("ohne Popup-Chaos"), and keeps technology, price promises ("ohne Abo": pricing after the beta is open), competitor names and big words out of a pitch. "Viele Blicke", not a count.
4. **Pictures** show details. At most one picture of a set shows the whole window; the others carry one idea each on a pastel ground, in perspective, with soft shadow and grain, as the tutorial videos do. A word that is the point is set as type on the ground, not in a chip. Real historical portraits where the licence allows, so pictures are rooted on persons of 1700 to 1900. A view that looks empty is filled in the demo family itself.
5. **Where it is written down.** The rules are the skill `.claude/skills/outgoing-voice-and-visuals`; the approved Store listing in five languages is its reference text (`docs/store/microsoft-store-listing.md`). `writing-site-texts` and the social skill keep their own subjects and yield to it on tone and order.

**Consequences.** The site's hero, meta description and the block "Deine Daten bleiben bei dir" were brought to this wording in five languages; Store listing, directory entries, social bios and press texts follow as they are next touched. A new outgoing text is checked against the skill's list. Nothing here changes what the app does: D-67 and the privacy page stay the facts the wording rests on.

**Not decided.** Whether the app's own welcome takes the opening line; modern portraits (model-released or generated) for persons after 1905.
