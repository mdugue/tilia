import { displayName, placeLabel } from "@urahn/core";
import type {
  ChangeEntry,
  ChangeSummary,
  PosterDesign,
  TreeSnapshot,
} from "@urahn/core";

import { eventTitle, familyTypeOfEvent } from "../lib/labels";
import { mediaTitleOf } from "../views/media/thumb";

/** Most telling table first: an action is named after its first match. */
const PRIORITY = [
  "persons",
  "families",
  "events",
  "person_names",
  "citations",
  "sources",
  "repositories",
  "places",
  "media_items",
  "research_notes",
  "family_children",
  "family_partners",
  "event_participants",
  "person_associations",
  "media_links",
  "citation_links",
  "place_names",
  "poster_designs",
] as const;

/** The change an action is named after. */
export const primaryChange = (entry: ChangeEntry): ChangeSummary | null => {
  for (const tableName of PRIORITY) {
    const match = entry.changes.find(
      (change) => change.tableName === tableName
    );
    if (match) {
      return match;
    }
  }
  return entry.changes[0] ?? null;
};

type Translate = (key: string, values?: Record<string, string>) => string;

const familySubject = (snapshot: TreeSnapshot, familyId: string): string =>
  (snapshot.partnersByFamily.get(familyId) ?? [])
    .map((partner) => displayName(snapshot, partner.personId, "short"))
    .filter(Boolean)
    .join(" ∞ ");

const eventSubject = (
  snapshot: TreeSnapshot,
  eventId: string,
  translate: Translate
): string => {
  const event = snapshot.events.get(eventId);
  if (!event) {
    return "";
  }
  const label = eventTitle(
    event,
    translate,
    familyTypeOfEvent(snapshot, event)
  );
  const principal = (snapshot.participantsByEvent.get(eventId) ?? []).find(
    (participant) => participant.role === "principal"
  );
  const who = event.familyId
    ? familySubject(snapshot, event.familyId)
    : displayName(snapshot, principal?.personId ?? "", "short");
  return [label, who].filter(Boolean).join(" · ");
};

/** Whom or what the primary change is about, "" when it cannot be told. */
const changeSubject = (
  entry: ChangeEntry,
  change: ChangeSummary,
  snapshot: TreeSnapshot,
  translate: Translate,
  designs: ReadonlyMap<string, PosterDesign> = new Map()
): string => {
  const id = change.entityId;
  const resolvers: Record<string, () => string> = {
    citations: () => {
      const citation = snapshot.citations.get(id);
      const source = citation
        ? snapshot.sources.get(citation.sourceId)
        : undefined;
      return [source?.title, citation?.page].filter(Boolean).join(", ");
    },
    events: () => eventSubject(snapshot, id, translate),
    families: () => familySubject(snapshot, id),
    media_items: () => {
      const item = snapshot.media.get(id);
      return item ? mediaTitleOf(item) : "";
    },
    person_names: () =>
      displayName(snapshot, snapshot.names.get(id)?.personId ?? ""),
    persons: () => displayName(snapshot, id),
    places: () => placeLabel(snapshot, id, 2),
    poster_designs: () => {
      const design = designs.get(id);
      return design
        ? (design.name ?? translate(`poster:kind.${design.kind}`))
        : "";
    },
    repositories: () => snapshot.repositories.get(id)?.name ?? "",
    sources: () => snapshot.sources.get(id)?.title ?? "",
  };
  const subject = resolvers[change.tableName]?.() ?? "";
  const aboutPerson =
    change.tableName === "persons" || change.tableName === "person_names";
  // Deleted records are gone from the snapshot; the log still knows a name.
  return subject || (aboutPerson ? (entry.nameHint ?? "") : "");
};

/**
 * "Person hinzugefügt: Otto Müller", "Ereignis geändert: Geburt · Otto". The
 * order of the parts is the language's own ("Añadir persona: Otto Müller").
 */
export const describeChange = (
  entry: ChangeEntry,
  snapshot: TreeSnapshot,
  translate: Translate,
  designs?: ReadonlyMap<string, PosterDesign>
): string => {
  const change = primaryChange(entry);
  if (!change) {
    return "";
  }
  const subject = changeSubject(entry, change, snapshot, translate, designs);
  return translate(subject ? "changes:line" : "changes:lineBare", {
    kind: translate(`changes:kind.${change.tableName}`),
    operation: translate(`changes:operation.${change.operation}`),
    subject,
  });
};
