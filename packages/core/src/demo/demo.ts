import { parseDate } from "../dates";
import { eventParticipants } from "../schema";
import type {
  EventType,
  FamilyType,
  ParentRelation,
  ParticipantRole,
  PlaceType,
  Sex,
} from "../schema";
import {
  addChild,
  addCitation,
  addEvent,
  addFamily,
  addNote,
  addPerson,
  addPlace,
  addPlaceName,
  addRepository,
  addSource,
  addTask,
  addName,
} from "../store/commands";
import type { CitationTarget } from "../store/commands";
import { META_KEYS } from "../store/store";
import type { TreeStore } from "../store/store";
import type { Tx } from "../store/tx";

/*
 * The bundled demo project: nine generations of the fictional Lindner /
 * Brandt family from the equally fictional village of Lindenthal in Saxony.
 * It deliberately contains the hard cases: two marriages of one person, a
 * cousin marriage (pedigree collapse), godparents and witnesses, an
 * adoption next to biological parents, a same-sex partnership, uncertain
 * and Julian dates, a place hierarchy with a historical name, and sources
 * with transcriptions.
 */

export const DEMO_PROJECT_NAME = "Familie Lindner (Demo)";

type PlaceKey =
  | "germany"
  | "saxony"
  | "amt"
  | "lindenthal"
  | "church"
  | "dresden"
  | "leipzig"
  | "usa"
  | "newYork"
  | "hamburg"
  | "verdun";

const PLACES: {
  key: PlaceKey;
  name: string;
  type: PlaceType;
  parent?: PlaceKey;
  lat?: number;
  lng?: number;
}[] = [
  {
    key: "germany",
    lat: 51.16,
    lng: 10.45,
    name: "Deutschland",
    type: "country",
  },
  {
    key: "saxony",
    lat: 51.1,
    lng: 13.2,
    name: "Sachsen",
    parent: "germany",
    type: "state",
  },
  { key: "amt", name: "Amt Lindenthal", parent: "saxony", type: "county" },
  {
    key: "lindenthal",
    lat: 51.03,
    lng: 13.58,
    name: "Lindenthal",
    parent: "amt",
    type: "village",
  },
  {
    key: "church",
    name: "Kirche St. Nikolai",
    parent: "lindenthal",
    type: "building",
  },
  {
    key: "dresden",
    lat: 51.05,
    lng: 13.74,
    name: "Dresden",
    parent: "saxony",
    type: "city",
  },
  {
    key: "leipzig",
    lat: 51.34,
    lng: 12.37,
    name: "Leipzig",
    parent: "saxony",
    type: "city",
  },
  {
    key: "hamburg",
    lat: 53.55,
    lng: 9.99,
    name: "Hamburg",
    parent: "germany",
    type: "city",
  },
  {
    key: "usa",
    lat: 39.8,
    lng: -98.6,
    name: "Vereinigte Staaten",
    type: "country",
  },
  {
    key: "newYork",
    lat: 40.71,
    lng: -74,
    name: "New York",
    parent: "usa",
    type: "city",
  },
  {
    key: "verdun",
    lat: 49.16,
    lng: 5.38,
    name: "Verdun, Frankreich",
    type: "city",
  },
];

interface Fact {
  type: EventType;
  date?: string;
  place?: PlaceKey;
  value?: string;
  description?: string;
  cause?: string;
}

interface PersonSeed {
  key: string;
  sex: Sex;
  given: string;
  surname: string;
  call?: string;
  born?: string;
  bornAt?: PlaceKey;
  died?: string;
  diedAt?: PlaceKey;
  living?: boolean;
  facts?: Fact[];
}

const L: PlaceKey = "lindenthal";
const D: PlaceKey = "dresden";

