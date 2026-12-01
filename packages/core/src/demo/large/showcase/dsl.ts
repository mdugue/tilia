import { fromJdn, parseDate } from "../../../dates";
import type { HistoricalDate } from "../../../dates";
import type { SanityCode } from "../../../sanity";
import type {
  EventType,
  FamilyType,
  NameType,
  ParentRelation,
  Sex,
} from "../../../schema";
import type { DemoBuilder } from "../../kit/builder";
import {
  calendarOf,
  exactJdnOf,
  midJdnOf,
  yearOfJdn,
  yearsToDays,
} from "../../kit/dates";
import type { Culture, DemoCatalog } from "../../model";
import { placeIdOf, SETTLEMENT_OF } from "../places";
import type { PlaceIds } from "../places";
import type { ParentHook, SimPerson } from "../simulate";
import { findVillage, villageOf } from "../villages";

/*
 * A small declarative language for the hand-authored showcase cases. Each
 * topic module lists its persons and families as data; `buildShowcase` turns
 * them into rows (with the baptism and burial a register would add) and
 * collects the hooks that tie the cases into the procedural mass.
 */

export interface Fact {
  type: EventType;
  date?: string;
  place?: string;
  value?: string;
  description?: string;
  cause?: string;
  /** Label of a `custom` event. */
  label?: string;
  negated?: boolean;
}

export interface ExtraName {
  type: NameType;
  given?: string;
  surname?: string;
  prefix?: string;
  surnamePrefix?: string;
  suffix?: string;
  nickname?: string;
  call?: string;
  language?: string;
  date?: string;
}

export interface PersonSeed {
  key: string;
  sex: Sex;
  given?: string;
  surname?: string;
  call?: string;
  prefix?: string;
  surnamePrefix?: string;
  nameType?: NameType;
  born?: string;
  died?: string;
  /** Birth place key; defaults to the module's home. */
  at?: string;
  diedAt?: string;
  /** `null`: unknown whether the person is still alive. */
  living?: boolean | null;
  priv?: boolean;
  occ?: string;
  facts?: Fact[];
  names?: ExtraName[];
  /** Cause on the death event. */
  cause?: string;
  /** No automatic baptism and burial. */
  plain?: boolean;
  /** Not in the parish or civil registers: no automatic citations. */
  offRecord?: boolean;
  /** Village key: this person is born into a family of the mass. */
  parents?: string;
  /** Village key: this person marries into the mass. */
  continues?: string;
  culture?: Culture;
}

export type ChildSeed =
  | string
  | { key: string; r1?: ParentRelation; r2?: ParentRelation };

export interface FamilySeed {
  key: string;
  type?: FamilyType;
  p1?: string;
  p2?: string;
  married?: string;
  at?: string;
  divorced?: string;
  children?: ChildSeed[];
  /** No automatic citation for the marriage. */
  offRecord?: boolean;
}

export type ShowcaseTopic =
  | "collapse"
  | "patchwork"
  | "parentage"
  | "couples"
  | "births"
  | "names"
  | "dates"
  | "roles"
  | "migration"
  | "problems";

export interface KinshipExpectation {
  from: string;
  to: string;
  /** German term of the closest relationship (`findRelation`). */
  term: string;
  /** Terms of the first blood relationships `findRelations` lists. */
  all?: string[];
}

export interface SanityExpectation {
  code: SanityCode;
  /** Person keys in the order the checker reports them. */
  persons: string[];
}

/** One documented case; `docs/DEMO_FAMILIES.md` is generated from these. */
export interface ShowcaseCase {
  id: string;
  title: string;
  /** Person keys, the one to open first comes first. */
  persons: string[];
  family?: string;
  demonstrates: string;
  /** Where to look in the app. */
  lookAt: string;
  expected?: string;
  kinship?: KinshipExpectation[];
  sanity?: SanityExpectation[];
}

export interface ShowcaseContext {
  builder: DemoBuilder;
  person: (key: string) => string;
  family: (key: string) => string;
  place: (key: string) => string;
  /** Ids of the automatically created events, by person or family key. */
  birth: (key: string) => string;
  baptism: (key: string) => string;
  death: (key: string) => string;
  marriage: (key: string) => string;
}

export interface ShowcaseModule {
  topic: ShowcaseTopic;
  /** Default place key of births, deaths and marriages. */
  home: string;
  persons: PersonSeed[];
  families: FamilySeed[];
  cases: ShowcaseCase[];
  extras?: (context: ShowcaseContext) => void;
}

type PersonExtra = Omit<
  PersonSeed,
  "key" | "sex" | "given" | "surname" | "born" | "died"
>;

