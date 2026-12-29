# ADR 025: From one view of the family to the next

Status: accepted (2026-12-27); what flies and in which order is now ADR 026; replaces the three beats of ADR 023 and, between the lenses, the view transition of ADR 009

## Context

List, tree, map and time show the same persons, and each person keeps their identity on the way from one to the other. Manuel still found the changes "not really fluid". Measured frame by frame in the production build there were three causes:

- **Nothing happened after the press.** The old view stood until the next one was worked out: 90 to 420 ms on a desktop, 340 to 880 ms on a phone with a quarter of the speed.
- **It froze on the way.** The flight was moved by script, frame by frame, while the next view was still being drawn and the map was starting. Gaps of up to 385 ms fell into the middle of it.
- **The frame blinked.** Every view brought its own page header and toolbar, and the browser's view transition photographed and exchanged them, though they show the same.

## Decision

1. **The press is the start.** When the address changes, everybody in sight is copied into one layer above the page (`views/tree/flight.ts`), the old view fades from under them, and the switch marks the new view. Nothing of the next view is needed for that.
2. **The next view decides when they fly, not whether.** Once it has drawn somebody, before it is painted, they fly to their places while it appears. Who presses on in between takes those in the air along from where they are, also when the view in between never got as far as being drawn.
3. **The browser runs the flight.** Only `transform` and `opacity`, handed over once through the Web Animations API. What the page is busy with cannot stop it. All reading of the page comes before all writing.
4. **What stays is the same element.** One `Page` holds header, toolbar and body for all lenses; a lens puts its own parts into slots (`views/family/bar-slot.tsx`). There is no view transition between lenses, so it is the same in every browser.
5. **Heavy work waits, light work comes early.** The picture of a map starts after the arrival (`lib/arrival.ts`). While one lens is read, the code of the others is fetched and the tree laid out (`views/family/ahead.ts`).

At most 160 persons fly, 90 on a phone; the others go and come with their view. With reduced motion nobody flies.

## Consequences

- On a desktop persons lift off within about 10 ms of the press and have arrived after about 0.6 s, also in the family of 2,963. On the slowed phone they arrive after about one second, 1.4 s at worst in the large family.
- A lens cannot be a page of its own any more; what it needs in the header goes through the slots.
- While persons are in the air their places in the new view are hidden (`data-flies`). Whatever ends a flight has to show them again (`Crossing.end`).
- Nothing changes for citations, conflicting values and search.
