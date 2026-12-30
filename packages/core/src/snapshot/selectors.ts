import { collatorFor } from "../collator";
import type { EventType, ParentRelation, Sex, TargetKind } from "../schema";
import { META_KEYS } from "../store/meta-keys";
import { joinSurnameFirst, shownForm } from "./name-order";
import type { NameLike, NameScript } from "./name-order";
import { targetKey } from "./types";
import type {
  Citation,
  EventParticipant,
  FamilyChild,
  LifeEvent,
  Person,
  PersonName,
  TreeSnapshot,
} from "./types";

const EMPTY: readonly never[] = [];

export const primaryName = (
  snapshot: TreeSnapshot,
  personId: string
): PersonName | undefined => snapshot.namesByPerson.get(personId)?.[0];

const WORDS = /\s+/u;

/**
 * The first word of a person's given names, the name they are counted and
 * found by ("Anna" of "Anna Maria"); "" when none is recorded.
 */
export const firstGivenName = (
  snapshot: TreeSnapshot,
  personId: string
): string =>
  primaryName(snapshot, personId)?.given?.trim().split(WORDS)[0] ?? "";

const joinParts = (parts: (string | null | undefined)[]): string =>
  parts
    .map((part) => part?.trim())
    .filter((part) => part !== undefined && part !== "")
    .join(" ");

export type NameStyle = "full" | "surname-first" | "short";

/** "孔德庸", "Nagy Imre": the family name leads in every style. */
const formatSurnameFirst = (
  name: NameLike,
  style: NameStyle,
  callName: string | null
): string => {
  const surname = joinParts([name.surnamePrefix, name.surname]);
  const given =
    style === "short"
      ? (callName ?? name.given?.split(WORDS)[0])
      : name.given?.trim();
  const prefix = style === "full" ? name.prefix : null;
  const suffix = style === "short" ? null : name.suffix;
  return joinParts([prefix, joinSurnameFirst(surname, given), suffix]);
};

/**
 * Formats a name: a stored row, one of its forms, a name being typed.
 * Returns "" when the name has no usable parts.
 */
export const formatName = (
  name: NameLike | undefined,
  style: NameStyle = "full",
  script: NameScript = "as-entered"
): string => {
  if (!name) {
    return "";
  }
  const shown = shownForm(name, script);
  const callName = shown === name ? (name.callName ?? null) : null;
  const surname = joinParts([shown.surnamePrefix, shown.surname]);
  const nickname = shown.nickname?.trim() || "";
  if (shown.surnameFirst) {
    return formatSurnameFirst(shown, style, callName) || nickname;
  }
  if (style === "surname-first") {
    // "Siemens, Werner von": a list by surname files the particle behind.
    const given = joinParts([shown.given, shown.suffix, shown.surnamePrefix]);
    if (shown.surname && given) {
      return `${shown.surname}, ${given}`;
    }
    // Without a surname there is nothing to file by: as in the full form.
    return joinParts([shown.given, surname, shown.suffix]) || nickname;
  }
  if (style === "short") {
    const first = callName ?? shown.given?.split(WORDS)[0];
    return joinParts([first, surname]) || nickname;
  }
  return (
    joinParts([shown.prefix, shown.given, surname, shown.suffix]) || nickname
  );
};

/**
 * Display name of a person, or "" if no name is recorded. Names are shown
 * in the script the snapshot asks for (`nameScript`).
 */
export const displayName = (
  snapshot: TreeSnapshot,
  personId: string,
  style: NameStyle = "full"
): string =>
  formatName(primaryName(snapshot, personId), style, snapshot.nameScript);

export interface PersonEvent {
  event: LifeEvent;
  /** How this person takes part; family events yield `principal`. */
  role: EventParticipant["role"];
  participation?: EventParticipant;
  /** Set when the event belongs to one of the person's unions. */
  familyId?: string;
}

/**
 * Everything a person takes part in: own events (any role) plus the events
 * of the families where they are a partner, in chronological order.
 */
export const eventsOfPerson = (
  snapshot: TreeSnapshot,
  personId: string
): PersonEvent[] => {
  const result: PersonEvent[] = [];
  for (const participation of snapshot.participationsByPerson.get(personId) ??
    EMPTY) {
    const event = snapshot.events.get(participation.eventId);
    if (event) {
      result.push({ event, participation, role: participation.role });
    }
  }
  for (const familyId of snapshot.familiesByPartner.get(personId) ?? EMPTY) {
    for (const event of snapshot.eventsByFamily.get(familyId) ?? EMPTY) {
      result.push({ event, familyId, role: "principal" });
    }
  }
  return result.toSorted(
    (a, b) =>
      (a.event.dateSortMin ?? Number.MAX_SAFE_INTEGER) -
      (b.event.dateSortMin ?? Number.MAX_SAFE_INTEGER)
  );
};

/**
 * The preferred event of a type where the person is a principal. One that
 * is recorded as not having happened (GEDCOM `NO DEAT`) is a fact of its
 * own and never stands for the event.
 */
