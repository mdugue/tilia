# ADR 021 — One picture for every tree

**Status:** accepted · 2026-12-26 · replaces the parts of ADR 010 and ADR 013 that say who draws and moves nodes and charts

**Context.** "Alle", "Verwandte", "Vorfahren", fan and Umfeld are one tree since D-177, yet three programs drew it: the graph with elements and lines, fan and pedigree with an SVG scene, everybody with dots. Each had boxes, line weights, zoom steps and a motion of its own, and between two of them the page could only take a picture of the whole and fade. Manuel asked for the same boxes and lines at the same zoom everywhere, and for what one would build from scratch; the answer was one drawing for all, and he wanted it at once.

**Decision.**

- **An arrangement is data** (`TreePicture` in `views/tree/picture/types.ts`): persons and other parts at their places, lines between them, the bounds, and the few things that belong to it alone (rings, legend, minimap). Each arrangement has a source that works it out from the snapshot and hands it to the page (`usePicture`): `EveryoneSource`, `RelativesSource`, `ChartSource`, `CircleSource`. A source draws no person and no line.
- **One drawing** (`TreeCanvas`, `picture/canvas.tsx`). `PersonPartView` is every person, `Lines` every line, `PartShell` places both. How much of a person is seen goes by their size on screen alone (`picture/detail.ts`, `family/person-size.ts`).
- **A key is the thing itself.** `p:<person>`, `u:<family>`, `s:…` for an empty place are the same in every arrangement. Somebody who is an ancestor twice has `#2` behind the second. So "who is in both pictures" is a question about keys, not about the kinds of pictures.
- **One motion** (`picture/motion.ts` plans, pure and tested; `picture/use-motion.ts` runs it on the shared `glide`). What the next picture lacks fades first. Another person, another arrangement or the edit mode is a new picture: the view stands where it starts at once, and everybody goes there from where they were on screen, so in the end the new person is in the middle. Another branch of the same tree is not: what was pressed stays where it is, and the view follows to what is new.
- **Lines stay with the persons they join.** A line both pictures have bends point by point; one between two persons who were there before starts at those two.
- **From a box to a dot or a bent card** two looks have to meet. The person as they were goes along as a guest: the outline bends from one shape into the other (`picture/outline.ts`), the old words go, the new ones come. At most 150 guests, and above 900 moving parts the new picture simply fades in.
- **Nobody is an element for nothing.** Everybody at once stays a drawing of a few strokes (`everyone/crowd.tsx`); only who is near enough for a face is an element, as before.

**Where a difference stays, because it says something.** In the fan the card is bent. In the time a person is a bar, since its length is their life. On the map the place decides. A dashed line is a child that is not a biological one, or leads to an empty place. The list is a table.

**Weighed.** Drawing everything on one bitmap would be fast at any size, but the persons would no longer be links: no find in page, no keyboard, no screen reader. Keeping three programs and copying their looks onto each other had just been done (D-178), and the next change would have had to be made three times again.

**What it means for citations, conflicting values and search.** Nothing changes: the pictures only read, take the same value where dates conflict, and the search marks the same persons in each of them.

**Consequences.** A new arrangement is a new source and nothing else; its transitions to all others come with it. The page and its canvas stay while the arrangement changes. Posters keep their own drawing (D-157): paper has other needs than a screen.
