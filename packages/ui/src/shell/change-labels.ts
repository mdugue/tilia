import { displayName, placeLabel } from "@tilia/core";
import type { ChangeEntry, ChangeSummary, TreeSnapshot } from "@tilia/core";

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
  "research_tasks",
  "research_notes",
  "family_children",
  "family_partners",
  "event_participants",
  "media_links",
  "citation_links",
  "place_names",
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

type Translate = (key: string) => string;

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
  const label =
    event.type === "custom" && event.customLabel
      ? event.customLabel
      : translate(`domain:eventType.${event.type}`);
  const principal = (snapshot.participantsByEvent.get(eventId) ?? []).find(
    (participant) => participant.role === "principal"
  );
  const who = event.familyId
    ? familySubject(snapshot, event.familyId)
    : displayName(snapshot, principal?.personId ?? "", "short");
  return [label, who].filter(Boolean).join(" · ");
};

/** Whom or what the primary change is about, "" when it cannot be told. */
export const changeSubject = (
  entry: ChangeEntry,
  change: ChangeSummary,
  snapshot: TreeSnapshot,
  translate: Translate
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
    media_items: () => snapshot.media.get(id)?.title ?? "",
    person_names: () =>
      displayName(snapshot, snapshot.names.get(id)?.personId ?? ""),
    persons: () => displayName(snapshot, id),
    places: () => placeLabel(snapshot, id, 2),
    repositories: () => snapshot.repositories.get(id)?.name ?? "",
    research_tasks: () => snapshot.tasks.get(id)?.title ?? "",
    sources: () => snapshot.sources.get(id)?.title ?? "",
  };
  const subject = resolvers[change.tableName]?.() ?? "";
  const aboutPerson =
    change.tableName === "persons" || change.tableName === "person_names";
  // Deleted records are gone from the snapshot; the log still knows a name.
  return subject || (aboutPerson ? (entry.nameHint ?? "") : "");
};

/** "Person hinzugefügt: Otto Müller", "Ereignis geändert: Geburt · Otto". */
export const describeChange = (
  entry: ChangeEntry,
  snapshot: TreeSnapshot,
  translate: Translate
): string => {
  const change = primaryChange(entry);
  if (!change) {
    return "";
  }
  const head = `${translate(`changes:kind.${change.tableName}`)} ${translate(
    `changes:operation.${change.operation}`
  )}`;
  const subject = changeSubject(entry, change, snapshot, translate);
  return subject ? `${head}: ${subject}` : head;
};