/** Terse person seed: key, sex, given, surname, born, died, the rest. */
export const person = (
  key: string,
  sex: Sex,
  given: string,
  surname: string,
  born?: string,
  died?: string,
  extra: PersonExtra = {}
): PersonSeed => ({
  ...extra,
  born,
  died,
  given: given || undefined,
  key,
  sex,
  surname: surname || undefined,
});

/** Terse family seed: key, partners, marriage date, children, the rest. */
export const family = (
  key: string,
  p1: string | null,
  p2: string | null,
  married: string | null,
  children: ChildSeed[] = [],
  extra: Omit<FamilySeed, "key" | "p1" | "p2" | "married" | "children"> = {}
): FamilySeed => ({
  ...extra,
  children,
  key,
  married: married ?? undefined,
  p1: p1 ?? undefined,
  p2: p2 ?? undefined,
});

// --- Building --------------------------------------------------------------------

export interface ShowcaseIndex {
  persons: Map<string, string>;
  families: Map<string, string>;
  seeds: SimPerson[];
  hooks: ParentHook[];
}

interface Built {
  seed: PersonSeed;
  id: string;
  home: string;
  birth: HistoricalDate | null;
  death: HistoricalDate | null;
  birthEvents: string[];
  fatherId?: string;
  motherId?: string;
}

interface BuildState {
  builder: DemoBuilder;
  places: PlaceIds;
  catalog: DemoCatalog;
  built: Map<string, Built>;
  families: Map<string, string>;
  events: Map<string, string>;
}

const BAPTISM_UNTIL = 1876;
const BURIAL_UNTIL = 1900;
const BAPTISM_DELAY_DAYS = 2;
const BURIAL_DELAY_DAYS = 3;

const need = <T>(map: ReadonlyMap<string, T>, key: string, what: string): T => {
  const value = map.get(key);
  if (value === undefined) {
    throw new Error(`Showcase refers to unknown ${what} "${key}"`);
  }
  return value;
};

const settlementOf = (place: string): string =>
  SETTLEMENT_OF.get(place) ?? place;

const cultureAt = (place: string, fallback: Culture | undefined): Culture =>
  findVillage(settlementOf(place))?.culture ?? fallback ?? "de";

const churchOf = (place: string): string | null => {
  const village = findVillage(settlementOf(place));
  return village && village.key === settlementOf(place) ? village.church : null;
};

const shifted = (date: HistoricalDate, days: number): HistoricalDate | null => {
  const jdn = exactJdnOf(date);
  return jdn === null
    ? null
    : {
        date: fromJdn(jdn + days, calendarOf(date)),
        kind: "point",
        qualifier: "EXACT",
      };
};

const labelOf = (seed: PersonSeed): string =>
  [seed.prefix, seed.given, seed.surnamePrefix, seed.surname]
    .filter((part) => part !== undefined)
    .join(" ");

const addNames = (state: BuildState, id: string, seed: PersonSeed): void => {
  if (seed.given !== undefined || seed.surname !== undefined) {
    state.builder.addName(id, {
      callName: seed.call,
      given: seed.given,
      isPrimary: true,
      prefix: seed.prefix,
      sortOrder: 0,
      surname: seed.surname,
      surnamePrefix: seed.surnamePrefix,
      type: seed.nameType ?? "birth",
    });
  }
  for (const [index, name] of (seed.names ?? []).entries()) {
    const { call, date, ...fields } = name;
    state.builder.addName(id, {
      ...fields,
      callName: call,
      date: date === undefined ? null : parseDate(date),
      sortOrder: index + 1,
    });
  }
};

const addRite = (
  state: BuildState,
  built: Built,
  type: "baptism" | "burial",
  date: HistoricalDate | null,
  place: string
): string | null => {
  const { seed } = built;
  const church = churchOf(place);
  const jdn = exactJdnOf(date);
  const limit = type === "baptism" ? BAPTISM_UNTIL : BURIAL_UNTIL;
  if (seed.plain || !date || jdn === null || !church) {
    return null;
  }
  const delay = type === "baptism" ? BAPTISM_DELAY_DAYS : BURIAL_DELAY_DAYS;
  const riteDate = shifted(date, delay);
  if (yearOfJdn(jdn) >= limit || !riteDate) {
    return null;
  }
  const id = state.builder.addEvent({
    date: riteDate,
    placeId: placeIdOf(state.places, church),
    principalId: built.id,
    type,
  });
  state.events.set(`${type}:${seed.key}`, id);
  return id;
};

