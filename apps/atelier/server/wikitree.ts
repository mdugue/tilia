import { z } from "zod";

import type {
  RecordPerson,
  RecordRelative,
  ResearchFact,
  ResearchRecord,
} from "../src/research/types.ts";

/*
 * WikiTree through its public API: one large tree that everyone writes at,
 * open profiles only, no account. https://github.com/wikitree/wikitree-api
 */

export const WIKITREE = "WikiTree";
const API = "https://api.wikitree.com/api.php";
const PAGE = "https://www.wikitree.com/wiki/";
/** The API asks every app for a name; without one it slows down early. */
const APP_ID = "UrahnAtelier";
const TIMEOUT_MS = 20_000;
const MAX_HITS = 15;
const MAX_FAMILY = 100;

const FIELDS = [
  "Id",
  "Name",
  "FirstName",
  "MiddleName",
  "RealName",
  "LastNameAtBirth",
  "LastNameCurrent",
  "Gender",
  "BirthDate",
  "DeathDate",
  "BirthLocation",
  "DeathLocation",
  "Father",
  "Mother",
  "IsLiving",
  "DataStatus",
  "Spouses",
].join(",");

const text = z.string().nullish();

/** An object by key; one with nothing in it arrives as an empty list. */
const keyed = <T extends z.ZodType>(value: T) =>
  z.preprocess(
    (given) => (Array.isArray(given) ? {} : given),
    z.record(z.string(), value).nullish()
  );
/** 0 for nobody, `null` for a private profile. */
const link = z.coerce.number().nullish();
const spouse = z.object({ Id: z.coerce.number() });

const profile = z.object({
  BirthDate: text,
  BirthLocation: text,
  DataStatus: keyed(z.unknown()),
  DeathDate: text,
  DeathLocation: text,
  Father: link,
  FirstName: text,
  Gender: text,
  Id: z.coerce.number(),
  IsLiving: z.coerce.number().nullish(),
  LastNameAtBirth: text,
  LastNameCurrent: text,
  MiddleName: text,
  Mother: link,
  Name: text,
  RealName: text,
  Spouses: z.array(spouse).or(z.record(z.string(), spouse)).nullish(),
});
type Profile = z.infer<typeof profile>;

const searchAnswer = z
  .array(z.object({ matches: z.array(profile).nullish() }))
  .min(1);
const peopleAnswer = z
  .array(
    z.object({
      people: keyed(profile),
      resultByKey: keyed(z.object({ Id: z.coerce.number().nullish() })),
    })
  )
  .min(1);

const MONTHS = "JAN FEB MAR APR MAY JUN JUL AUG SEP OCT NOV DEC".split(" ");
const DATE = /^(?<year>\d{4})-(?<month>\d{2})-(?<day>\d{2})$/u;
const PREFIX: Record<string, string> = {
  after: "AFT ",
  before: "BEF ",
  guess: "ABT ",
};

/** "1857-04-00", said to be a guess → "ABT APR 1857". */
export const canonicalDate = (
  value: string | null | undefined,
  status?: unknown
): string | null => {
  const { year, month, day } = DATE.exec(value ?? "")?.groups ?? {};
  if (!Number(year)) {
    return null;
  }
  const monthName = MONTHS[Number(month) - 1];
  const parts = [
    monthName && Number(day) > 0 ? Number(day) : null,
    monthName,
    Number(year),
  ];
  const prefix = typeof status === "string" ? (PREFIX[status] ?? "") : "";
  return prefix + parts.filter(Boolean).join(" ");
};

const factOf = (
  entry: Profile,
  date: "BirthDate" | "DeathDate",
  place: "BirthLocation" | "DeathLocation"
): ResearchFact => ({
  date: canonicalDate(entry[date], entry.DataStatus?.[date]),
  place: entry[place]?.trim() || null,
});

const SEX: Record<string, "M" | "F"> = { Female: "F", Male: "M" };

const personOf = (entry: Profile): RecordPerson | null => {
  // A private profile has no name, and the living are nobody's finding.
  if (!entry.Name || entry.IsLiving) {
    return null;
  }
  const given = [entry.FirstName ?? entry.RealName, entry.MiddleName]
    .filter(Boolean)
    .join(" ")
    .trim();
  return {
    birth: factOf(entry, "BirthDate", "BirthLocation"),
    death: factOf(entry, "DeathDate", "DeathLocation"),
    given: given || null,
    id: entry.Name,
    sex: SEX[entry.Gender ?? ""] ?? "U",
    surname: entry.LastNameAtBirth?.trim() || null,
    url: PAGE + encodeURIComponent(entry.Name),
  };
};