const PERSONS: PersonSeed[] = [
  // Generation 1
  {
    born: "um 1702",
    bornAt: L,
    died: "vor 3. Mai 1768",
    diedAt: L,
    facts: [
      { type: "occupation", value: "Huf- und Waffenschmied" },
      {
        date: "1727",
        place: L,
        type: "residence",
        value: "Schmiede am Mühlgraben",
      },
    ],
    given: "Johann Christoph",
    key: "jc",
    sex: "M",
    surname: "Lindner",
  },
  {
    born: "errechnet 1706",
    died: "zwischen 1740 und 1742",
    diedAt: L,
    given: "Anna Rosina",
    key: "ar",
    sex: "F",
    surname: "Vogel",
  },
  {
    born: "12.4.1715",
    bornAt: L,
    died: "2.11.1790",
    diedAt: L,
    given: "Maria Elisabeth",
    key: "me",
    sex: "F",
    surname: "Kühn",
  },
  // Generation 2
  {
    born: "14.2.1730",
    bornAt: L,
    call: "Gottfried",
    died: "9.1.1801",
    diedAt: L,
    facts: [
      { type: "occupation", value: "Schmiedemeister" },
      { date: "1762", place: L, type: "title", value: "Gerichtsschöppe" },
    ],
    given: "Johann Gottfried",
    key: "jg",
    sex: "M",
    surname: "Lindner",
  },
  {
    born: "3.9.1733",
    bornAt: L,
    call: "Dorothea",
    died: "21.3.1799",
    diedAt: L,
    given: "Anna Dorothea",
    key: "ad",
    sex: "F",
    surname: "Lindner",
  },
  {
    born: "28.6.1744",
    bornAt: L,
    died: "1812",
    diedAt: D,
    facts: [
      { type: "occupation", value: "Schulmeister" },
      { date: "von 1770 bis 1808", place: D, type: "residence" },
    ],
    given: "Carl Friedrich",
    key: "cf",
    sex: "M",
    surname: "Lindner",
  },
  {
    born: "um 1735",
    died: "17.10.1795",
    diedAt: L,
    given: "Christiana Sophia",
    key: "cs",
    sex: "F",
    surname: "Berger",
  },
  {
    born: "1728",
    died: "nach 1788",
    facts: [{ type: "occupation", value: "Müller" }],
    given: "Georg Heinrich",
    key: "gh",
    sex: "M",
    surname: "Richter",
  },
  // Generation 3
  {
    born: "12.3.1758",
    bornAt: L,
    call: "Gottlieb",
    died: "30.8.1825",
    diedAt: L,
    facts: [{ type: "occupation", value: "Schmied und Kirchvater" }],
    given: "Johann Gottlieb",
    key: "jgl",
    sex: "M",
    surname: "Lindner",
  },
  {
    born: "5.5.1761",
    bornAt: L,
    died: "19.1.1763",
    diedAt: L,
    facts: [{ cause: "Blattern", type: "custom" }],
    given: "Johanna Christiana",
    key: "jch",
    sex: "F",
    surname: "Lindner",
  },
  {
    born: "22.11.1760",
    bornAt: L,
    died: "4.4.1831",
    diedAt: L,
    given: "Maria Rosina",
    key: "mr",
    sex: "F",
    surname: "Richter",
  },
  // Generation 4
  {
    born: "7.7.1788",
    bornAt: L,
    call: "Wilhelm",
    died: "13.12.1857",
    diedAt: L,
    facts: [
      { type: "occupation", value: "Gutsbesitzer" },
      {
        date: "von 1813 bis 1814",
        type: "military",
        value: "Königlich Sächsische Armee, Leichte Infanterie",
      },
    ],
    given: "August Wilhelm",
    key: "aw",
    sex: "M",
    surname: "Lindner",
  },
  {
    born: "2.2.1791",
    bornAt: L,
    died: "1870",
    given: "Friederike Wilhelmine",
    key: "fw",
    sex: "F",
    surname: "Lindner",
  },
  {
    born: "1794",
    bornAt: D,
    died: "8.6.1849",
    diedAt: L,
    given: "Henriette Amalie",
    key: "ha",
    sex: "F",
    surname: "Schubert",
  },
  // Generation 5
  {
    born: "19.4.1818",
    bornAt: L,
    call: "August",
    died: "1.2.1889",
    diedAt: D,
    facts: [
      { type: "occupation", value: "Kaufmann" },
      {
        date: "1852",
        place: D,
        type: "residence",
        value: "Pirnaische Vorstadt",
      },
      { type: "religion", value: "evangelisch-lutherisch" },
    ],
    given: "Carl August",
    key: "ca",
    sex: "M",
    surname: "Lindner",
  },
  {
    born: "30.10.1822",
    bornAt: L,
    died: "nach 1900",
    diedAt: "newYork",
    facts: [
      {
        date: "Mai 1848",
        description: "Mit dem Segelschiff »Elbe« ab Hamburg",
        place: "hamburg",
        type: "emigration",
      },
      {
        date: "1850",
        place: "newYork",
        type: "census",
        value: "US Federal Census",
      },
    ],
    given: "Emilie Auguste",
    key: "ea",
    sex: "F",
    surname: "Lindner",
  },
  {
    born: "1824",
    died: "11.9.1851",
    diedAt: D,
    facts: [{ cause: "Kindbettfieber", type: "custom" }],
    given: "Louise Bertha",
    key: "lb",
    sex: "F",
    surname: "Franke",
  },
  {
    born: "6.1.1830",
    bornAt: D,
    died: "1905",
    diedAt: D,
    given: "Clara Therese",
    key: "ct",
    sex: "F",
    surname: "Neumann",
  },
  // Generation 6
  {
    born: "23.8.1847",
    bornAt: D,
    call: "Otto",
    died: "15.5.1921",
    diedAt: D,
    facts: [
      { type: "occupation", value: "Buchdrucker" },
      {
        date: "1867",
        place: "leipzig",
        type: "education",
        value: "Lehre bei B. G. Teubner",
      },
    ],
    given: "Hermann Otto",
    key: "ho",
    sex: "M",
    surname: "Lindner",
  },
  {
    born: "9.3.1856",
    bornAt: D,
    died: "1931",
    given: "Paul Richard",
    key: "pr",
    sex: "M",
    surname: "Lindner",
  },
  {
    born: "um 1860",
    bornAt: D,
    given: "Anna Martha",
    key: "am",
    sex: "F",
    surname: "Krause",
  },
  {
    born: "geschätzt 1838",
    given: "Wilhelmine",
    key: "wk",
    sex: "F",
    surname: "Krause",
  },
  {
    born: "1853",
    died: "1930",
    diedAt: D,
    given: "Ida Marie",
    key: "im",
    sex: "F",
    surname: "Hoffmann",
  },
  // Generation 7
  {
    born: "4.6.1878",
    bornAt: D,
    call: "Walter",
    died: "März 1916",
    diedAt: "verdun",
    facts: [
      {
        date: "von 1914 bis 1916",
        type: "military",
        value: "Infanterie-Regiment 102",
      },
      { type: "occupation", value: "Schriftsetzer" },
    ],
    given: "Walter Hermann",
    key: "wh",
    sex: "M",
    surname: "Lindner",
  },
  {
    born: "17.12.1882",
    bornAt: D,
    call: "Elsa",
    died: "2.2.1965",
    diedAt: D,
    given: "Elsa Marie",
    key: "em",
    sex: "F",
    surname: "Lindner",
  },
  {
    born: "1879",
    died: "13.2.1945",
    diedAt: D,
    facts: [{ type: "occupation", value: "Lokomotivführer" }],
    given: "Friedrich Wilhelm",
    key: "fb",
    sex: "M",
    surname: "Brandt",
  },
  // Generation 8
  {
    born: "21.5.1908",
    bornAt: D,
    call: "Hans",
    died: "1987",
    diedAt: D,
    facts: [{ type: "occupation", value: "Ingenieur" }],
    given: "Hans Friedrich",
    key: "hb",
    sex: "M",
    surname: "Brandt",
  },
  {
    born: "8.8.1911",
    bornAt: D,
    died: "1999",
    given: "Gertrud Elsa",
    key: "ge",
    sex: "F",
    surname: "Brandt",
  },
  {
    born: "1912",
    died: "2001",
    given: "Ilse Margarete",
    key: "iw",
    sex: "F",
    surname: "Winkler",
  },
  // Generation 9 and 10
  {
    born: "3.3.1938",
    bornAt: D,
    given: "Renate",
    key: "rb",
    living: true,
    sex: "F",
    surname: "Brandt",
  },
  {
    born: "14.9.1941",
    bornAt: D,
    died: "2015",
    given: "Klaus",
    key: "kb",
    sex: "M",
    surname: "Brandt",
  },
  {
    born: "1943",
    given: "Michael",
    key: "ms",
    living: true,
    sex: "M",
    surname: "Sommer",
  },
  {
    born: "1935",
    died: "2010",
    given: "Dieter",
    key: "dw",
    sex: "M",
    surname: "Wolf",
  },
  {
    born: "27.6.1965",
    bornAt: D,
    facts: [{ type: "occupation", value: "Archivarin" }],
    given: "Sabine",
    key: "sw",
    living: true,
    sex: "F",
    surname: "Wolf",
  },
];

