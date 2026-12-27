# ADR 023: One rule for zooming and for how a view opens

Status: accepted (2026-12-26)

## Context

The views of the family share their persons (ADR 020), their drawing (ADR 021) and their vocabulary (ADR 022), but each had its own idea of zooming: other steps for + and −, another largest size, another size from which names were shown, another way to open. The buttons zoomed about the middle of the window, often into empty space, and the life card lay over persons a view had just shown "whole". Manuel found it unpolished: "wann welche Zoom-Stufen verwendet werden, wann welcher Default greift".

## Decision

1. **A view opens whole as long as there is a name to read in each box** (48 px, `OPENING.whole`). Where that is not possible it opens around the chosen person, with parents, partners and children in view if they fit (`near`). "Alle" always opens whole, for small and large families alike.
2. **The same size on screen shows the same amount**, in every tree (`boxDetailAt`): below 48 px a dot (a field in the fan), from there the face and the first name, from 112 px everything. The bent cards of the fan follow the same steps.
3. **A box grows to one and a half times its size**, the fan to twice, and further only where smaller persons could not be read otherwise (`closestZoom`).
4. **One step** for +, − and a double press, in trees, map and time (`ZOOM_STEP`, 1.6).
5. **Buttons and keys hold somebody**: the chosen person if they are in view, else whoever is nearest to the middle. They keep their place, and are brought in whole where they would grow over the edge (`zoomAround`, `keepIn`). A wheel or a pinch holds what is under the hand, as before.
6. **"0" is the fit button.** "Zur Person" stands in every view as soon as somebody is chosen.
7. **What lies over a picture counts** (`covers`, `freeFrame`): whatever is fitted, opened or gone to finds its place beside the life card and above the tools of a phone.
8. **The map opens with the place of the chosen person in it**, however far off that is.

_(Replaced by ADR 025: they lift off at the press, and no page change of the browser takes part.)_ **From one view to the next there are three beats:** the old page fades, whoever is in both views stands still until it is gone and then moves, and what is new comes as they arrive (`carry.ts`). A picture that has to be laid out first ends the page change of the browser early, because its images would lie over those who fly.

## Consequences

- A new view takes these numbers and options and brings none of its own. A difference has to say something, as the fan's larger limit does: its letters are small.
- The time keeps an axis of years that only stretches sideways; it shares the step and the buttons, not the sizes.
- In a very large family "Alle" opens with dots, which become boxes by the same steps (ADR 024).
- Citations, conflicting values and search are not touched.
