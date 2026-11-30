import { eventsOfPerson, targetKey } from "@tilia/core";
import type { TargetKind, TreeSnapshot } from "@tilia/core";

const hasCitations = (
  snapshot: TreeSnapshot,
  kind: TargetKind,
  id: string
): boolean =>
  (snapshot.citationLinksByTarget.get(targetKey(kind, id)) ?? []).length > 0;

/** The person's names and events that have citations of their own. */
export const citedRecordsOf = (
  snapshot: TreeSnapshot,
  personId: string
): { nameIds: string[]; eventIds: string[] } => ({
  eventIds: [
    ...new Set(
      eventsOfPerson(snapshot, personId)
        .filter((entry) => entry.role === "principal")
        .map((entry) => entry.event.id)
    ),
  ].filter((id) => hasCitations(snapshot, "event", id)),
  nameIds: (snapshot.namesByPerson.get(personId) ?? [])
    .map((name) => name.id)
    .filter((id) => hasCitations(snapshot, "name", id)),
});

export const PANEL_IDS = ["media", "sources", "notes", "tasks"] as const;
export type PanelId = (typeof PANEL_IDS)[number];

/** How many entries each panel of a person holds, for the tab labels. */
export const panelCounts = (
  snapshot: TreeSnapshot,
  personId: string
): Record<PanelId, number> => {
  const key = targetKey("person", personId);
  const cited = citedRecordsOf(snapshot, personId);
  const sources = [
    key,
    ...cited.nameIds.map((id) => targetKey("name", id)),
    ...cited.eventIds.map((id) => targetKey("event", id)),
  ];
  let sourceCount = 0;
  for (const target of sources) {
    sourceCount += snapshot.citationLinksByTarget.get(target)?.length ?? 0;
  }
  return {
    media: snapshot.mediaLinksByTarget.get(key)?.length ?? 0,
    notes: snapshot.notesByTarget.get(key)?.length ?? 0,
    sources: sourceCount,
    tasks: snapshot.tasksByTarget.get(key)?.length ?? 0,
  };
};
