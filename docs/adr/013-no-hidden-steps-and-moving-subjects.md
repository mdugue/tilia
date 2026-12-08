# ADR 013 — Nothing behind two steps; a new subject always glides into the middle

**Status:** accepted · 2026-12-08 · Manuel's rules, given while reviewing the circle ("Umfeld", D-75)

**Context.** Two things Manuel found in one evening, both older than the circle:

1. The godparents of a baptism could only be changed on the edit page by unfolding the event (a bare chevron) and then pressing "Beteiligte & Belege …", which opened a dialog with its own "Übernehmen". Neither the circle on the profile nor the event said that the people were there. In his words: "Erst aufklappen und dann noch ein Popup ist ja grauenhaft. Sowas immer vermeiden."
2. In the circle view a press on another person swapped the drawing at once: the person was not brought to the middle and nothing moved. "Das erwarten wir eigentlich immer."

**Decision.**

- **Nothing that belongs to a record hides behind two steps.** What is edited on a record page is edited where it is read, in the same draft (`change`), not in a dialog reached through an unfolding. The people at an event are rows right under the event on the edit page (`components/editors/event-people.tsx`, `EventPeopleEdit`), with a way to add the next that names the likely role ("Pate/Patin hinzufügen", "Trauzeuge/Trauzeugin hinzufügen"). It is in sight for the kinds of event that gather people (baptism, confirmation, wedding, burial) and for every event that already has some; for other kinds it is among the unfolded details. While reading, an event names its people under its row (`EventPeopleLine`) instead of keeping them behind the row's unfolding. The person search, the one dialog that stays, can keep a typed name as a name only ("„…“ nur als Name eintragen") besides creating a person. The event dialog (`event-dialog.tsx`, `event-form.tsx`, `participants-editor.tsx`) is gone.
- **Where hiding is right, the trigger says what is behind it.** An unfolding or a dialog that holds data names it, with a count or the first names ("Paten: Carl, Anna"), never only a generic "… mehr" or "Details".
- **A new subject glides into the middle, in every view.** Whenever the person (or record) a view is built around changes in place, the motion follows the tree's beats (`useStaged` and `glide` in `views/tree/glide.ts`): what the next picture does not have fades first; the pressed person keeps their place on screen (`controller.hold`) while everyone both pictures share glides to their new place; what is new appears as they arrive; and the view then glides to centre the new subject (`controller.start`). The graph (`view/use-motion.ts`), fan chart and pedigree (`fan/use-chart-motion.ts`) and now the circle (`views/circle/use-circle-motion.ts`) do this. A view that changes its subject without it is a bug. Reduced motion shows the new picture at once and still centres it.

**Consequences / rules.**

- A new editable fact goes where its record is read on the edit page, in its draft; no new dialog with "Übernehmen" for what a page edits.
- A new view whose subject can change in place plans its motion with the shared beats and centres the new subject; no hard cut, no `key` that remounts it.
- Both rules are in `AGENTS.md` ("Record pages" and "Tree views").
