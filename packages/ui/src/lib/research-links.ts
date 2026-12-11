import { placeChain } from "@urahn/core";
import type { TreeSnapshot } from "@urahn/core";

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
  | "placeWithParents"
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

/**
 * The websites Urahn searches (D-100) and reads entry addresses of
 * (D-104, `citation-from-link.ts`), by the host their addresses carry.
 */
export const SITES = {
  familysearch: "familysearch.org",
  gedbas: "gedbas.genealogy.net",
  gov: "gov.genealogy.net",
  matricula: "data.matricula-online.eu",
  meta: "meta.genealogy.net",
} as const;

/** Where the GOV shows one place: `/item/show/<id>`. */
export const GOV_ITEM_PATH = "/item/show/";

/** FamilySearch searches a range of years; a birth is rarely exact. */
const BIRTH_YEAR_SLACK = 2;

const SETTLEMENTS: ReadonlySet<string> = new Set([
  "village",
  "municipality",
  "city",
]);

const WORDS = /\s+/u;

/** Names that carry the surname a person was born with. */
const BIRTH_NAME_TYPES: ReadonlySet<string> = new Set(["birth", "maiden"]);

/** One field of a search address: what it is, its parameter, its value. */
type Param = readonly [SentField, string, string | number | null];

/**
 * A search link, its address and its tooltip made from the same list, so
 * the tooltip names exactly what the address carries. Empty values are
 * left out of both.
 */
const search = (
  id: string,
  host: string,
  base: string,
  params: readonly Param[]
): ResearchLink => {
  const url = new URL(base);
  const sends: SentField[] = [];
  for (const [field, key, value] of params) {
    if (value === null || value === "") {
      continue;
    }
    url.searchParams.set(key, String(value));
    if (!sends.includes(field)) {
      sends.push(field);
    }
  }
  return { host, href: url.toString(), id, sends };
};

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
    // One search over the databases of genealogy.net and its partners:
    // GEDBAS, Ortsfamilienbücher, Verlustlisten 1914–1919, Grabsteine,
    // Adressbücher, Passagierlisten. It knows no given names.
    search("compgen", SITES.meta, `https://${SITES.meta}/search`, [
      ["surname", "lastname", surname],
      ["place", "placename", place],
    ]),
    search("gedbas", SITES.gedbas, `https://${SITES.gedbas}/search/simple`, [
      ["surname", "lastname", surname],
      ["given", "firstname", given],
      ["place", "placename", place],
    ]),
    search(
      "familysearch",
      SITES.familysearch,
      `https://www.${SITES.familysearch}/search/record/results`,
      [
        ["surname", "q.surname", surname],
        ["given", "q.givenName", given],
        [
          "birthYear",
          "q.birthLikeDate.from",
          year === null ? null : year - BIRTH_YEAR_SLACK,
        ],
        [
          "birthYear",
          "q.birthLikeDate.to",
          year === null ? null : year + BIRTH_YEAR_SLACK,
        ],
        ["place", "q.birthLikePlace", place],
      ]
    ),
  ];
};

const OSM_ZOOM = 12;

export const openStreetMapUrl = (lat: number, lng: number): string =>
  `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}#map=${OSM_ZOOM}/${lat}/${lng}`;

export const govUrl = (govId: string): string =>
  `https://${SITES.gov}${GOV_ITEM_PATH}${encodeURIComponent(govId.trim())}`;

/** What a place is looked up by. */
export interface PlaceSearch {
  name: string;
  govId: string;
  location: { lat: number; lng: number } | null;
}

/**
 * The links for a place: the map at its position, its GOV entry, else a
 * search for it in the GOV by name, and church books by name. Their names
 * are `places:research.<id>`.
 */
export const placeResearchLinks = ({
  name,
  govId,
  location,
}: PlaceSearch): readonly ResearchLink[] => {
  const links: ResearchLink[] = [];
  if (location) {
    links.push({
      host: "openstreetmap.org",
      href: openStreetMapUrl(location.lat, location.lng),
      id: "osm",
      sends: ["coordinates"],
    });
  }
  const gov = govId.trim();
  if (gov !== "") {
    links.push({
      host: SITES.gov,
      href: govUrl(gov),
      id: "govEntry",
      sends: ["govId"],
    });
  }
  const trimmed = name.trim();
  if (trimmed === "") {
    return links;
  }
  if (gov === "") {
    links.push(
      search("gov", SITES.gov, `https://${SITES.gov}/search/name`, [
        ["placeName", "name", trimmed],
      ])
    );
  }
  links.push(
    search(
      "matricula",
      SITES.matricula,
      `https://${SITES.matricula}/de/suchen/`,
      [["placeName", "place", trimmed]]
    )
  );
  return links;
};

/**
 * The town of a place: the first village, municipality or city on its way
 * up (a church is searched by its town), else the place itself.
 */
export const townOf = (snapshot: TreeSnapshot, placeId: string): string => {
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
  /** The town of birth (`townOf`), or "". */
  birthTown: string;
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
export const searchOfFacts = ({
  names,
  birthYear,
  birthTown,
}: SearchFacts): PersonSearch => {
  const primary = names.find((name) => name.isPrimary) ?? names[0];
  const birthNames = names.filter(
    (name) => BIRTH_NAME_TYPES.has(name.type) && name.surname?.trim()
  );
  const born = birthNames.find((name) => name.isPrimary) ?? birthNames[0];
  return {
    birthYear,
    given: primary?.given?.trim().split(WORDS)[0] ?? "",
    place: birthTown,
    surname: (born ?? primary)?.surname?.trim() ?? "",
  };
};
