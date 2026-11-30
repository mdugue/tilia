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
}

export type LifeFilter = "all" | "living" | "deceased";

export interface PersonFilter {
  query: string;
  /** Also match names that sound like the query (Cologne phonetics). */
  phonetic: boolean;
  sex: Sex | "all";
  life: LifeFilter;
  withoutSources: boolean;
  /** Exact primary surname, `null` for any. */
  surname: string | null;
}

export const EMPTY_PERSON_FILTER: PersonFilter = {
  life: "all",
  phonetic: false,
  query: "",
  sex: "all",
  surname: null,
  withoutSources: false,
};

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
});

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
  return {
    ...ageFacts(ageAtDeath(birthEvent, deathEvent)),
    birthDate: birth.date,
    birthPlaceId: birth.placeId,
    birthSort: birth.sort,
    deathDate: death.date,
    deathPlaceId: death.placeId,
    deathSort: death.sort,
    deceased,
    living: !deceased && person.isLiving === true,
  };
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
    rows.push({
      ...nameKeys(snapshot, person.id),
      ...lifeFactsOf(snapshot, person),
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

const matchesLife = (row: PersonRow, life: LifeFilter): boolean => {
  if (life === "living") {
    return row.living;
  }
  return life === "all" || row.deceased;
};

/** Every word of the query must match some name variant of the person. */
export const filterPersonRows = (
  rows: readonly PersonRow[],
  filter: PersonFilter
): PersonRow[] => {
  const tokens = tokensOf(filter.query);
  return rows.filter(
    (row) =>
      (filter.sex === "all" || row.sex === filter.sex) &&
      matchesLife(row, filter.life) &&
      !(filter.withoutSources && row.citationCount > 0) &&
      (filter.surname === null || row.surname === filter.surname) &&
      tokens.every((token) => matchesToken(row, token, filter.phonetic))
  );
};

export interface SurnameFacet {
  surname: string;
  count: number;
}

/** Surnames by frequency, most common first (ties alphabetical). */
export const surnameFacets = (
  rows: readonly PersonRow[],
  limit = Number.POSITIVE_INFINITY
): SurnameFacet[] => {
  const counts = new Map<string, number>();
  for (const row of rows) {
    if (row.surname) {
      counts.set(row.surname, (counts.get(row.surname) ?? 0) + 1);
    }
  }
  return [...counts]
    .map(([surname, count]) => ({ count, surname }))
    .toSorted(
      (a, b) => b.count - a.count || a.surname.localeCompare(b.surname, "de")
    )
    .slice(0, limit);
};

export const isFilterActive = (filter: PersonFilter): boolean =>
  filter.query.trim() !== "" ||
  filter.sex !== "all" ||
  filter.life !== "all" ||
  filter.withoutSources ||
  filter.surname !== null;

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