export const principalEvent = (
  snapshot: TreeSnapshot,
  personId: string,
  types: readonly EventType[]
): LifeEvent | undefined => {
  let best: LifeEvent | undefined;
  for (const participation of snapshot.participationsByPerson.get(personId) ??
    EMPTY) {
    if (participation.role !== "principal") {
      continue;
    }
    const event = snapshot.events.get(participation.eventId);
    if (!event || event.isNegated || !types.includes(event.type)) {
      continue;
    }
    const better =
      !best ||
      (event.isPrimary && !best.isPrimary) ||
      (event.isPrimary === best.isPrimary &&
        types.indexOf(event.type) < types.indexOf(best.type));
    if (better) {
      best = event;
    }
  }
  return best;
};

const GENDER_CHANGE: readonly EventType[] = ["gender_change"];

/**
 * The person's gender entry was changed once (an event of type
 * `gender_change` they are the principal of): their recorded sex then says
 * how they live or lived, not what earlier records wrote.
 */
export const hasGenderChange = (
  snapshot: TreeSnapshot,
  personId: string
): boolean => principalEvent(snapshot, personId, GENDER_CHANGE) !== undefined;

/**
 * The sex to compare when asking whether two entries are one person:
 * unknown after a change of the gender entry, since records from before it
 * may name the other.
 */
export const comparableSex = (snapshot: TreeSnapshot, personId: string): Sex =>
  hasGenderChange(snapshot, personId)
    ? "U"
    : (snapshot.persons.get(personId)?.sex ?? "U");

/** Birth, falling back to baptism — the usual "born" fact for displays. */
export const birthOf = (snapshot: TreeSnapshot, personId: string) =>
  principalEvent(snapshot, personId, ["birth", "baptism"]);

/** Death, falling back to burial / cremation. */
export const deathOf = (snapshot: TreeSnapshot, personId: string) =>
  principalEvent(snapshot, personId, ["death", "burial", "cremation"]);

/**
 * The home person, while they are still in the tree: only where the views
 * start from, so everything that reads it copes with `null`.
 */
export const homePersonOf = (snapshot: TreeSnapshot): string | null => {
  const id = snapshot.meta.get(META_KEYS.homePersonId);
  return id && snapshot.persons.has(id) ? id : null;
};

/**
 * The first of these persons who is still in the tree, else the home
 * person, else the first of the tree: whom a view about one person shows.
 */
export const personToShow = (
  snapshot: TreeSnapshot,
  ...wanted: readonly (string | null | undefined)[]
): string | null => {
  const [first] = snapshot.persons.keys();
  return (
    wanted.find((id) => id && snapshot.persons.has(id)) ??
    homePersonOf(snapshot) ??
    first ??
    null
  );
};

/** The families of a person: those they are a partner in, then as a child. */
export const familyIdsAround = (
  snapshot: TreeSnapshot,
  personId: string
): string[] => [
  ...(snapshot.familiesByPartner.get(personId) ?? []),
  ...(snapshot.familiesByChild.get(personId) ?? []).map(
    (link) => link.familyId
  ),
];

export interface ParentLink {
  familyId: string;
  parentId: string;
  relation: ParentRelation;
}

/** The two relations a child link holds, one per partner slot. */
export interface ChildRelations {
  relationToPartner1: ParentRelation;
  relationToPartner2: ParentRelation;
}

/** How a child is related to the partner in `slot` of its family. */
export const relationIn = (
  link: ChildRelations,
  slot: number | undefined
): ParentRelation =>
  slot === 1 ? link.relationToPartner1 : link.relationToPartner2;

/** Ties by a marriage or by care, not by birth or adoption. */
const NOT_OWN: ReadonlySet<ParentRelation> = new Set([
  "step",
  "foster",
  "guardian",
]);

/** What a child is to the partners the family names; to both slots without one. */
const tiesIn = (snapshot: TreeSnapshot, link: FamilyChild) => {
  const partners = snapshot.partnersByFamily.get(link.familyId) ?? EMPTY;
  return partners.length === 0
    ? [link.relationToPartner1, link.relationToPartner2]
    : partners.map((partner) => relationIn(link, partner.slot));
};

/**
 * Whether a child is the couple's own, by birth or adoption (an unsaid tie
 * counts as one): whoever is the step or foster child or the ward of one
 * partner only grew up in the family.
 */
export const isChildOfUnion = (
  snapshot: TreeSnapshot,
  link: FamilyChild
): boolean =>
  tiesIn(snapshot, link).every((relation) => !NOT_OWN.has(relation));

/** Whether a child is nobody's own in the family, only taken in by it. */
export const isTakenIn = (snapshot: TreeSnapshot, link: FamilyChild): boolean =>
  tiesIn(snapshot, link).every((relation) => NOT_OWN.has(relation));

export const parentsOf = (
  snapshot: TreeSnapshot,
  personId: string
): ParentLink[] => {
  const result: ParentLink[] = [];
  for (const link of snapshot.familiesByChild.get(personId) ?? EMPTY) {
    for (const partner of snapshot.partnersByFamily.get(link.familyId) ??
      EMPTY) {
      result.push({
        familyId: link.familyId,
        parentId: partner.personId,
        relation: relationIn(link, partner.slot),
      });
    }
  }
  return result;
};