const addVitals = (state: BuildState, built: Built, home: string): void => {
  const { builder, catalog, places } = state;
  const { seed } = built;
  const birthPlace = seed.at ?? home;
  if (built.birth) {
    const id = builder.addEvent({
      date: built.birth,
      isPrimary: true,
      placeId: birthPlace ? placeIdOf(places, birthPlace) : null,
      principalId: built.id,
      type: "birth",
    });
    state.events.set(`birth:${seed.key}`, id);
    built.birthEvents.push(id);
    const baptism = addRite(state, built, "baptism", built.birth, birthPlace);
    if (baptism) {
      built.birthEvents.push(baptism);
    }
  }
  if (built.death) {
    const deathPlace = seed.diedAt ?? birthPlace;
    const id = builder.addEvent({
      cause: seed.cause,
      date: built.death,
      isPrimary: true,
      placeId: deathPlace ? placeIdOf(places, deathPlace) : null,
      principalId: built.id,
      type: "death",
    });
    state.events.set(`death:${seed.key}`, id);
    const burial = addRite(state, built, "burial", built.death, deathPlace);
    catalog.deathEvents.set(built.id, burial ? [id, burial] : [id]);
    const jdn = exactJdnOf(built.death);
    if (jdn !== null && seed.given && !seed.offRecord) {
      catalog.records.push({
        culture: cultureAt(deathPlace, seed.culture),
        eventIds: burial ? [id, burial] : [id],
        home: settlementOf(deathPlace),
        jdn,
        kind: "death",
        personIds: [built.id],
      });
    }
  }
};

const addFacts = (state: BuildState, built: Built): void => {
  const { builder, places } = state;
  const { seed } = built;
  if (seed.occ) {
    builder.addEvent({
      principalId: built.id,
      type: "occupation",
      value: seed.occ,
    });
  }
  for (const fact of seed.facts ?? []) {
    builder.addEvent({
      cause: fact.cause,
      customLabel: fact.label,
      date: fact.date ? parseDate(fact.date) : null,
      description: fact.description,
      isNegated: fact.negated ?? false,
      placeId: fact.place ? placeIdOf(places, fact.place) : null,
      principalId: built.id,
      type: fact.type,
      value: fact.value,
    });
  }
};

const addPerson = (state: BuildState, seed: PersonSeed, home: string): void => {
  const { builder, catalog } = state;
  const id = builder.addPerson({
    isLiving: seed.living === undefined ? false : seed.living,
    isPrivate: seed.priv ?? false,
    sex: seed.sex,
  });
  const built: Built = {
    birth: seed.born ? parseDate(seed.born) : null,
    birthEvents: [],
    death: seed.died ? parseDate(seed.died) : null,
    home: settlementOf(seed.at || home),
    id,
    seed,
  };
  if (state.built.has(seed.key)) {
    throw new Error(`Duplicate showcase person "${seed.key}"`);
  }
  state.built.set(seed.key, built);
  addNames(state, id, seed);
  addVitals(state, built, home);
  addFacts(state, built);
  catalog.persons.set(id, {
    birth: midJdnOf(built.birth),
    culture: seed.culture ?? "de",
    death: midJdnOf(built.death),
    given: seed.given ?? "",
    home: built.home,
    id,
    label: labelOf(seed),
    living: seed.living === true,
    occupation: seed.occ,
    sex: seed.sex,
    showcase: true,
    surname: seed.surname ?? "",
  });
};

const isBiological = (relation: ParentRelation | undefined): boolean =>
  relation === undefined || relation === "biological";

const linkChildren = (
  state: BuildState,
  seed: FamilySeed,
  familyId: string
): string[] => {
  const childIds: string[] = [];
  const father = seed.p1 ? need(state.built, seed.p1, "person") : undefined;
  const mother = seed.p2 ? need(state.built, seed.p2, "person") : undefined;
  for (const [index, child] of (seed.children ?? []).entries()) {
    const entry = typeof child === "string" ? { key: child } : child;
    const built = need(state.built, entry.key, "person");
    state.builder.addChild(familyId, built.id, {
      relationToPartner1: entry.r1 ?? (seed.p1 ? "biological" : "unknown"),
      relationToPartner2: entry.r2 ?? (seed.p2 ? "biological" : "unknown"),
      sortOrder: index,
    });
    childIds.push(built.id);
    if (father && isBiological(entry.r1)) {
      built.fatherId ??= father.id;
    }
    if (mother && isBiological(entry.r2)) {
      built.motherId ??= mother.id;
    }
  }
  return childIds;
};