const spouseIds = ({ Spouses }: Profile): number[] =>
  Object.values(Spouses ?? {}).map(({ Id }) => Id);

/** The profile and the family around it, told by who names whom. */
const recordOf = (
  key: Profile,
  people: readonly Profile[]
): ResearchRecord | null => {
  const person = personOf(key);
  if (!person) {
    return null;
  }
  const byId = new Map(people.map((entry) => [entry.Id, entry]));
  const relatives: RecordRelative[] = [];
  const add = (
    relation: RecordRelative["relation"],
    entry: Profile | undefined,
    coParentId: string | null = null
  ) => {
    const relative = entry && personOf(entry);
    if (relative) {
      relatives.push({ coParentId, person: relative, relation });
    }
  };
  for (const parent of [key.Father, key.Mother]) {
    add("parent", byId.get(parent ?? 0));
  }
  const partners = new Set(spouseIds(key));
  const children = people.filter(
    ({ Father, Mother }) => Father === key.Id || Mother === key.Id
  );
  const coParentOf = ({ Father, Mother }: Profile) =>
    (Father === key.Id ? Mother : Father) ?? 0;
  for (const child of children) {
    partners.add(coParentOf(child));
  }
  for (const partner of partners) {
    add("partner", byId.get(partner));
  }
  for (const child of children) {
    add("child", child, byId.get(coParentOf(child))?.Name ?? null);
  }
  for (const entry of people) {
    // Only who shares both parents: a half-sibling is another family.
    const isSibling =
      entry.Id !== key.Id &&
      Boolean(key.Father && key.Mother) &&
      entry.Father === key.Father &&
      entry.Mother === key.Mother;
    if (isSibling) {
      add("sibling", entry);
    }
  }
  return { person, relatives, site: WIKITREE };
};

export interface WikiTreeSearch {
  given?: string;
  surname: string;
  birthYear?: number;
  /** Years the birth may lie before or after. */
  spread?: number;
  birthPlace?: string;
  fatherSurname?: string;
  motherSurname?: string;
}

export interface WikiTree {
  search: (
    query: WikiTreeSearch,
    signal?: AbortSignal
  ) => Promise<RecordPerson[]>;
  /** `null` where the profile is private, of a living person or not there. */
  read: (id: string, signal?: AbortSignal) => Promise<ResearchRecord | null>;
}

type Fetch = (url: string, init: RequestInit) => Promise<Response>;

export const createWikiTree = (request: Fetch = fetch): WikiTree => {
  const ask = async (
    parameters: Record<string, string | number | undefined>,
    signal?: AbortSignal
  ): Promise<unknown> => {
    const body = new URLSearchParams({ appId: APP_ID, fields: FIELDS });
    for (const [name, value] of Object.entries(parameters)) {
      if (value !== undefined && value !== "") {
        body.set(name, String(value));
      }
    }
    const timeout = AbortSignal.timeout(TIMEOUT_MS);
    const response = await request(API, {
      body,
      method: "POST",
      signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
    });
    if (!response.ok) {
      throw new Error(`WikiTree answered with status ${response.status}.`);
    }
    return await response.json();
  };
  return {
    read: async (id, signal) => {
      const answer = peopleAnswer.parse(
        await ask(
          { action: "getPeople", keys: id, limit: MAX_FAMILY, nuclear: 1 },
          signal
        )
      );
      const people = Object.values(answer[0]?.people ?? {});
      const keyId = answer[0]?.resultByKey?.[id]?.Id;
      const key = people.find((entry) => entry.Id === keyId);
      return key ? recordOf(key, people) : null;
    },
    search: async (query, signal) => {
      const answer = searchAnswer.parse(
        await ask(
          {
            BirthDate: query.birthYear
              ? `${String(query.birthYear).padStart(4, "0")}-00-00`
              : undefined,
            BirthLocation: query.birthPlace,
            FirstName: query.given,
            LastName: query.surname,
            action: "searchPerson",
            dateInclude: "neither",
            dateSpread: query.birthYear ? (query.spread ?? 5) : undefined,
            fatherLastName: query.fatherSurname,
            limit: MAX_HITS,
            motherLastName: query.motherSurname,
          },
          signal
        )
      );
      return (answer[0]?.matches ?? []).flatMap(
        (entry) => personOf(entry) ?? []
      );
    },
  };
};