export interface ChildLink {
  familyId: string;
  childId: string;
  relation: ParentRelation;
}

export const childrenOf = (
  snapshot: TreeSnapshot,
  personId: string
): ChildLink[] => {
  const result: ChildLink[] = [];
  for (const familyId of snapshot.familiesByPartner.get(personId) ?? EMPTY) {
    const slot = snapshot.partnersByFamily
      .get(familyId)
      ?.find((partner) => partner.personId === personId)?.slot;
    for (const child of snapshot.childrenByFamily.get(familyId) ?? EMPTY) {
      result.push({
        childId: child.childId,
        familyId,
        relation: relationIn(child, slot),
      });
    }
  }
  return result;
};

export interface PartnerLink {
  familyId: string;
  /** `null` for a union with an unknown / unrecorded second partner. */
  partnerId: string | null;
}

export const partnersOf = (
  snapshot: TreeSnapshot,
  personId: string
): PartnerLink[] =>
  (snapshot.familiesByPartner.get(personId) ?? EMPTY).map((familyId) => ({
    familyId,
    partnerId:
      snapshot.partnersByFamily
        .get(familyId)
        ?.find((partner) => partner.personId !== personId)?.personId ?? null,
  }));

export type KinRelation = "parent" | "partner" | "child";

/** Parents, partners and children, each with what they are to the person. */
export const relativesOf = (
  snapshot: TreeSnapshot,
  personId: string
): [KinRelation, string][] => [
  ...parentsOf(snapshot, personId).map((link): [KinRelation, string] => [
    "parent",
    link.parentId,
  ]),
  ...partnersOf(snapshot, personId).flatMap((link): [KinRelation, string][] =>
    link.partnerId ? [["partner", link.partnerId]] : []
  ),
  ...childrenOf(snapshot, personId).map((link): [KinRelation, string] => [
    "child",
    link.childId,
  ]),
];

export const siblingsOf = (
  snapshot: TreeSnapshot,
  personId: string
): string[] => {
  const result = new Set<string>();
  for (const link of snapshot.familiesByChild.get(personId) ?? EMPTY) {
    for (const child of snapshot.childrenByFamily.get(link.familyId) ?? EMPTY) {
      if (child.childId !== personId) {
        result.add(child.childId);
      }
    }
  }
  return [...result];
};

/** Place and its ancestors, most specific first. Cycle-safe. */
export const placeChain = (snapshot: TreeSnapshot, placeId: string) => {
  const chain = [];
  const seen = new Set<string>();
  let current = snapshot.places.get(placeId);
  while (current && !seen.has(current.id)) {
    chain.push(current);
    seen.add(current.id);
    current = current.parentId
      ? snapshot.places.get(current.parentId)
      : undefined;
  }
  return chain;
};

/** "Kirche St. Marien, Lindenau, Kreis Tannberg, Sachsen". */
export const placeLabel = (
  snapshot: TreeSnapshot,
  placeId: string | null | undefined,
  maxLevels = Number.POSITIVE_INFINITY
): string =>
  placeId
    ? placeChain(snapshot, placeId)
        .slice(0, maxLevels)
        .map((place) => place.name)
        .join(", ")
    : "";

export const citationsFor = (
  snapshot: TreeSnapshot,
  kind: TargetKind,
  id: string
): Citation[] => {
  const result: Citation[] = [];
  for (const link of snapshot.citationLinksByTarget.get(targetKey(kind, id)) ??
    EMPTY) {
    const citation = snapshot.citations.get(link.citationId);
    if (citation) {
      result.push(citation);
    }
  }
  return result;
};

/** Persons sorted by surname, then given name (locale-aware). */
export const sortedPersons = (
  snapshot: TreeSnapshot,
  locale = "de"
): Person[] => {
  const collator = collatorFor(locale);
  const keyed = [...snapshot.persons.values()].map((person) => ({
    key: displayName(snapshot, person.id, "surname-first"),
    person,
  }));
  keyed.sort((a, b) => collator.compare(a.key, b.key));
  return keyed.map((entry) => entry.person);
};

/** A number a person is known by in some list: GEDCOM `REFN`. */
export interface ReferenceNumber {
  value: string;
  /** What list the number belongs to (`REFN.TYPE`), when the file says. */
  type: string | null;
}

/**
 * The person's reference numbers (`REFN`), e.g. their number in a family
 * book or an ahnentafel, in the order of the file. They are kept with the
 * person's GEDCOM structures, so export writes them back unchanged.
 */
export const referenceNumbersOf = (
  snapshot: TreeSnapshot,
  personId: string
): ReferenceNumber[] => {
  const numbers: ReferenceNumber[] = [];
  for (const node of snapshot.persons.get(personId)?.extensions ?? EMPTY) {
    const value = node.value?.trim();
    if (node.tag === "REFN" && value) {
      const type = node.children?.find((child) => child.tag === "TYPE");
      numbers.push({ type: type?.value?.trim() || null, value });
    }
  }
  return numbers;
};