const addFamily = (state: BuildState, seed: FamilySeed, home: string): void => {
  const { builder, catalog, places } = state;
  const partnerIds = [seed.p1, seed.p2]
    .filter((key) => key !== undefined)
    .map((key) => need(state.built, key, "person").id);
  const familyId = builder.addFamily({
    partner1Id: seed.p1 ? need(state.built, seed.p1, "person").id : null,
    partner2Id: seed.p2 ? need(state.built, seed.p2, "person").id : null,
    type: seed.type ?? (seed.married ? "marriage" : "unknown"),
  });
  if (state.families.has(seed.key)) {
    throw new Error(`Duplicate showcase family "${seed.key}"`);
  }
  state.families.set(seed.key, familyId);
  const place = seed.at ?? churchOf(home) ?? home;
  const date = seed.married ? parseDate(seed.married) : null;
  let marriageEventId: string | null = null;
  if (date) {
    marriageEventId = builder.addEvent({
      date,
      familyId,
      placeId: placeIdOf(places, place),
      type: "marriage",
    });
    state.events.set(`marriage:${seed.key}`, marriageEventId);
    const jdn = exactJdnOf(date);
    if (jdn !== null && partnerIds.length === 2 && !seed.offRecord) {
      catalog.records.push({
        culture: cultureAt(place, undefined),
        eventIds: [marriageEventId],
        home: settlementOf(place),
        jdn,
        kind: "marriage",
        personIds: partnerIds,
      });
    }
  }
  if (seed.divorced) {
    builder.addEvent({
      date: parseDate(seed.divorced),
      familyId,
      type: "divorce",
    });
  }
  catalog.families.push({
    childIds: linkChildren(state, seed, familyId),
    home: settlementOf(place),
    id: familyId,
    marriage: midJdnOf(date),
    marriageEventId,
    partnerIds,
  });
};

const addBirthRecords = (state: BuildState): void => {
  for (const built of state.built.values()) {
    const jdn = exactJdnOf(built.birth);
    const { given, offRecord } = built.seed;
    if (jdn !== null && built.birthEvents.length > 0 && given && !offRecord) {
      state.catalog.records.push({
        culture: cultureAt(built.home, built.seed.culture),
        eventIds: built.birthEvents,
        fatherId: built.fatherId,
        home: built.home,
        jdn,
        kind: "birth",
        motherId: built.motherId,
        personIds: [built.id],
      });
    }
  }
};

const ASSUMED_LIFE_YEARS = 60;

const seedOf = (state: BuildState, built: Built): SimPerson | null => {
  const { seed } = built;
  const birth = midJdnOf(built.birth);
  if (
    !seed.continues ||
    birth === null ||
    seed.sex === "X" ||
    seed.sex === "U"
  ) {
    return null;
  }
  const father = [...state.built.values()].find(
    (other) => other.id === built.fatherId
  );
  const mother = [...state.built.values()].find(
    (other) => other.id === built.motherId
  );
  const assumed = birth + yearsToDays(ASSUMED_LIFE_YEARS);
  return {
    birth,
    birthPlace: built.home,
    death: seed.living ? null : (midJdnOf(built.death) ?? assumed),
    fatherId: built.fatherId,
    given: seed.given ?? "",
    id: built.id,
    kin: [
      built.fatherId,
      built.motherId,
      father?.fatherId,
      father?.motherId,
      mother?.fatherId,
      mother?.motherId,
    ].filter((id) => id !== undefined),
    married: false,
    motherId: built.motherId,
    residence: built.home,
    rootless: false,
    sex: seed.sex,
    showcase: true,
    surname: seed.surname ?? "",
    village: villageOf(seed.continues),
  };
};

const hookOf = (built: Built): ParentHook | null => {
  const { seed } = built;
  const birth = midJdnOf(built.birth);
  return seed.parents && birth !== null
    ? {
        birth,
        personId: built.id,
        surname: seed.surname ?? "",
        village: seed.parents,
      }
    : null;
};

/** Builds all showcase modules; returns the key→id index and the hooks. */
export const buildShowcase = (
  builder: DemoBuilder,
  places: PlaceIds,
  catalog: DemoCatalog,
  modules: readonly ShowcaseModule[]
): ShowcaseIndex => {
  const state: BuildState = {
    builder,
    built: new Map(),
    catalog,
    events: new Map(),
    families: new Map(),
    places,
  };
  for (const module of modules) {
    for (const seed of module.persons) {
      addPerson(state, seed, module.home);
    }
  }
  for (const module of modules) {
    for (const seed of module.families) {
      addFamily(state, seed, module.home);
    }
  }
  addBirthRecords(state);
  const context: ShowcaseContext = {
    baptism: (key) => need(state.events, `baptism:${key}`, "baptism"),
    birth: (key) => need(state.events, `birth:${key}`, "birth"),
    builder,
    death: (key) => need(state.events, `death:${key}`, "death"),
    family: (key) => need(state.families, key, "family"),
    marriage: (key) => need(state.events, `marriage:${key}`, "marriage"),
    person: (key) => need(state.built, key, "person").id,
    place: (key) => placeIdOf(places, key),
  };
  for (const module of modules) {
    module.extras?.(context);
  }
  const all = [...state.built.values()];
  return {
    families: state.families,
    hooks: all.map(hookOf).filter((hook) => hook !== null),
    persons: new Map(all.map((built) => [built.seed.key, built.id])),
    seeds: all
      .map((built) => seedOf(state, built))
      .filter((seed) => seed !== null),
  };
};