interface FamilySeed {
  key: string;
  type: FamilyType;
  p1?: string;
  p2?: string;
  married?: string;
  marriedAt?: PlaceKey;
  divorced?: string;
  children: (
    | string
    | { key: string; r1?: ParentRelation; r2?: ParentRelation }
  )[];
}

const FAMILIES: FamilySeed[] = [
  {
    children: ["jg", "ad"],
    key: "f1",
    married: "20.1.1728",
    marriedAt: "church",
    p1: "jc",
    p2: "ar",
    type: "marriage",
  },
  {
    children: ["cf"],
    key: "f2",
    married: "um 1742",
    marriedAt: "church",
    p1: "jc",
    p2: "me",
    type: "marriage",
  },
  {
    children: ["jgl", "jch"],
    key: "f3",
    married: "8.11.1756",
    marriedAt: "church",
    p1: "jg",
    p2: "cs",
    type: "marriage",
  },
  {
    children: ["mr"],
    key: "f4",
    married: "1755",
    marriedAt: "church",
    p1: "gh",
    p2: "ad",
    type: "marriage",
  },
  // Cousin marriage: both spouses are grandchildren of Johann Christoph.
  {
    children: ["aw", "fw"],
    key: "f5",
    married: "17.5.1785",
    marriedAt: "church",
    p1: "jgl",
    p2: "mr",
    type: "marriage",
  },
  {
    children: ["ca", "ea"],
    key: "f6",
    married: "1815",
    marriedAt: D,
    p1: "aw",
    p2: "ha",
    type: "marriage",
  },
  {
    children: ["ho"],
    key: "f7",
    married: "4.10.1845",
    marriedAt: D,
    p1: "ca",
    p2: "lb",
    type: "marriage",
  },
  {
    children: ["pr", { key: "am", r1: "adopted", r2: "adopted" }],
    key: "f8",
    married: "1853",
    marriedAt: D,
    p1: "ca",
    p2: "ct",
    type: "marriage",
  },
  { children: ["am"], key: "f9", p2: "wk", type: "unmarried" },
  {
    children: ["wh", "em"],
    key: "f10",
    married: "1875",
    marriedAt: D,
    p1: "ho",
    p2: "im",
    type: "marriage",
  },
  {
    children: ["hb", "ge"],
    key: "f11",
    married: "10.6.1905",
    marriedAt: D,
    p1: "fb",
    p2: "em",
    type: "marriage",
  },
  {
    children: ["rb", "kb"],
    key: "f12",
    married: "1936",
    marriedAt: D,
    p1: "hb",
    p2: "iw",
    type: "marriage",
  },
  {
    children: ["sw"],
    divorced: "1979",
    key: "f13",
    married: "1962",
    marriedAt: D,
    p1: "dw",
    p2: "rb",
    type: "marriage",
  },
  {
    children: [],
    key: "f14",
    married: "2003",
    marriedAt: D,
    p1: "kb",
    p2: "ms",
    type: "civil_union",
  },
];

