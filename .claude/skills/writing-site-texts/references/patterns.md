# Patterns of machine-written text

What gives a text away as written by a language model, in German and English, with a plainer version. Collected in December 2026 from Wikipedia's "Signs of AI writing" (WikiProject AI Cleanup), the "humanizer" pattern list derived from it, Grammarly's and others' lists of overused AI words, and our own reading of German model output. The words in the first two sections are enforced by `apps/site/src/__tests__/wording.test.ts`.

Contents

1. Words
2. Phrases and run-ups
3. Sentence patterns
4. Structure of a page
5. Formatting and typography
6. Before and after

One word from these lists does not make a text machine-written. What gives it away is several of them together, and a text that says little with many words. Fix the cause (no concrete fact at hand) rather than swapping the word for a synonym.

## 1. Words

German words that models reach for far more often than people do:

| Avoid | Write instead |
| --- | --- |
| eintauchen, tauche ein | lesen, ansehen, sich einarbeiten |
| nahtlos | say what works: "ohne neue Eingabe", "in einem Schritt" |
| maßgeschneidert | "für …", or leave it out |
| Landschaft (of products, "die Genealogie-Landschaft") | "Programme", "Anbieter" |
| entscheidend, essenziell, unerlässlich, unverzichtbar | say what happens without it |
| vielfältig, facettenreich | name the things |
| spannend, faszinierend (as filler) | leave it out, or say what is surprising |
| Reise ("deine Reise in die Vergangenheit") | "Forschung", "Suche" |
| Schatz, Schatzkiste (for data) | "Daten", "Unterlagen" |
| umfassend, ganzheitlich | name what is covered |
| mühelos, kinderleicht, im Handumdrehen | say how many steps or minutes |
| revolutionär, bahnbrechend, innovativ | leave it out |
| robust, leistungsstark | name what it copes with |
| optimal, ideal | "gut für …", "passt, wenn …" |
| zudem, darüber hinaus, des Weiteren (at a sentence start, repeatedly) | "auch", or a new sentence without a link word |
| letztendlich, letztlich (as filler) | leave it out |
| Mehrwert | say what the reader gets |
| Fazit (as a heading that only repeats) | leave the section out, or end with advice |

English words of the same kind:

| Avoid | Write instead |
| --- | --- |
| delve, dive into, deep dive | look at, read |
| seamless, seamlessly | say what works without what |
| tapestry, landscape, realm | the plain noun |
| crucial, pivotal, vital, essential | what happens without it |
| robust, powerful, cutting-edge | what it copes with |
| leverage, utilize | use |
| foster, bolster, enhance, elevate | help, improve, or the concrete change |
| boasts, features, offers (for "has") | has |
| showcase, highlight, underscore | show, or leave it out |
| testament, enduring, timeless | leave it out |
| meticulous, intricate, nuanced | careful, detailed, or the detail itself |
| vibrant, rich (of history, heritage) | leave it out |
| navigate (a decision, the world of …) | choose, find |
| unlock, unleash, empower | let, help |
| moreover, furthermore, additionally (at a sentence start, repeatedly) | also, or nothing |
| ultimately, notably, importantly | leave it out |
| hassle-free, effortless, at your fingertips | the number of steps |

## 2. Phrases and run-ups

| Avoid | Why |
| --- | --- |
| In der heutigen (digitalen, schnelllebigen) Welt / In today's (fast-paced, digital) world | An opening that says nothing. Start with the answer. |
| Hier kommt X ins Spiel / That's where X comes in | Staged run-up. Name X in the first sentence. |
| Die Antwort ist einfach: / The answer is simple: | Give the answer. |
| Kurz gesagt / Kurzum / In short / In a nutshell | Usually followed by a repeat. Cut the repeat as well. |
| Egal ob … oder … / Ob … oder … – … / Whether you're a … or a … | A false range that flatters the reader. Name who it is for. |
| Es ist wichtig zu beachten, dass / It's worth noting that | Say the thing. |
| Lass uns … ansehen / Let's take a look at / Let's dive in | Text about the text. |
| In diesem Artikel / In this guide / Below you'll find | Text about the text. |
| Ich hoffe, das hilft / I hope this helps / Happy researching! | Chat residue. |
| spielt eine wichtige / zentrale Rolle / plays a key role | Significance talk. Say what it does. |
| ein Zeugnis für / a testament to | Significance talk. |
| nicht mehr wegzudenken / here to stay | Prediction without evidence. |
| Experten empfehlen / Viele Nutzer berichten / Studies show | Vague authority. Name the source or drop it. |

## 3. Sentence patterns

**Negative parallelism.** "Nicht nur X, sondern auch Y", "Es geht nicht um X, sondern um Y", "not just X, but Y", "It's not X. It's Y." Models use it to sound weighty. Write "X und Y", or say Y alone.

- Avoid: Urahn ist nicht nur ein Stammbaum-Programm, sondern ein Archiv für deine Familiengeschichte.
- Better: In Urahn legst du zu jeder Person Quellen, Fotos und Dokumente ab.

**Reflex triplets.** Three adjectives or three clauses because three sounds complete: "schnell, sicher und einfach", "Für wen sich welches eignet, was es kostet und wo es läuft". Keep the list only when there really are three things and each matters; otherwise name the one that does.

**Explaining tail.** A participle or "was"-clause that interprets the sentence: "…, was zeigt, wie sehr Familien heute Wert auf Datenschutz legen", "…, ensuring your data stays safe", "…, highlighting the importance of …". Delete the tail. If the point matters, make it a sentence with a fact.

