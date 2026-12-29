import {
  ageBetween,
  birthOf,
  childrenOf,
  deathOf,
  EVENT_TYPES,
  eventsOfPerson,
  fromCanonical,
  isWideDate,
  parentsOf,
  partnersOf,
  targetKey,
} from "@urahn/core";
import type {
  EventParticipant,
  LifeEvent,
  ParticipantRole,
  TreeSnapshot,
} from "@urahn/core";

export interface TimelineAge {
  years: number;
  approximate: boolean;
  /** Bounds that follow from imprecise dates ("before 1768"). */
  minYears: number;
  maxYears: number;
}

/** Above this spread an estimate says little; the range is shown instead. */
const WIDE_SPREAD_YEARS = 10;

export type AgeStyle = "exact" | "approximate" | "range";

export const ageStyleOf = (age: TimelineAge): AgeStyle => {
  if (!age.approximate) {
    return "exact";
  }
  return age.maxYears - age.minYears > WIDE_SPREAD_YEARS
    ? "range"
    : "approximate";
};

export type DerivedRelation = "child_birth" | "partner_death" | "parent_death";

interface RowBase {
  key: string;
  event: LifeEvent;
  /** Age of the page's person at this event; `null` when unknown. */
  age: TimelineAge | null;
}

export interface EventRow extends RowBase {
  kind: "event";
  role: ParticipantRole;
  /** Detail of the person's own role, e.g. "Trauzeuge des Bräutigams". */
  roleDetail: string | null;
  /** Set for events of one of the person's unions. */
  familyId?: string;
  /** The other partner of a family event. */
  partnerId: string | null;
  /** Who the event is about, when the person only attends it. */
  principalIds: string[];
  /** Godparents, witnesses, … of the event (never the person itself). */
  companions: EventParticipant[];
  citationCount: number;
}

export interface DerivedRow extends RowBase {
  kind: "derived";
  relation: DerivedRelation;
  relativeId: string;
  /** The child's other parent, at a birth. */
  otherParentId: string | null;
}

export type TimelineRow = EventRow | DerivedRow;

export interface Timeline {
  dated: TimelineRow[];
  undated: TimelineRow[];
}

const typeRank = (event: LifeEvent): number => EVENT_TYPES.indexOf(event.type);

/** A date such as "between 1800 and 1899" has no place in a year's order. */
const isWide = (event: LifeEvent): boolean =>
  event.dateValue !== null && isWideDate(fromCanonical(event.dateValue));

/** Whether an event stands in the dated part of a life, at its year. */
const isDated = (event: LifeEvent): boolean =>
  event.dateSortMin !== null && !isWide(event);

/**
 * Where an event belongs in a chronology. "Before 1768" has an open start,
 * so it is placed at its known end rather than decades too early.
 */
export const chronoKey = (event: LifeEvent): number | null => {
  if (event.dateSortMin === null || !event.dateValue) {
    return event.dateSortMin;
  }
  return fromCanonical(event.dateValue).kind === "before"
    ? (event.dateSortMax ?? event.dateSortMin)
    : event.dateSortMin;
};

/**
 * Age at `event`. Hidden for the birth itself, before the birth and for
 * anything that starts after the person's death (burial, probate).
 */
export const ageAt = (
  birth: LifeEvent | undefined,
  death: LifeEvent | undefined,
  event: LifeEvent
): TimelineAge | null => {
  if (!(birth?.dateValue && event.dateValue) || event.id === birth.id) {
    return null;
  }
  const afterDeath =
    death !== undefined &&
    death.id !== event.id &&
    death.dateSortMax !== null &&
    event.dateSortMin !== null &&
    event.dateSortMin > death.dateSortMax;
  if (afterDeath) {
    return null;
  }
  const age = ageBetween(
    fromCanonical(birth.dateValue),
    fromCanonical(event.dateValue)
  );
  return age;
};

const principalsOf = (snapshot: TreeSnapshot, event: LifeEvent): string[] => {
  const ids: string[] = [];
  for (const participant of snapshot.participantsByEvent.get(event.id) ?? []) {
    if (participant.role === "principal" && participant.personId) {
      ids.push(participant.personId);
    }
  }
  if (event.familyId) {
    for (const partner of snapshot.partnersByFamily.get(event.familyId) ?? []) {
      ids.push(partner.personId);
    }
  }
  return [...new Set(ids)];
};

const ownRows = (
  snapshot: TreeSnapshot,
  personId: string,
  age: (event: LifeEvent) => TimelineAge | null
): EventRow[] => {
  const rows = new Map<string, EventRow>();
  for (const entry of eventsOfPerson(snapshot, personId)) {
    const { event } = entry;
    const existing = rows.get(event.id);
    // A partner who is also listed as a participant keeps the family row.
    if (existing && (existing.familyId || !entry.familyId)) {
      continue;
    }
    const principals = principalsOf(snapshot, event);
    rows.set(event.id, {
      age: age(event),
      citationCount:
        snapshot.citationLinksByTarget.get(targetKey("event", event.id))
          ?.length ?? 0,
      companions: (snapshot.participantsByEvent.get(event.id) ?? []).filter(
        (participant) =>
          participant.role !== "principal" && participant.personId !== personId
      ),
      event,
      familyId: entry.familyId,
      key: event.id,
      kind: "event",
      partnerId: entry.familyId
        ? (principals.find((id) => id !== personId) ?? null)
        : null,
      principalIds:
        entry.role === "principal"
          ? []
          : principals.filter((id) => id !== personId),
      role: entry.role,
      roleDetail: entry.participation?.roleDetail ?? null,
    });
  }
  return [...rows.values()];
};

