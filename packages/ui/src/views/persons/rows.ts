import {
  ageBetween,
  birthOf,
  childrenOf,
  colognePhonetic,
  deathOf,
  displayName,
  fromCanonical,
  normalizeName,
  parentsOf,
  partnersOf,
  targetKey,
  yearOf,
} from "@tilia/core";
import type { LifeEvent, Person, Sex, TreeSnapshot } from "@tilia/core";

export interface PersonRow {
  id: string;
  sex: Sex;
  /** "Lindner, Johann Christoph"; the fallback text when unnamed. */
  name: string;
  /** Primary surname, "" when none is recorded. */
  surname: string;
  /** Every name variant, normalised and joined by line breaks. */
  searchText: string;
  /** Cologne phonetic keys of all surnames and given names. */
  phoneticKeys: readonly string[];
  birthDate: string | null;
  birthSort: number | null;
  birthPlaceId: string | null;
  deathDate: string | null;
  deathSort: number | null;
  deathPlaceId: string | null;
  /** Best estimate in completed years; the sort key of the age column. */
  ageAtDeath: number | null;
  /** Bounds of the age when the dates are imprecise; equal when exact. */
  ageMin: number | null;
  ageMax: number | null;
  ageApproximate: boolean;
  deceased: boolean;
  living: boolean;
  parentIds: readonly string[];
  partnerIds: readonly string[];
  /** "Vater & Mutter", else "⚭ Partner", else "". */
  relatives: string;
  childCount: number;
  citationCount: number;
  /** Proleptic Gregorian years of birth and death, for the range filters. */
  birthYear: number | null;
  deathYear: number | null;
  /** The birth place and all places it lies in, innermost first. */
  birthPlacePath: readonly string[];
  /** `unknown`: no death recorded and not marked as living either. */
  status: LifeStatus;
  isPrivate: boolean;
  hasPortrait: boolean;
  /** Media linked to the person itself, the portrait included. */
  mediaCount: number;
  /** Latest change of the person, a name or an own event (epoch ms). */
  updatedAt: number;
}

export const LIFE_STATUSES = ["living", "deceased", "unknown"] as const;
export type LifeStatus = (typeof LIFE_STATUSES)[number];

const PARTNER_MARK = "⚭";

const nameKeys = (
  snapshot: TreeSnapshot,
  personId: string
): { searchText: string; phoneticKeys: string[] } => {
  const texts: string[] = [];
  const keys = new Set<string>();
  for (const name of snapshot.namesByPerson.get(personId) ?? []) {
    texts.push(
      normalizeName(
        [
          name.given,
          name.callName,
          name.nickname,
          name.surnamePrefix,
          name.surname,
        ]
          .filter(Boolean)
          .join(" ")
      )
    );
    for (const key of [name.cologneSurname, name.cologneGiven]) {
      if (key) {
        keys.add(key);
      }
    }
  }
  return { phoneticKeys: [...keys], searchText: texts.join("\n") };
};

const ageAtDeath = (
  birth: LifeEvent | undefined,
  death: LifeEvent | undefined
): ReturnType<typeof ageBetween> => {
  if (!(birth?.dateValue && death?.dateValue)) {
    return null;
  }
  return ageBetween(
    fromCanonical(birth.dateValue),
    fromCanonical(death.dateValue)
  );
};

/** Distinct findings cited for the person, their names and own events. */
const citationCountOf = (snapshot: TreeSnapshot, personId: string): number => {
  const seen = new Set<string>();
  const collect = (key: ReturnType<typeof targetKey>) => {
    for (const link of snapshot.citationLinksByTarget.get(key) ?? []) {
      seen.add(link.citationId);
    }
  };
  collect(targetKey("person", personId));
  for (const name of snapshot.namesByPerson.get(personId) ?? []) {
    collect(targetKey("name", name.id));
  }
  for (const participation of snapshot.participationsByPerson.get(personId) ??
    []) {
    if (participation.role === "principal") {
      collect(targetKey("event", participation.eventId));
    }
  }
  return seen.size;
};

const unique = (ids: (string | null)[]): string[] => [
  ...new Set(ids.filter((id): id is string => id !== null)),
];

const relativesOf = (
  snapshot: TreeSnapshot,
  parentIds: readonly string[],
  partnerIds: readonly string[],
  unnamed: string
): string => {
  const short = (id: string) => displayName(snapshot, id, "short") || unnamed;
  if (parentIds.length > 0) {
    return parentIds.map(short).join(" & ");
  }
  if (partnerIds.length > 0) {
    return `${PARTNER_MARK} ${partnerIds.map(short).join(", ")}`;
  }
  return "";
};

const SEX_ORDER: Record<Sex, number> = { F: 1, M: 0, U: 3, X: 2 };

/** Parents with the father first, as registers list them. */
const orderedParents = (snapshot: TreeSnapshot, personId: string): string[] =>
  unique(parentsOf(snapshot, personId).map((link) => link.parentId)).toSorted(
    (a, b) =>
      SEX_ORDER[snapshot.persons.get(a)?.sex ?? "U"] -
      SEX_ORDER[snapshot.persons.get(b)?.sex ?? "U"]
  );

type LifeFacts = Pick<
  PersonRow,
  | "ageApproximate"
  | "birthYear"
  | "deathYear"
  | "status"
  | "ageAtDeath"
  | "ageMax"
  | "ageMin"
  | "birthDate"
  | "birthPlaceId"
  | "birthSort"
  | "deathDate"
  | "deathPlaceId"
  | "deathSort"
  | "deceased"
  | "living"
>;