**Copula avoidance.** "dient als", "stellt … dar", "fungiert als", "bietet … an", "serves as", "stands as", "represents". Write "ist" and "hat".

**Significance inflation.** "markiert einen Wendepunkt", "setzt neue Maßstäbe", "reflects broader trends", "an evolving landscape". Say what changed and since when.

**Even rhythm.** Every sentence 12 to 18 words, each ending on a neat clause. Mix: a short sentence after a long one; a question when the reader would ask one.

**Elegant variation.** Program, then tool, then solution, then software for the same thing. Readers wonder whether these are different things. Keep one word.

**Hedging stacks.** "kann unter Umständen möglicherweise", "may potentially". One hedge, where the uncertainty is real, with its reason.

**Colon that stages the point.** A short setup, a colon, then the clause that delivers: "Neutral bin ich trotzdem nicht: Ich entwickle ein Programm, das ohne Portal auskommt.", "Du musst dich nicht festlegen: Mit einer Projektdatei …", "Kirchenbuch, Standesamt, Familienbibel: Zu jedem Ereignis …", "I'm not neutral all the same: I build …". It is the written form of a pause for effect. A colon may introduce a list, an example, a label or a quote; never a sentence that could stand after a full stop. Say the point plainly, in the order a person would: "Ich entwickle Urahn und bin deshalb nicht neutral." The test catches a colon followed by a pronoun or adverb ("Ich", "Du", "Dort", "Dann"); the other cases need reading.

**Inversion for effect.** Fronting the predicate to make a sentence sound weighty: "Neutral bin ich trotzdem nicht", "Gefragt ist hier vor allem …", "Gone are the days …". Use normal word order.

**Pseudo-contrast.** "trotzdem", "dennoch", "all the same", "still" where nothing was said that it contrasts with. Delete it, or say what the contrast is.

**Roundabout infinitive tails.** "…, ohne deine Forschung neu einzugeben", "…, um sicherzustellen, dass …", "without typing your research in again". They pack an abstract noun ("Forschung" for the data) into a clause that hangs off the sentence. Make it a main clause with the concrete thing: "Du kannst also später das Programm wechseln und deine Daten mitnehmen."

**Things that act like people.** Data and programs that "einziehen", "ausziehen", "auskommen", "zurechtkommen", "move in", "live": "Dein Stammbaum zieht aus einem anderen Programm ein". Say what the reader does: "Du übernimmst deinen Stammbaum aus einem anderen Programm."

**Stylised endings.** A clause that closes a sentence with a flourish instead of a fact: "dort, wo du ihn hinlegst", "wo sie hingehören", "bleibt, wie sie war", "stays where you put it", "at no cost at all". Replace it with the fact: "bleibt auf deinem Gerät", "Urahn verändert die Datei nicht".

**"X wie Y" pairs.** "auf dem Rechner wie auf dem Handy", "für die Web-App wie für die Desktop-App", "alike". Write "und".

**Fragments for rhythm.** A sentence that starts with "Und" or is a bare phrase after a full one ("Und für alle, die …"). Join it or give it a verb.

**Rhetorical question plus answer** as an opener: "Wie behältst du den Überblick? Ganz einfach: …". Ask only questions a reader actually asks, as headings.

## 4. Structure of a page

- **Generic intro and outro.** An introduction that announces what follows and a "Fazit" that repeats it. Cut both. The lead answers the question; the page ends with the last useful fact or a next step.
- **"Challenges and outlook".** "Trotz einiger Herausforderungen …" followed by an optimistic outlook. Say what does not work yet, plainly, where it belongs.
- **Bold lead-ins.** Lists where each item starts with a bolded word and a colon ("**Datenschutz:** …"). Use a heading or a definition list (`dl.facts`) where a label is needed, plain sentences otherwise.
- **Everything as a list.** Prose carries reasons and connections; lists are for steps and for things of the same kind.
- **Headings as teasers.** "Das Geheimnis guter Ahnenforschung", "Why it matters". Use the question people ask or the plain noun.
- **Same structure everywhere.** Every section with three paragraphs, every paragraph with three sentences. Let the content decide the length.

## 5. Formatting and typography

- No emoji in headings or lists.
- English headings in sentence case, not Title Case.
- No dash set off by spaces as a sentence connector (also enforced in the app's locale test). Use a full stop, a colon or a comma.
- German quotes „…“ for labels and quotes. English uses curly quotes on this site, the same as in the app.
- Do not bold random phrases inside a paragraph.

## 6. Before and after

Avoid:

> In der heutigen digitalen Welt spielt der Schutz persönlicher Daten eine entscheidende Rolle. Egal ob Einsteiger oder erfahrene Forscherin: Urahn bietet dir eine nahtlose, sichere und intuitive Lösung, die nicht nur deine Daten schützt, sondern auch deine Familiengeschichte lebendig werden lässt.

Better:

> Urahn speichert deinen Stammbaum auf deinem Gerät. Es gibt kein Konto, und keine Daten gehen an einen Server. Eine GEDCOM-Datei aus Ancestry oder MyHeritage liest es in einem Schritt ein.

Avoid:

> Die Anbieter stehen nach dem Alphabet. Neutral bin ich trotzdem nicht: Ich entwickle ein Programm, das ohne Portal auskommt.

Better:

> Die Anbieter stehen nach dem Alphabet. Ich entwickle Urahn und bin deshalb nicht neutral.

Avoid:

> Whether you're just starting out or a seasoned genealogist, choosing the right family tree software is crucial. Let's dive into the top options and explore their key features.

Better:

> Six programs keep your family tree on your own computer. They differ in price, in the systems they run on and in how much they do. All six read and write GEDCOM, so you can switch later.