/**
 * With whom a person had a child. Only parents by birth count (an unsaid
 * tie is one): whoever adopted or raised the child was not at its birth.
 */
const otherParentOf = (
  snapshot: TreeSnapshot,
  childId: string,
  personId: string
): string | null => {
  const byBirth = parentsOf(snapshot, childId).filter(
    ({ relation }) => relation === "biological" || relation === "unknown"
  );
  const families = new Set(
    byBirth
      .filter(({ parentId }) => parentId === personId)
      .map(({ familyId }) => familyId)
  );
  return (
    byBirth.find(
      ({ familyId, parentId }) =>
        parentId !== personId && families.has(familyId)
    )?.parentId ?? null
  );
};

interface Relative {
  relation: DerivedRelation;
  relativeId: string;
  event: LifeEvent | undefined;
}

const relativeEvents = (
  snapshot: TreeSnapshot,
  personId: string
): Relative[] => {
  const result: Relative[] = [];
  // A step-child or step-parent is family, but their birth or death is not
  // the birth of a son or the death of a mother in this life.
  for (const child of childrenOf(snapshot, personId)) {
    if (child.relation === "step") {
      continue;
    }
    result.push({
      event: birthOf(snapshot, child.childId),
      relation: "child_birth",
      relativeId: child.childId,
    });
  }
  for (const partner of partnersOf(snapshot, personId)) {
    if (partner.partnerId) {
      result.push({
        event: deathOf(snapshot, partner.partnerId),
        relation: "partner_death",
        relativeId: partner.partnerId,
      });
    }
  }
  for (const parent of parentsOf(snapshot, personId)) {
    if (parent.relation === "step") {
      continue;
    }
    result.push({
      event: deathOf(snapshot, parent.parentId),
      relation: "parent_death",
      relativeId: parent.parentId,
    });
  }
  return result;
};

/**
 * Context rows from relatives: births of children, deaths of partners and
 * parents. Only events dated to a year (`isDated`); deaths after the
 * person's own death are left out, as they are not part of this life.
 */
const derivedRows = (
  snapshot: TreeSnapshot,
  personId: string,
  death: LifeEvent | undefined,
  age: (event: LifeEvent) => TimelineAge | null
): DerivedRow[] => {
  const rows = new Map<string, DerivedRow>();
  const lifeEnd = death?.dateSortMax ?? Number.POSITIVE_INFINITY;
  for (const { event, relation, relativeId } of relativeEvents(
    snapshot,
    personId
  )) {
    const key = `${relation}:${relativeId}`;
    const start = event?.dateSortMin ?? null;
    const outsideLife = relation !== "child_birth" && (start ?? 0) > lifeEnd;
    if (!(event && isDated(event)) || outsideLife || rows.has(key)) {
      continue;
    }
    rows.set(key, {
      age: age(event),
      event,
      key,
      kind: "derived",
      otherParentId:
        relation === "child_birth"
          ? otherParentOf(snapshot, relativeId, personId)
          : null,
      relation,
      relativeId,
    });
  }
  return [...rows.values()];
};

const compareRows = (a: TimelineRow, b: TimelineRow): number =>
  (chronoKey(a.event) ?? 0) - (chronoKey(b.event) ?? 0) ||
  (a.event.dateSortMax ?? 0) - (b.event.dateSortMax ?? 0) ||
  Number(a.kind === "derived") - Number(b.kind === "derived") ||
  typeRank(a.event) - typeRank(b.event) ||
  a.event.sortOrder - b.event.sortOrder;

/**
 * The life of one person in chronological order: own events in any role,
 * the events of their unions and context rows from close relatives.
 * Events without a date that names a year form a separate group, in type
 * order.
 */
export const buildTimeline = (
  snapshot: TreeSnapshot,
  personId: string
): Timeline => {
  const birth = birthOf(snapshot, personId);
  const death = deathOf(snapshot, personId);
  const age = (event: LifeEvent) => ageAt(birth, death, event);
  const own = ownRows(snapshot, personId, age);
  const dated: TimelineRow[] = [
    ...own.filter((row) => isDated(row.event)),
    ...derivedRows(snapshot, personId, death, age),
  ];
  return {
    dated: dated.toSorted(compareRows),
    undated: own
      .filter((row) => !isDated(row.event))
      .toSorted(
        (a, b) =>
          typeRank(a.event) - typeRank(b.event) ||
          a.event.sortOrder - b.event.sortOrder
      ),
  };
};
