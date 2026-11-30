import type { TargetKind } from "../schema";
import { targetKey } from "../snapshot/types";
import type { LifeEvent, TreeSnapshot } from "../snapshot/types";
import { report } from "./context";
import type { SanityContext } from "./context";

const isCited = (
  snapshot: TreeSnapshot,
  kind: TargetKind,
  id: string
): boolean =>
  (snapshot.citationLinksByTarget.get(targetKey(kind, id))?.length ?? 0) > 0;

const hasCitedName = (snapshot: TreeSnapshot, personId: string): boolean =>
  (snapshot.namesByPerson.get(personId) ?? []).some((name) =>
    isCited(snapshot, "name", name.id)
  );

const hasCitedOwnEvent = (snapshot: TreeSnapshot, personId: string): boolean =>
  (snapshot.participationsByPerson.get(personId) ?? []).some(
    (participation) =>
      participation.role === "principal" &&
      isCited(snapshot, "event", participation.eventId)
  );

const hasCitedFamilyEvent = (
  snapshot: TreeSnapshot,
  personId: string
): boolean =>
  (snapshot.familiesByPartner.get(personId) ?? []).some((familyId) =>
    (snapshot.eventsByFamily.get(familyId) ?? []).some((event) =>
      isCited(snapshot, "event", event.id)
    )
  );

/**
 * A citation linked to the person, one of their names or one of their
 * principal events (own events and events of their unions).
 */
export const hasAnySource = (
  snapshot: TreeSnapshot,
  personId: string
): boolean =>
  isCited(snapshot, "person", personId) ||
  hasCitedName(snapshot, personId) ||
  hasCitedOwnEvent(snapshot, personId) ||
  hasCitedFamilyEvent(snapshot, personId);

const isUncited = (snapshot: TreeSnapshot, event: LifeEvent): boolean =>
  !event.isNegated && !isCited(snapshot, "event", event.id);

/**
 * `no_sources` for persons without any citation; for the others the finer
 * `event_no_source` on an unsourced birth or death.
 */
export const checkPersonSources = (
  context: SanityContext,
  personId: string
): void => {
  const { snapshot } = context;
  if (!hasAnySource(snapshot, personId)) {
    report(context, "no_sources", [personId]);
    return;
  }
  for (const event of context.factsOf(personId).events) {
    const isVital = event.type === "birth" || event.type === "death";
    if (isVital && isUncited(snapshot, event)) {
      report(
        context,
        "event_no_source",
        [personId],
        { eventType: event.type },
        { eventId: event.id }
      );
    }
  }
};

/** Unsourced marriages of couples that are otherwise documented. */
export const checkFamilySources = (
  context: SanityContext,
  familyId: string
): void => {
  const { snapshot } = context;
  const partnerIds = (snapshot.partnersByFamily.get(familyId) ?? []).map(
    (partner) => partner.personId
  );
  const isDocumented = partnerIds.some((personId) =>
    hasAnySource(snapshot, personId)
  );
  if (!isDocumented) {
    return;
  }
  for (const event of snapshot.eventsByFamily.get(familyId) ?? []) {
    if (event.type === "marriage" && isUncited(snapshot, event)) {
      report(
        context,
        "event_no_source",
        partnerIds,
        { eventType: event.type },
        { eventId: event.id, familyId }
      );
    }
  }
};
