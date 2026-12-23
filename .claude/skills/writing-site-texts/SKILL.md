---
name: writing-site-texts
description: Writes and reviews the public texts of urahn.app (apps/site/src/content, in all five languages) so they read as written by a person and not by a language model, and so they answer what people search for. Use when adding or changing any page, guide, comparison, FAQ answer, meta description or alt text of the site, when writing an article or a new page candidate, or when asked whether a text sounds like AI.
---

# Writing site texts

The site speaks for one person who builds Urahn and does family history. A reader should feel that someone checked every fact, and never that a text was produced to fill a page. Search engines and AI answers quote single sentences, so each sentence must also be true and clear on its own.

## The voice

What Urahn says first and how it words privacy is set for all outgoing texts in the `outgoing-voice-and-visuals` skill (ADR 017); read it before a hero, a meta description or any text that pitches.

- German: "du", plain and friendly, no slang. English: British spelling, contractions ("you'll", "it's"), sentence case in headings.
- Say what a thing is or does: "ist", "hat", "liegt", "kostet". Not "dient als", "stellt … dar", "bietet", "verfügt über", "serves as", "boasts", "features".
- Concrete beats grand. A number, a price with its date, a button label, a file extension, a place. If a sentence would fit any product, delete it or make it specific.
- Write what you know and say where it comes from ("laut Ancestrys Hilfeseite", "Stand Dezember 2026"). Leave out what you cannot check. Never invent a user, a quote, a number or an experience.
- Be fair. Name where another program is better; a comparison that only praises Urahn is not believed.
- An opinion is allowed when it is marked as one and signed: "Ich würde …" on a page with a byline, never an anonymous "Experten empfehlen".
- Sentences vary. Some are long and carry a reason, some are four words. Do not write a page of sentences that are all twelve to eighteen words long.
- End when the content ends. No summary that repeats the page, no closing line that sounds like a slogan.

## How to write a page

1. Look up the page's search terms in `apps/site/docs/keywords.md`. The main term goes into the title, the first sentence, the description and one heading, in the words people type. Do not repeat it beyond that.
2. Put the answer first: the lead answers the title's question in at most two sentences, without the page around it.
3. Draft from your notes of facts: who, what, where, how much, as of when.
4. Run the checks below, fix, and run them again until nothing is left. Then read the page aloud in the browser (`bun run --filter @urahn/site dev`). Wherever you would not say it like that to a person, rewrite it.

## Checks

Run `bun test apps/site`. `apps/site/src/__tests__/wording.test.ts` holds the words and phrases that mark machine text in both languages and fails with the path of the text that uses one. A new pattern you notice goes into that list, not only into your head.

The test cannot see everything. Read each text against this list:

- [ ] No significance talk: "entscheidend", "spielt eine wichtige Rolle", "unverzichtbar", "a testament to", "plays a vital role", "in today's world".
- [ ] No staged run-up before the point: "Hier kommt X ins Spiel", "Die Antwort ist einfach:", "Kurz gesagt", "Here's the thing", "Let's dive in".
- [ ] No "nicht nur … sondern auch" and no "nicht X, sondern Y" used as a figure of speech. A plain "nicht" is fine.
- [ ] No colon that stages a point ("Neutral bin ich nicht: Ich …"). A colon introduces a list, an example, a label or a quote. Normal word order, no inversion for effect, no "trotzdem" without a contrast.
- [ ] No roundabout tails ("…, ohne deine Forschung neu einzugeben") and no data or programs that act like people ("zieht ein", "auskommt"). Main clause, concrete noun, the reader as subject.
- [ ] No stylised endings ("dort, wo du ihn hinlegst", "bleibt, wie sie war"). End on the fact.
- [ ] No reflex triplets ("schnell, einfach und sicher"). List what there is; two or four are fine.
- [ ] No tail that explains what the sentence meant ("…, was zeigt, wie wichtig …", "…, ensuring that …").
- [ ] No vague authorities ("Viele Nutzer sagen", "Experten raten", "studies show").
- [ ] No text about the text ("In diesem Artikel", "Die folgende Tabelle zeigt", "Below you'll find").
- [ ] No synonyms swapped in for variety. A thing keeps its name: "Programm" stays "Programm".
- [ ] No three sentences in a row that start alike, no row of list items that all start "Alle, die …".
- [ ] Headings in German are what people ask or the plain noun, not a teaser. No emoji, no colon titles ("GEDCOM: Der ultimative Guide").
- [ ] Lists hold facts, not bolded lead-ins followed by a colon.
- [ ] Typography: German quotes „…“, English curly quotes as elsewhere on the site, no dash set off by spaces, a non-breaking space in "z. B." and before units where the line must not break.

[references/patterns.md](references/patterns.md) explains each pattern with German and English examples and better versions. Read it before a larger text and whenever the test fails and the better wording is not obvious.

## Pages with a byline

Guides and comparisons carry the author (Manuel Dugué, with photo) and the date of the last real change (`apps/site/src/articles.ts`). Change `modified` only when the content changed, never to look fresh. The first person singular is right on these pages ("Ich habe die Preise am … nachgesehen"); elsewhere the site speaks as Urahn.

## Pictures

Screenshots come from the web app with the demo family (light and dark, both languages, `public/shots`, see `apps/site/README.md`). Each picture has an alt text that says what it shows and a caption that says why it is there. No screenshots of other companies' sites: they show logins and personal data, and they age. Show their way through menus as a click path (`path` on a guide step) instead.