interface Ids {
  places: Map<PlaceKey, string>;
  persons: Map<string, string>;
  families: Map<string, string>;
  births: Map<string, string>;
  marriages: Map<string, string>;
}

const need = <K>(map: Map<K, string>, key: K): string => {
  const id = map.get(key);
  if (id === undefined) {
    throw new Error(`Demo data refers to unknown key "${String(key)}"`);
  }
  return id;
};

const seedPlaces = (tx: Tx, ids: Ids): void => {
  for (const place of PLACES) {
    ids.places.set(
      place.key,
      addPlace(tx, {
        lat: place.lat,
        lng: place.lng,
        name: place.name,
        parentId: place.parent ? need(ids.places, place.parent) : null,
        type: place.type,
      })
    );
  }
  addPlaceName(tx, need(ids.places, "lindenthal"), {
    date: parseDate("von 1350 bis 1650"),
    name: "Lyndental",
  });
  addPlaceName(tx, need(ids.places, "newYork"), {
    date: parseDate("bis 1664"),
    language: "nl",
    name: "Nieuw Amsterdam",
  });
};

const placeId = (ids: Ids, key: PlaceKey | undefined): string | null =>
  key ? need(ids.places, key) : null;

const seedPerson = (tx: Tx, ids: Ids, seed: PersonSeed): void => {
  const personId = addPerson(tx, {
    isLiving: seed.living ?? false,
    name: { callName: seed.call, given: seed.given, surname: seed.surname },
    sex: seed.sex,
  });
  ids.persons.set(seed.key, personId);
  if (seed.born) {
    ids.births.set(
      seed.key,
      addEvent(tx, {
        date: parseDate(seed.born),
        isPrimary: true,
        placeId: placeId(ids, seed.bornAt),
        principalId: personId,
        type: "birth",
      })
    );
  }
  if (seed.died) {
    addEvent(tx, {
      date: parseDate(seed.died),
      isPrimary: true,
      placeId: placeId(ids, seed.diedAt),
      principalId: personId,
      type: "death",
    });
  }
  for (const fact of seed.facts ?? []) {
    addEvent(tx, {
      cause: fact.cause,
      customLabel: fact.type === "custom" ? "Todesursache" : null,
      date: fact.date ? parseDate(fact.date) : null,
      description: fact.description,
      placeId: placeId(ids, fact.place),
      principalId: personId,
      type: fact.type,
      value: fact.value,
    });
  }
};

