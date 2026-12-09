# ADR 014 — An event is edited in the life of each of its principals

**Status:** accepted · 2026-12-08 · after Manuel's question why godparents could be edited at a baptism in the life but witnesses at a wedding could not (D-75); the reasoning is in the doc "Ereignisse in Urahn: Modell, Orte, Bearbeitung" (https://claude.ai/artifact/A61XMazHVAETQfzUvzkB3t)

**Context.** An event is one row in `events`, its people are rows in `event_participants` with a role, and an event of a couple carries the `family_id`, whose partners are then its principals (GEDCOM `INDI` and `FAM` events, `ASSO`). The model was right; the pages were not. The person's edit page had three ways to edit an event (birth and death in `vitals`, others in `eventEdits`, new ones in `addedEvents`, whose people could only be added after saving), showed the events of the person's unions as grey text ("changed on its own page"), and offered no way to cite a source for an event. The family page edited the same wedding through `change` and `useRowEdits`, with its witnesses. Four variants were weighed: an event page of its own with a register (one more step for every baptism, against ADR 013), editing only at the owner (the break Manuel found), editing in place wherever one is a principal, and editing everywhere, also as a godparent (a godparent would change someone else's baptism).

**Decision.**

- **Whoever is a principal of an event edits it in place, in their own life.** On a person's edit page every event they are a principal of is a row of fields, the events of their unions as well; on the family page the union's events. Both are `EventEditRow` (`views/person/record/event-row.tsx`). What the person only attended (godparent at another baptism) and what happened to relatives (the birth of a child) stay context with the way to the principal.
- **The same row can do the same everywhere**: type, date, place, value, description, cause, people (`EventPeopleEdit`) and citations (`CitationList` among its details, the count of citations on the trigger that unfolds them).
- **A shared row says so.** An event of a couple names the partner under it in a person's life ("Gemeinsam mit … : was du hier änderst, gilt für beide"); removing it removes it for both and leaves a gone row until Save.
- **What is added is whole at once.** A new event on a person's page is added to the draft with `change(addEvent)`, so its people and citations follow before Save. Events of a couple are added from the same menu, grouped by partner, and a union that may still lack its wedding offers "Heirat mit …" among the quick picks.
- **One way through the draft.** Event rows are added and removed with `change`, their fields go through `useRowEdits(EVENT_ROWS)`. Birth and death keep their own draft on the person page for now (plausibility and the offered rows); the page for a new person keeps its form until the person exists.
- **No event page, no event register.** A link to an event leads to its principal's profile.

**Consequences / rules.**

- A new page that shows events as fields uses `EventEditRow` with `EVENT_ROWS`; it does not offer fewer of its parts.
- An attendee may later change their own role at someone else's event (variant C′ in the doc); not built.
- The rules are in `AGENTS.md` ("Record pages").
