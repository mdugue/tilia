import { birthOf, placeChain } from "@urahn/core";
import type { TreeSnapshot } from "@urahn/core";

import { yearOfEvent } from "./event-year";

/*
 * Searches at other websites, opened in the browser with their fields
 * filled from the tree (D-100). Urahn itself sends nothing: the person
 * clicks, the browser opens the address, and the link says beforehand which
 * fields it carries. Every address here was tried by hand; a source whose
 * search cannot be filled through its address (a form sent with a token)
 * is left out rather than opened empty.
 */

/** A field that goes into a search address, named in the link's tooltip. */
export type SentField =
  | "surname"
  | "given"
  | "birthYear"
  | "place"
  | "placeName"
  | "coordinates"
  | "govId";

export interface ResearchLink {
  /** Stable id, also the key of its name in `persons:research.sources`. */
  id: string;
  href: string;
  /** The website, as the tooltip names it. */
  host: string;
  /** What of the tree is in the address, in the order the tooltip lists it. */
  sends: readonly SentField[];
}

/** What a person is searched by. Empty strings and `null` are left out. */
export interface PersonSearch {
  surname: string;
  given: string;
  birthYear: number | null;
  place: string;
}

/** FamilySearch searches a range of years; a birth is rarely exact. */
const BIRTH_YEAR_SLACK = 2;

const SETTLEMENTS: ReadonlySet<string> = new Set([
  "village",
  "municipality",
  "city",
]);

const WORDS = /\s+/u;

const address = (
  base: string,
  params: Record<string, string | null | undefined>
): string => {
  const url = new URL(base);
  for (const [key, value] of Object.entries(params)) {
    if (value) {
      url.searchParams.set(key, value);
    }
  }
  return url.toString();
};

const fields = (
  candidates: readonly [SentField, boolean][]
): readonly SentField[] =>
  candidates.filter(([, present]) => present).map(([field]) => field);

/**
 * The searches for a person. Without a surname there is nothing to search
 * by, so there are none.
 */
export const personResearchLinks = (
  person: PersonSearch
): readonly ResearchLink[] => {
  const surname = person.surname.trim();
  if (surname === "") {
    return [];
  }
  const given = person.given.trim();
  const place = person.place.trim();
  const year = person.birthYear;
  return [
    {
      // One search over the databases of genealogy.net and its partners:
      // GEDBAS, Ortsfamilienbücher, Verlustlisten 1914–1919, Grabsteine,
      // Adressbücher, Passagierlisten. It knows no given names.
      host: "meta.genealogy.net",
      href: address("https://meta.genealogy.net/search", {
        lastname: surname,
        placename: place,
      }),
      id: "compgen",
      sends: fields([
        ["surname", true],
        ["place", place !== ""],
      ]),
    },
    {
      host: "gedbas.genealogy.net",
      href: address("https://gedbas.genealogy.net/search/simple", {
        firstname: given,
        lastname: surname,
        placename: place,
      }),
      id: "gedbas",
      sends: fields([
        ["surname", true],
        ["given", given !== ""],
        ["place", place !== ""],
      ]),
    },
    {
      host: "familysearch.org",
      href: address("https://www.familysearch.org/search/record/results", {
        "q.birthLikeDate.from":
          year === null ? null : String(year - BIRTH_YEAR_SLACK),
        "q.birthLikeDate.to":
          year === null ? null : String(year + BIRTH_YEAR_SLACK),
        "q.birthLikePlace": place,
        "q.givenName": given,
        "q.surname": surname,
      }),
      id: "familysearch",
      sends: fields([
        ["surname", true],
        ["given", given !== ""],
        ["birthYear", year !== null],
        ["place", place !== ""],
      ]),
    },
  ];
};

/** The searches for a place, by its name. */
export const placeResearchLinks = (
  name: string,
  { hasGovId }: { hasGovId: boolean }
): readonly ResearchLink[] => {
  const trimmed = name.trim();
  if (trimmed === "") {
    return [];
  }
  const sends: readonly SentField[] = ["placeName"];
  const links: ResearchLink[] = [
    {
      host: "data.matricula-online.eu",
      href: address("https://data.matricula-online.eu/de/suchen/", {
        place: trimmed,
      }),
      id: "matricula",
      sends,
    },
  ];
  if (!hasGovId) {
    links.unshift({
      host: "gov.genealogy.net",
      href: address("https://gov.genealogy.net/search/name", { name: trimmed }),
      id: "gov",
      sends,
    });
  }
  return links;
};

/**
 * The town of a place: the first village, municipality or city on its way
 * up (a church is searched by its town), else the place itself.
 */
const townOf = (snapshot: TreeSnapshot, placeId: string): string => {
  const chain = placeChain(snapshot, placeId);
  const town = chain.find((place) => SETTLEMENTS.has(place.type));
  return (town ?? chain[0])?.name ?? "";
};

/** The parts of a life a search is filled from, saved or still a draft. */
export interface SearchFacts {
  /** The person's names, the primary one marked or first. */
  names: readonly SearchName[];
  /** The year of birth, if the tree knows one. */
  birthYear: number | null;
  /** The place of birth. */
  birthPlaceId: string | null;
}

interface SearchName {
  type: string;
  given: string | null;
  surname: string | null;
  isPrimary?: boolean;
}

/**
 * What a person is searched by: the surname they were born with, where the
 * tree knows it (records of their early life carry it), the first given
 * name, the year and town of birth.
 */
export const searchOfFacts = (
  snapshot: TreeSnapshot,
  { names, birthYear, birthPlaceId }: SearchFacts
): PersonSearch => {
  const primary = names.find((name) => name.isPrimary) ?? names[0];
  const born = names.find(
    (name) => name.type === "birth" && name.surname?.trim()
  );
  return {
    birthYear,
    given: primary?.given?.trim().split(WORDS)[0] ?? "",
    place: birthPlaceId ? townOf(snapshot, birthPlaceId) : "",
    surname: (born ?? primary)?.surname?.trim() ?? "",
  };
};

/** `searchOfFacts` for a person as the tree holds them. */
export const personSearchOf = (
  snapshot: TreeSnapshot,
  personId: string
): PersonSearch => {
  const birth = birthOf(snapshot, personId);
  return searchOfFacts(snapshot, {
    birthPlaceId: birth?.placeId ?? null,
    birthYear: yearOfEvent(birth),
    names: snapshot.namesByPerson.get(personId) ?? [],
  });
};
