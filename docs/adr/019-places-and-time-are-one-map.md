# ADR 019 — Places and time are one map

**Status:** accepted · 2026-12-24

**Context.** Manuel asked for the places to be used better: motion for persons with several places, a closer tie between a profile and its map, a way from the drawn trees to a map. Until then a map was a picture beside the data: the "Lebensweg" of a profile stood far below the timeline that tells the same events, the trees knew no places, a family and a place said nothing about who moved. A place in genealogy nearly always has a date, so showing one without the other leaves out half of it.

**Decision.**

- **One stage, four uses.** `components/map/map-stage.tsx` is a map persons stand on. The camera (`camera.ts`, `view.ts`) is ours and is plain numbers; pins are elements of the page and lines are drawn on one canvas over it, so persons are links with their hover card and menu. MapLibre (`ground.tsx`) only draws the picture underneath and takes the gestures. Without it (maps off, offline, no WebGL) everything still stands there on paper with a grid of degrees.
- **One clock.** `lib/playhead.ts` is a number that runs. Everything a moment shows follows from that number by pure functions (`journey-play.ts`, `tree-map/lives.ts`), so lines, faces, caption and slider cannot disagree, and no machine or flags are needed (ADR 018).
- **Person:** the timeline and the map stand side by side; the stops have the same numbers in both, and pointing at one marks the other. "Lebensweg abspielen" sends the portrait along.
- **Tree:** "Karte" is the fifth kind of tree (key 5). Without a year everybody stands where their life began, lines lead from the parents' places to the children's. With a year it shows who was alive and where; the years can be played. Persons glide between it and the other trees (ADR 009). Whose places it shows (`people`) and the year (`year`) are in the address. It is not edited: a place is changed at its event.
- **Family:** both lives up to the wedding, then together.
- **Place:** who came from where, and who went where.
- **Nothing is claimed that is not entered.** A person stands at the last place an event of theirs, or the birth of a child, names. Wide dates ("after 1900") move nobody. An event marked as not having happened is left out. The section on a place says that a move is read from the order of events.
- **Large trees.** Places that would lie on each other are one, named after the place most lives touch, so names stay while the years run; at most twelve faces travel at once, the rest are dots. The map opens with where most of the family is; "show all" shows the rest.

**What it means for citations, conflicting values and search.** The maps only read: they show the first birth and the events as entered, a second value stays on the profile with its citations, and nothing new is searched.

**Consequences.** `JourneyMap` is gone. `MapFrame` stays for single places and the register. Tiles are still asked for only while a map is on screen (ADR 008); which year or person is shown never leaves the device. Maps of the past (borders, old names) are not built.