const seedFamily = (tx: Tx, ids: Ids, seed: FamilySeed): void => {
  const familyId = addFamily(tx, {
    partner1Id: seed.p1 ? need(ids.persons, seed.p1) : null,
    partner2Id: seed.p2 ? need(ids.persons, seed.p2) : null,
    type: seed.type,
  });
  ids.families.set(seed.key, familyId);
  if (seed.married) {
    ids.marriages.set(
      seed.key,
      addEvent(tx, {
        date: parseDate(seed.married),
        familyId,
        placeId: placeId(ids, seed.marriedAt),
        type: "marriage",
      })
    );
  }
  if (seed.divorced) {
    addEvent(tx, {
      date: parseDate(seed.divorced),
      familyId,
      type: "divorce",
    });
  }
  for (const [index, child] of seed.children.entries()) {
    const entry = typeof child === "string" ? { key: child } : child;
    addChild(tx, familyId, need(ids.persons, entry.key), {
      relationToPartner1: entry.r1 ?? "biological",
      relationToPartner2: entry.r2 ?? "biological",
      sortOrder: index,
    });
  }
};

/** Baptisms with godparents and marriages with witnesses. */
const seedRoles = (tx: Tx, ids: Ids): Map<string, string> => {
  const person = (key: string) => need(ids.persons, key);
  const church = need(ids.places, "church");
  const baptisms = new Map<string, string>();
  const baptism = (
    child: string,
    date: string,
    others: { key: string; role: ParticipantRole; detail?: string }[]
  ) => {
    baptisms.set(
      child,
      addEvent(tx, {
        date: parseDate(date),
        participants: others.map((other) => ({
          personId: person(other.key),
          role: other.role,
          roleDetail: other.detail,
        })),
        placeId: church,
        principalId: person(child),
        type: "baptism",
      })
    );
  };
  baptism("jg", "16.2.1730", []);
  baptism("jgl", "14.3.1758", [
    { key: "cf", role: "godparent" },
    { key: "ad", role: "godparent" },
    { detail: "Pfarrer", key: "gh", role: "witness" },
  ]);
  baptism("mr", "24.11.1760", [{ key: "cs", role: "godparent" }]);
  baptism("aw", "9.7.1788", [
    { key: "cf", role: "godparent" },
    { key: "jg", role: "godparent" },
  ]);
  baptism("ca", "21.4.1818", [{ key: "fw", role: "godparent" }]);

  const witness = (family: string, key: string, detail: string) => {
    tx.insert(eventParticipants, {
      eventId: need(ids.marriages, family),
      personId: person(key),
      role: "witness",
      roleDetail: detail,
    });
  };
  witness("f5", "cf", "Trauzeuge des Bräutigams");
  witness("f5", "gh", "Brautvater");
  witness("f3", "jc", "Vater des Bräutigams");

  addEvent(tx, {
    date: parseDate("1861"),
    description: "Annahme an Kindes statt durch Carl August und Clara Lindner",
    placeId: need(ids.places, "dresden"),
    principalId: person("am"),
    type: "adoption",
  });
  return baptisms;
};

