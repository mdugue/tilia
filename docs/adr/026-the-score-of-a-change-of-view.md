# ADR 026: The score of a change of view

Status: accepted (2026-12-29); adds what flies and when to ADR 025, whose rules on starting at the press and on who runs the flight stay

## Context

Since ADR 025 the changes between list, tree, map and time were quick, but Manuel found them unmotivated: at times only faces and dots flew about, sometimes to a place where their dot stood already. Filmed at an eighth of the speed there were four causes:

- **Only a mark for the person flew.** The names cross-faded or were left out, rows and bars had theirs in the new view from the start, and a dot on its way to a bar was stretched to an ellipse.
- **The target was there first.** A crowd draws its persons in a few strokes, so the dot somebody flew to could not be left out.
- **The rest did not take part.** Lines, columns, names of places and the tools stood there before anybody had arrived.
- **One beat for all.** Everybody left and arrived at the same moment.

## Decision

1. **The whole person goes** (`views/tree/shapes.ts`, `flight.ts`). Each part of a person becomes its counterpart: the box, bar or dot they stand on; the face; and each word of the name by itself, so "Sabine" goes from behind the comma in "Wolf, Sabine" to the front in the tree. A part only one end has fades while it goes along with the others. Nothing round is stretched: between a dot or a face and a bar, one round end stays with the face and the other runs out along the years.
2. **A place is empty until its person is there.** Whoever is on their way to a crowd is an element of their own in it (`useOwnDots`, `OwnDots`) and hidden like every other target (`data-flies`). Those in the air stay in the layer until everybody has arrived.
3. **The changes have a score** (`views/tree/choreography.ts`), with a delay for every part:

   | From (ms) | What |
   | --- | --- |
   | press | persons lift off, the old view fades |
   | 0 (the next view is drawn) | its ground comes: axis, headings, map |
   | 0 to 180 | persons set off in a wave, each 400 long: from the chosen person outwards, else from the top down; at one single place from its middle |
   | 200 to 380 | what belongs to a place follows the same wave: the rest of a row, persons who were not in sight before; the lines grow out of where the wave began |
   | 350 | what is said about it and what lies over it rises: names of places, unions, tools, life card |
   | 590 | everybody is there |

4. **A view says what its parts are, not when they come**: `data-name` on the name, `data-scene="lines"` on lines, `data-scene="last"` on what is said about persons and places. Everything else is ground and comes with the pane (`.urahn-lens-in`), which is held back until the persons set off.

Within one view (the zoom of the time) everybody goes at once and nothing else moves.

## Consequences

- A change takes about 0.8 s on a desktop from the press to the last arrival, 0.2 s more than before; most of the view can be read after 0.5 s. With reduced motion nothing changes: the new view is simply there.
- More elements are in the air, up to about six for each person. They are only as many as before (160, on a phone 90), and only `transform` and `opacity` move. The one exception are the lines of a tree of up to 400, which are uncovered by a growing circle.
- A new view of the family needs these marks, else its names fade instead of moving and its lines are there too early.
- Nothing changes for citations, conflicting values and search.
