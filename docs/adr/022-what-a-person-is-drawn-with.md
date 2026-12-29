# ADR 022: What a person is drawn with

Status: accepted (2026-12-26)

## Context

List, tree, map and time show the same persons (ADR 020), and the trees share one drawing (ADR 021). The list still looked like something else. A first answer gave it the box of the trees, row by row. Manuel found that overdone: the views need not look the same, they should relate to each other on purpose, by quoting, and be composed from primitives, tokens and behaviours as each of them needs it.

## Decision

A person has no single look but a small vocabulary. A view composes its own form from it and invents no second version of a part.

**Tokens** (`styles.css`, "What a person is drawn with"), all from one colour, `--tint` (`useTints`):

| Token | For |
| --- | --- |
| `--person-wash` | a ground to read on (the box) |
| `--person-soft` | a ground for a few words (a bar with a name in it) |
| `--person-mid` | a shape that says something by its size (a bar) |
| `--person-full` | all there is to see of somebody (a field from afar) |
| `--person-edge` | the edge of a box |
| `--person-rim` | the rim of a face without a box; the accent for whoever is chosen |

Pointing at a bar goes one step up.

**Parts**: the face (`PersonAvatar`, with `.urahn-rim` where no box stands around it), the name, sex dot and dates (`DatesLine`), the line that joins a couple, the dashed ring for somebody unknown (`NameMark`).

**Behaviours**: the link with its preview and menu (`usePersonLink`), pale when not looked for (`usePale`), the colour (`useTints`), who is chosen (`useTreeRootId`), and identity between views (`CARRIES`, `flight.ts`): the face stays the same all the way, the words are held to it and give way to the new ones, and the shape around them (box, bar, none) grows or goes.

**What each view composes:**

| View | Form | Why it differs |
| --- | --- | --- |
| Tree | box: wash, edge, face, name, dates | lines need something to end at |
| Fan | the box bent | its place is an angle |
| Whole family, far away | dot, then face with rim, then the box | room |
| Time | bar as long as the life, close up with face and name | the length is what it says |
| Map | face with rim, or dots | the place is what it says |
| List of persons | face with rim and name, no box; dates in columns | it is read down its columns |
| List of families | two faces with rims, joined; both names | a row is a couple |

## Consequences

- A new view names what it takes from the table, and gives a reason for what it draws in another way.
- A colour for a person is one of the tokens; no `color-mix` with `--tint` elsewhere.
- Citations, conflicting values and search are not touched.