const event = (id: string | undefined): CitationTarget[] =>
  id ? [{ id, kind: "event" }] : [];

const seedEvidence = (
  tx: Tx,
  ids: Ids,
  baptisms: Map<string, string>
): void => {
  const person = (key: string) => need(ids.persons, key);
  const archive = addRepository(tx, {
    address: "Kirchgasse 2, Lindenthal",
    name: "Pfarrarchiv Lindenthal",
    note: "Einsicht nach Voranmeldung, Di und Do.",
  });
  const stateArchive = addRepository(tx, {
    name: "Sächsisches Staatsarchiv, Hauptstaatsarchiv Dresden",
    url: "https://www.staatsarchiv.sachsen.de",
  });
  const baptismBook = addSource(tx, {
    abbreviation: "KB Lindenthal Tf",
    callNumber: "KB 3",
    repositoryId: archive,
    title: "Kirchenbuch Lindenthal, Taufen 1720–1790",
    type: "church_book",
  });
  const marriageBook = addSource(tx, {
    abbreviation: "KB Lindenthal Tr",
    callNumber: "KB 5",
    repositoryId: archive,
    title: "Kirchenbuch Lindenthal, Trauungen 1700–1800",
    type: "church_book",
  });
  const burialBook = addSource(tx, {
    callNumber: "KB 7",
    repositoryId: archive,
    title: "Kirchenbuch Lindenthal, Bestattungen 1740–1830",
    type: "church_book",
  });
  const civil = addSource(tx, {
    repositoryId: stateArchive,
    title: "Standesamt Dresden I, Geburtenregister 1876–1910",
    type: "civil_register",
  });
  const bible = addSource(tx, {
    author: "Familie Lindner",
    note: "Im Besitz von Sabine Wolf. Einträge ab 1785 von verschiedenen Händen.",
    title: "Familienbibel Lindner",
    type: "book",
  });
  const passengers = addSource(tx, {
    repositoryId: null,
    title: "Hamburger Passagierlisten 1848",
    type: "other",
  });

  const cite = (
    sourceId: string,
    page: string,
    quality: number,
    targets: CitationTarget[],
    transcription?: string,
    date?: string
  ) =>
    addCitation(tx, {
      date: date ? parseDate(date) : null,
      page,
      quality,
      sourceId,
      targets,
      transcription,
    });

  cite(
    baptismBook,
    "S. 112, Nr. 9",
    3,
    [...event(baptisms.get("jgl")), ...event(ids.births.get("jgl"))],
    "d. 14. Martii ist Meister Johann Gottfried Lindners, Schmidts allhier, und Christianen Sophien geb. Bergerin Söhnlein getaufft worden, so den 12. huj. gebohren. Nahmens Johann Gottlieb. Pathen: Carl Friedrich Lindner, des Kindes Vaters Bruder; Anna Dorothea Richterin.",
    "14.3.1758"
  );
  cite(
    baptismBook,
    "S. 31, Nr. 4",
    3,
    [...event(baptisms.get("jg")), ...event(ids.births.get("jg"))],
    "Johann Gottfried, Joh. Christoph Lindners Huffschmidts Söhnlein.",
    "16.2.1730"
  );
  cite(baptismBook, "S. 118, Nr. 21", 3, [
    ...event(baptisms.get("mr")),
    ...event(ids.births.get("mr")),
  ]);
  cite(
    marriageBook,
    "S. 201, Nr. 3",
    3,
    event(ids.marriages.get("f5")),
    "Der Junggeselle Johann Gottlieb Lindner mit Jungfer Maria Rosina Richterin; sind Geschwisterkinder, mit hoher Dispensation copuliret.",
    "17.5.1785"
  );
  cite(marriageBook, "S. 96", 2, event(ids.marriages.get("f1")));
  cite(marriageBook, "S. 154, Nr. 7", 3, event(ids.marriages.get("f3")));
  cite(
    burialBook,
    "S. 58",
    2,
    [{ id: person("jc"), kind: "person" }],
    "Mstr. Johann Christoph Lindner, alt 66 Jahr.",
    "3.5.1768"
  );
  cite(civil, "Nr. 1432/1878", 3, event(ids.births.get("wh")));
  cite(civil, "Nr. 2977/1882", 3, event(ids.births.get("em")));
  cite(bible, "Vorsatzblatt", 1, [
    { id: person("aw"), kind: "person" },
    { id: person("fw"), kind: "person" },
    { id: person("ca"), kind: "person" },
  ]);
  cite(passengers, "Schiff Elbe, Zwischendeck, Nr. 87", 2, [
    { id: person("ea"), kind: "person" },
  ]);

  addNote(
    tx,
    { id: person("jc"), kind: "person" },
    "Geburtsjahr aus der Altersangabe im Bestattungseintrag errechnet (66 Jahre, 1768). Herkunft unklar – der Name Lindner kommt im Taufbuch vor 1720 nicht vor."
  );
  addNote(
    tx,
    { id: person("am"), kind: "person" },
    "Leibliche Mutter laut Adoptionsakte Wilhelmine Krause, Dienstmagd. Vater nicht genannt."
  );
  addNote(
    tx,
    { id: need(ids.families, "f5"), kind: "family" },
    "Ehe zwischen Cousin und Cousine: Beide sind Enkel von Johann Christoph Lindner. Dadurch Ahnenschwund ab der 4. Generation."
  );
  addName(tx, person("ea"), {
    given: "Emily",
    language: "en",
    sortOrder: 1,
    surname: "Lindner",
    type: "immigrant",
  });
  addName(tx, person("ea"), {
    given: "Emily",
    sortOrder: 2,
    surname: "Baker",
    type: "married",
  });
  addName(tx, person("rb"), {
    given: "Renate",
    sortOrder: 1,
    surname: "Wolf",
    type: "married",
  });
  addName(tx, person("jc"), {
    given: "Hans Christoff",
    sortOrder: 1,
    surname: "Lindtner",
    type: "variant",
  });

  addTask(tx, {
    description:
      "Bestattungsbuch 1768 nochmals prüfen: genaues Sterbedatum fehlt, nur Begräbnis am 3. Mai belegt.",
    priority: "high",
    target: { id: person("jc"), kind: "person" },
    title: "Sterbedatum von Johann Christoph Lindner klären",
  });
  addTask(tx, {
    description: "Taufbücher der Nachbarpfarreien um 1700–1705 durchsehen.",
    target: { id: person("jc"), kind: "person" },
    title: "Herkunft der Familie Lindner vor 1727",
  });
  addTask(tx, {
    priority: "low",
    target: { id: person("ea"), kind: "person" },
    title: "US Census 1860–1900 nach Emily Baker durchsuchen",
  });
  addTask(tx, {
    status: "in_progress",
    target: { id: person("wk"), kind: "person" },
    title: "Adoptionsakte im Stadtarchiv Dresden bestellen",
  });
  addTask(tx, {
    description: "Scan der Seiten mit den Einträgen 1785–1860.",
    title: "Familienbibel digitalisieren",
  });
};

export interface DemoResult {
  homePersonId: string;
  personCount: number;
}

/** Fills an (empty) tree with the demo family in one atomic write. */
export const createDemoTree = async (store: TreeStore): Promise<DemoResult> => {
  const homePersonId = await store.write(
    (tx) => {
      const ids: Ids = {
        births: new Map(),
        families: new Map(),
        marriages: new Map(),
        persons: new Map(),
        places: new Map(),
      };
      seedPlaces(tx, ids);
      for (const seed of PERSONS) {
        seedPerson(tx, ids, seed);
      }
      for (const seed of FAMILIES) {
        seedFamily(tx, ids, seed);
      }
      seedEvidence(tx, ids, seedRoles(tx, ids));
      const home = need(ids.persons, "sw");
      tx.setMeta(META_KEYS.homePersonId, home);
      tx.setMeta(META_KEYS.name, DEMO_PROJECT_NAME);
      return home;
    },
    { log: false, reindex: false }
  );
  await store.rebuildSearchIndex();
  return { homePersonId, personCount: PERSONS.length };
};
