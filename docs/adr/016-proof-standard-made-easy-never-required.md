# ADR 016 — The Genealogical Proof Standard: made easy, never required

**Status:** accepted · 2026-12-11 · Manuel's direction, after the concept on citations ("Belege und Quellen")

**Context.** Careful family history has a yardstick: the Genealogical Proof Standard (GPS) of the Board for Certification of Genealogists. It has five parts: a reasonably exhaustive search, complete and accurate citations, analysis and correlation of the evidence, resolution of conflicting evidence, and a soundly reasoned, written conclusion. Manuel wants Urahn to follow it as a matter of course, as its self-understanding, not as a feature that is advertised or that makes simple work harder. Most people who open Urahn want to enter names and dates; some keep trees of thousands of persons for a whole family; a few work to the standard in full. All three must feel at home.

**Decision.** Urahn is built so that working to the GPS is easy, and nothing in the app requires it. Each part of the standard is asked in the app as a plain question, without the term:

| Part of the GPS | The question in the app | Where it lives |
| --- | --- | --- |
| 1. Reasonably exhaustive search | Where have I looked? | the filter "Ohne Belege", the check "Noch keine Belege" |
| 2. Complete citations | How do you know? | A citation at the claim it supports (the citations concept) |
| 3. Analysis and correlation | How good is this? | Reliability as two plain questions on a citation, GEDCOM `QUAY` worked out from them |
| 4. Resolution of conflicts | What if sources disagree? | Several events of one kind with one preferred (`is_primary`), several names |
| 5. Written conclusion | Why do you think so? | A note at the claim |

Five rules follow, for every concept that touches facts, citations, search or merging:

1. **Nothing blocks.** No part of the standard makes a field required, asks a question before Save or puts a step in the way of entering a fact.
2. **Citable where it stands.** Every claim that can be entered can be cited in the same place, in the same draft, without a menu with a dialog behind it (ADR 013).
3. **Nothing is lost.** Import, merging and editing never drop a differing value or a citation: two births stay two births until the user decides which one holds (`store/merge.ts`), and GEDCOM carries all of it there and back (ADR 003).
4. **No nagging.** No warning on every row, no "GPS score" or percentage, no badges. What is missing is found where one looks for it: a filter, the check, a figure on "Familie in Zahlen".
5. **It holds at 5,000 persons.** A hint that helps with 48 persons must not become a wall of reminders with 5,000; filters and counts, not lists of faults.

The depth comes in levels, each opened by the user:

1. Entering: name, date, place, parents. Everyone, always.
2. A quiet sign: a cited claim shows a small mark with the number of its citations; an uncited one shows nothing, no red.
3. Citing: while editing, a citation is a row under its claim; one that already appears on the page is taken over with one click.
4. Thorough: the reliability questions, a second value with its reason, a note of where one searched, behind the row's unfolding, whose trigger says what it holds (ADR 013).

Urahn never reads a source's text to propose what it supports, and never suggests a citation nobody has seen: whether an entry says something is decided by the person who reads it (and D-67 forbids sending it anywhere).

**Consequences / rules.**

- Outside the app we say "built to the Genealogical Proof Standard" or "helps you work to it", never "certified" or "compliant": the BCG certifies people, not programs. German texts lead with plain words ("sauber belegen") and name the standard as a reference; English texts may name it first.
- Every new concept says in one sentence what it means for citations, conflicting values and search. The question is in `AGENTS.md` ("Who works with Urahn").
- Not built yet: searches in public databases started from a profile or a place ("Weitersuchen"), citations at names and parents in the app, the reliability questions, a second value shown as such ("2 Angaben"), a note of a search without a result, turning a link found through "Weitersuchen" into a citation.