const eventFacts = (event: LifeEvent | undefined) => ({
  date: event?.dateValue ?? null,
  placeId: event?.placeId ?? null,
  sort: event?.dateSortMin ?? null,
  year: event?.dateValue ? yearOf(fromCanonical(event.dateValue)) : null,
});

const statusOf = (deceased: boolean, living: boolean): LifeStatus => {
  if (deceased) {
    return "deceased";
  }
  return living ? "living" : "unknown";
};

const ageFacts = (age: ReturnType<typeof ageBetween>) => ({
  ageApproximate: age?.approximate ?? false,
  ageAtDeath: age?.years ?? null,
  ageMax: age?.maxYears ?? null,
  ageMin: age?.minYears ?? null,
});

const lifeFactsOf = (snapshot: TreeSnapshot, person: Person): LifeFacts => {
  const birthEvent = birthOf(snapshot, person.id);
  const deathEvent = deathOf(snapshot, person.id);
  const birth = eventFacts(birthEvent);
  const death = eventFacts(deathEvent);
  const deceased = deathEvent !== undefined || person.isLiving === false;
  const living = !deceased && person.isLiving === true;
  return {
    ...ageFacts(ageAtDeath(birthEvent, deathEvent)),
    birthDate: birth.date,
    birthPlaceId: birth.placeId,
    birthSort: birth.sort,
    birthYear: birth.year,
    deathDate: death.date,
    deathPlaceId: death.placeId,
    deathSort: death.sort,
    deathYear: death.year,
    deceased,
    living,
    status: statusOf(deceased, living),
  };
};

/** A place followed by its parents; stops at a cycle or a missing parent. */
export const placePath = (
  snapshot: TreeSnapshot,
  placeId: string | null
): string[] => {
  const path: string[] = [];
  let current = placeId;
  while (current && !path.includes(current)) {
    path.push(current);
    current = snapshot.places.get(current)?.parentId ?? null;
  }
  return path;
};

const mediaCountOf = (snapshot: TreeSnapshot, person: Person): number => {
  const ids = new Set<string>();
  if (person.primaryMediaId) {
    ids.add(person.primaryMediaId);
  }
  for (const link of snapshot.mediaLinksByTarget.get(
    targetKey("person", person.id)
  ) ?? []) {
    ids.add(link.mediaId);
  }
  return ids.size;
};

const updatedAtOf = (snapshot: TreeSnapshot, person: Person): number => {
  let latest = person.updatedAt;
  for (const name of snapshot.namesByPerson.get(person.id) ?? []) {
    latest = Math.max(latest, name.updatedAt);
  }
  for (const participation of snapshot.participationsByPerson.get(person.id) ??
    []) {
    if (participation.role === "principal") {
      latest = Math.max(
        latest,
        snapshot.events.get(participation.eventId)?.updatedAt ?? 0
      );
    }
  }
  return latest;
};

/** One flat, pre-computed row per person; no formatting that needs a locale. */
export const buildPersonRows = (
  snapshot: TreeSnapshot,
  unnamed = ""
): PersonRow[] => {
  const rows: PersonRow[] = [];
  for (const person of snapshot.persons.values()) {
    const parentIds = orderedParents(snapshot, person.id);
    const partnerIds = unique(
      partnersOf(snapshot, person.id).map((link) => link.partnerId)
    );
    const facts = lifeFactsOf(snapshot, person);
    rows.push({
      ...nameKeys(snapshot, person.id),
      ...facts,
      birthPlacePath: placePath(snapshot, facts.birthPlaceId),
      hasPortrait: person.primaryMediaId !== null,
      isPrivate: person.isPrivate,
      mediaCount: mediaCountOf(snapshot, person),
      updatedAt: updatedAtOf(snapshot, person),
      childCount: new Set(
        childrenOf(snapshot, person.id).map((link) => link.childId)
      ).size,
      citationCount: citationCountOf(snapshot, person.id),
      id: person.id,
      name: displayName(snapshot, person.id, "surname-first") || unnamed,
      parentIds,
      partnerIds,
      relatives: relativesOf(snapshot, parentIds, partnerIds, unnamed),
      sex: person.sex,
      surname: snapshot.namesByPerson.get(person.id)?.[0]?.surname ?? "",
    });
  }
  return rows;
};

const tokensOf = (query: string): string[] =>
  normalizeName(query).split(" ").filter(Boolean);

const matchesToken = (
  row: PersonRow,
  token: string,
  phonetic: boolean
): boolean => {
  if (row.searchText.includes(token)) {
    return true;
  }
  if (!phonetic) {
    return false;
  }
  const key = colognePhonetic(token);
  return key !== "" && row.phoneticKeys.includes(key);
};

/**
 * The free-text search: every word of the query must match some name
 * variant of the person, optionally also by sound (Cologne phonetics).
 */
export const searchPersonRows = (
  rows: readonly PersonRow[],
  query: string,
  phonetic = false
): PersonRow[] => {
  const tokens = tokensOf(query);
  if (tokens.length === 0) {
    return [...rows];
  }
  return rows.filter((row) =>
    tokens.every((token) => matchesToken(row, token, phonetic))
  );
};

const RANGE_DASH = "–";

/** "75", "~75" for a narrow estimate, "40–66" when only bounds are known. */
export const formatAge = (
  row: Pick<PersonRow, "ageAtDeath" | "ageMin" | "ageMax" | "ageApproximate">
): string => {
  if (row.ageAtDeath === null) {
    return "";
  }
  if (!row.ageApproximate) {
    return String(row.ageAtDeath);
  }
  const min = row.ageMin ?? row.ageAtDeath;
  const max = row.ageMax ?? row.ageAtDeath;
  return max - min > 1 ? `${min}${RANGE_DASH}${max}` : `~${row.ageAtDeath}`;
};
