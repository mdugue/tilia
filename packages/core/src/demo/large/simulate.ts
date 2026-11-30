import { jdnOf, yearOfJdn, yearsToDays } from "../kit/dates";
import type { Rng } from "../kit/prng";
import { anglicise, pickGiven } from "./names";
import type { BinarySex } from "./names";
import { VILLAGES, villageOf } from "./villages";
import type { Village } from "./villages";

/*
 * The procedural mass: a forward simulation of village clans from founder
 * couples in the 1650s to today. It only decides WHO exists and WHEN
 * (births, deaths, marriages, emigration); `emit.ts` turns the result into
 * rows. All plausibility rules of the sanity checker hold by construction:
 * mothers are 19..43, fathers alive (almost) until the birth, siblings at
 * least 14 months apart, nobody older than 100.
 */

/** "Today" of the demo world: later planned deaths mean "still living". */
export const DEMO_TODAY = jdnOf(2026, 1, 1);

export interface SimPerson {
  id: string;
  sex: BinarySex;
  given: string;
  callName?: string;
  surname: string;
  birth: number;
  /** `null`: alive at `DEMO_TODAY`. */
  death: number | null;
  /** Marriage market and register district. */
  village: Village;
  /** Settlement place key. */
  birthPlace: string;
  /** Settlement where the adult life (and the death) took place. */
  residence: string;
  fatherId?: string;
  motherId?: string;
  origin?: SimFamily;
  /** Parents and grandparents, to keep close relatives from marrying. */
  kin: string[];
  married: boolean;
  /** Hand-authored person: only the union and children are simulated. */
  showcase: boolean;
  /** Founder or spouse from elsewhere: no parents, vague birth. */
  rootless: boolean;
  fallen?: "ww1" | "ww2";
  /** Day this person left Europe as an adult or child. */
  emigrated?: number;
}

export interface SimFamily {
  id: string;
  husband: SimPerson;
  wife: SimPerson;
  marriage: number;
  /** Settlement place key the family lives in (after any emigration). */
  home: string;
  /** Settlement before the emigration. */
  firstHome: string;
  village: Village;
  children: SimPerson[];
  emigration?: { jdn: number; from: Village; to: Village };
  /** Hand-authored children born into this family (see `weave.ts`). */
  reserved: ParentHook[];
}

/** A showcase person who needs parents from the mass. */
export interface ParentHook {
  personId: string;
  birth: number;
  village: string;
  surname: string;
}

export interface SimInput {
  rng: Rng;
  newId: () => string;
  /** Persons the mass should have, not counting the showcase. */
  target: number;
  /** Showcase persons that marry into the mass. */
  seeds: SimPerson[];
  hooks: ParentHook[];
}

export interface SimResult {
  persons: SimPerson[];
  families: SimFamily[];
  /** Hooks no family could be found for. */
  unresolved: ParentHook[];
}

const FIRST_COHORT = 1620;
const LAST_COHORT = 2000;
const COHORT_YEARS = 10;
const FOUNDER_FROM = 1626;
const FOUNDER_TO = 1648;
/** Persons a founder line adds over the whole period, roughly. */
const PERSONS_PER_LINE = 100;
const MIN_LINES = 3;
const MAX_CENTURY_AGE = 100;

interface State {
  input: SimInput;
  rng: Rng;
  persons: SimPerson[];
  families: SimFamily[];
  /** Unmarried persons by decade of birth. */
  cohorts: Map<number, SimPerson[]>;
  hooks: ParentHook[];
  emigrantsWanted: Map<string, number>;
  /** Year a man of this village and surname last started a family. */
  lineYears: Map<string, number>;
}

const cohortOf = (jdn: number): number =>
  Math.floor(yearOfJdn(jdn) / COHORT_YEARS) * COHORT_YEARS;

const register = (state: State, person: SimPerson): void => {
  const key = cohortOf(person.birth);
  const cohort = state.cohorts.get(key);
  if (cohort) {
    cohort.push(person);
  } else {
    state.cohorts.set(key, [person]);
  }
};

const addPerson = (state: State, person: SimPerson): SimPerson => {
  state.persons.push(person);
  register(state, person);
  return person;
};

// --- Fates -----------------------------------------------------------------

const CHILD_MORTALITY: readonly (readonly [number, number])[] = [
  [1750, 0.34],
  [1800, 0.3],
  [1850, 0.26],
  [1880, 0.22],
  [1910, 0.14],
  [1930, 0.07],
  [1950, 0.035],
];
const MODERN_CHILD_MORTALITY = 0.006;
const INFANT_SHARE = 0.5;
const CHILDHOOD_YEARS = 12;
const DAYS_IN_YEAR = 365;

const childMortality = (year: number): number => {
  for (const [until, rate] of CHILD_MORTALITY) {
    if (year < until) {
      return rate;
    }
  }
  return MODERN_CHILD_MORTALITY;
};

const childDeath = (rng: Rng, birth: number): number => {
  if (rng.chance(INFANT_SHARE)) {
    return birth + Math.floor(rng.next() ** 2 * DAYS_IN_YEAR);
  }
  return (
    birth +
    DAYS_IN_YEAR +
    Math.floor(rng.next() ** 2 * yearsToDays(CHILDHOOD_YEARS))
  );
};

const ADULT_SPANS: readonly (readonly [number, number, number])[] = [
  [1850, 26, 60],
  [1900, 30, 62],
  [1940, 42, 56],
];
const MODERN_SPAN = [50, 49] as const;

const adultDeath = (rng: Rng, birth: number): number => {
  const year = yearOfJdn(birth);
  let [base, width]: readonly number[] = MODERN_SPAN;
  for (const [until, from, range] of ADULT_SPANS) {
    if (year < until) {
      base = from;
      width = range;
      break;
    }
  }
  const age = (base ?? 0) + ((rng.next() + rng.next()) / 2) * (width ?? 0);
  return birth + Math.floor(Math.min(age, MAX_CENTURY_AGE - 1) * DAYS_IN_YEAR);
};

interface War {
  name: "ww1" | "ww2";
  from: number;
  to: number;
  bornFrom: number;
  bornTo: number;
  risk: number;
}

const WARS: readonly War[] = [
  {
    bornFrom: 1876,
    bornTo: 1899,
    from: jdnOf(1914, 8, 20),
    name: "ww1",
    risk: 0.14,
    to: jdnOf(1918, 11, 5),
  },
  {
    bornFrom: 1905,
    bornTo: 1926,
    from: jdnOf(1939, 9, 5),
    name: "ww2",
    risk: 0.2,
    to: jdnOf(1945, 5, 5),
  },
];
const SOLDIER_AGE = 18;

/** Decides how long a newborn lives; mutates `death` and `fallen`. */
const planFate = (rng: Rng, person: SimPerson): void => {
  const year = yearOfJdn(person.birth);
  const death = rng.chance(childMortality(year))
    ? childDeath(rng, person.birth)
    : adultDeath(rng, person.birth);
  person.death = death;
  if (person.sex === "M" && person.village.culture === "de") {
    for (const war of WARS) {
      const isOfAge = year >= war.bornFrom && year <= war.bornTo;
      if (isOfAge && death > war.to && rng.chance(war.risk)) {
        const earliest = Math.max(
          war.from,
          person.birth + yearsToDays(SOLDIER_AGE)
        );
        person.death = rng.int(earliest, Math.max(earliest, war.to));
        person.fallen = war.name;
      }
    }
  }
  if (person.death >= DEMO_TODAY) {
    person.death = null;
  }
};

/** Like `planFate`, but the person certainly lives until `until`. */
const planFateBeyond = (rng: Rng, person: SimPerson, until: number): void => {
  const ATTEMPTS = 12;
  for (let attempt = 0; attempt < ATTEMPTS; attempt += 1) {
    person.death = adultDeath(rng, person.birth);
    if (person.death > until) {
      break;
    }
  }
  if (person.death !== null && person.death <= until) {
    const latest = person.birth + yearsToDays(MAX_CENTURY_AGE - 2);
    person.death = Math.min(until + rng.int(400, yearsToDays(25)), latest);
    person.death = Math.max(person.death, until + 1);
  }
  if (person.death !== null && person.death >= DEMO_TODAY) {
    person.death = null;
  }
};

const livesUntil = (person: SimPerson, day: number): boolean =>
  person.death === null || person.death > day;

// --- Creating people ---------------------------------------------------------

const URBAN_SHARES: readonly (readonly [number, number])[] = [
  [1860, 0],
  [1900, 0.15],
  [1950, 0.35],
  [1990, 0.6],
];
const MODERN_URBAN_SHARE = 0.75;

const urbanShare = (year: number): number => {
  for (const [until, share] of URBAN_SHARES) {
    if (year < until) {
      return share;
    }
  }
  return MODERN_URBAN_SHARE;
};

const newPerson = (
  state: State,
  village: Village,
  sex: BinarySex,
  birth: number,
  surname: string
): SimPerson => ({
  ...pickGiven(state.rng, {
    confession: village.confession,
    culture: village.culture,
    sex,
    year: yearOfJdn(birth),
  }),
  birth,
  birthPlace: village.key,
  death: null,
  id: state.input.newId(),
  kin: [],
  married: false,
  residence: village.key,
  rootless: false,
  sex,
  showcase: false,
  surname,
  village,
});

/** A spouse from elsewhere: no parents in the tree. */
const createSpouse = (
  state: State,
  village: Village,
  sex: BinarySex,
  birth: number,
  aliveUntil: number,
  surname?: string
): SimPerson => {
  const person = newPerson(
    state,
    village,
    sex,
    birth,
    surname ?? state.rng.pick(village.outside)
  );
  person.rootless = true;
  person.married = true;
  planFateBeyond(state.rng, person, aliveUntil);
  state.persons.push(person);
  return person;
};

// --- Unions --------------------------------------------------------------------

const MIN_AGE: Record<BinarySex, number> = { F: 19, M: 22 };
const MARRIAGE_AGE: Record<BinarySex, readonly [number, number]> = {
  F: [19, 27],
  M: [23, 31],
};
const MODERN_MARRIAGE_FROM = 1950;
const MODERN_DELAY_YEARS = 3;
const SPOUSE_MARGIN_DAYS = 500;

const marriageDay = (rng: Rng, person: SimPerson): number => {
  const [from, to] = MARRIAGE_AGE[person.sex];
  const delay =
    yearOfJdn(person.birth) + from >= MODERN_MARRIAGE_FROM
      ? MODERN_DELAY_YEARS
      : 0;
  return (
    person.birth +
    yearsToDays(rng.int(from, to) + delay) +
    rng.int(0, DAYS_IN_YEAR - 1)
  );
};

const sharesKin = (a: SimPerson, b: SimPerson): boolean => {
  const own = new Set([a.id, ...a.kin]);
  return b.id === a.id || own.has(b.id) || b.kin.some((id) => own.has(id));
};

const OLDER_YEARS = 8;
const YOUNGER_YEARS = 3;

/** Whether `other` could marry `person` on (or soon after) `day`. */
const suits = (person: SimPerson, other: SimPerson, day: number): boolean => {
  if (other.married || other.sex === person.sex || sharesKin(person, other)) {
    return false;
  }
  const [man, woman] = person.sex === "M" ? [person, other] : [other, person];
  const gap = woman.birth - man.birth;
  const inRange =
    gap > -yearsToDays(YOUNGER_YEARS) && gap < yearsToDays(OLDER_YEARS);
  const wedding = Math.max(day, other.birth + yearsToDays(MIN_AGE[other.sex]));
  return (
    inRange &&
    wedding < DEMO_TODAY - SPOUSE_MARGIN_DAYS &&
    livesUntil(other, wedding + SPOUSE_MARGIN_DAYS) &&
    livesUntil(person, wedding + SPOUSE_MARGIN_DAYS)
  );
};

const NEIGHBOUR_COHORTS = [0, -COHORT_YEARS, COHORT_YEARS] as const;

const findSpouse = (
  state: State,
  person: SimPerson,
  day: number,
  cohortEnd: number
): SimPerson | null => {
  const own = cohortOf(person.birth);
  for (const offset of NEIGHBOUR_COHORTS) {
    for (const other of state.cohorts.get(own + offset) ?? []) {
      const isKnown = yearOfJdn(other.birth) < cohortEnd + YOUNGER_YEARS;
      const isNear = other.village.key === person.village.key;
      if (isKnown && isNear && !other.showcase && suits(person, other, day)) {
        return other;
      }
    }
  }
  return null;
};

const CHILDREN_BY_ERA: readonly (readonly [number, number, number])[] = [
  [1800, 4, 11],
  [1880, 4, 10],
  [1915, 2, 7],
  [1945, 1, 4],
  [1975, 1, 3],
];
const MODERN_CHILDREN = [0, 3] as const;

const plannedChildren = (rng: Rng, marriage: number): number => {
  const year = yearOfJdn(marriage);
  for (const [until, from, to] of CHILDREN_BY_ERA) {
    if (year < until) {
      return rng.int(from, to);
    }
  }
  return rng.int(MODERN_CHILDREN[0], MODERN_CHILDREN[1]);
};

const MAX_MOTHER_AGE = 43;
const MAX_FATHER_AGE = 68;
const FATHER_GRACE_DAYS = 200;
const HOOK_GAP_DAYS = 340;
const TWIN_CHANCE = 0.012;
const SPACING_OLD = [430, 1150] as const;
const SPACING_MODERN = [520, 1900] as const;
const MODERN_SPACING_FROM = 1900;

/** Moves a planned birth out of the months around a reserved child. */
const avoidReserved = (family: SimFamily, rng: Rng, day: number): number => {
  let result = day;
  for (const hook of family.reserved) {
    if (Math.abs(result - hook.birth) < HOOK_GAP_DAYS) {
      result = hook.birth + rng.int(HOOK_GAP_DAYS, HOOK_GAP_DAYS * 2);
    }
  }
  return result;
};

const canHaveChild = (family: SimFamily, day: number): boolean => {
  const { husband, wife } = family;
  return (
    day < DEMO_TODAY &&
    day - wife.birth < yearsToDays(MAX_MOTHER_AGE) &&
    day - husband.birth < yearsToDays(MAX_FATHER_AGE) &&
    livesUntil(wife, day + 1) &&
    livesUntil(husband, day - FATHER_GRACE_DAYS)
  );
};

const kinOf = (father: SimPerson, mother: SimPerson): string[] =>
  [
    father.id,
    mother.id,
    father.fatherId,
    father.motherId,
    mother.fatherId,
    mother.motherId,
  ].filter((id) => id !== undefined);

const childSurname = (family: SimFamily, day: number): string => {
  const { emigration, husband } = family;
  const isAmerican =
    emigration !== undefined &&
    emigration.to.culture === "us" &&
    day > emigration.jdn;
  return isAmerican || husband.village.culture === "us"
    ? anglicise(husband.surname)
    : husband.surname;
};

const NAME_ATTEMPTS = 6;

const createChild = (
  state: State,
  family: SimFamily,
  day: number
): SimPerson => {
  const { emigration, husband, wife } = family;
  const isOverseas = emigration !== undefined && day > emigration.jdn;
  const village = isOverseas ? emigration.to : family.village;
  const sex: BinarySex = state.rng.chance(0.51) ? "M" : "F";
  const child = newPerson(state, village, sex, day, childSurname(family, day));
  const taken = new Set(family.children.map((sibling) => sibling.given));
  for (
    let attempt = 0;
    taken.has(child.given) && attempt < NAME_ATTEMPTS;
    attempt += 1
  ) {
    const name = pickGiven(state.rng, {
      confession: village.confession,
      culture: village.culture,
      sex,
      year: yearOfJdn(day),
    });
    child.given = name.given;
    child.callName = name.callName;
  }
  child.birthPlace = isOverseas ? family.home : family.firstHome;
  child.residence = child.birthPlace;
  child.fatherId = husband.id;
  child.motherId = wife.id;
  child.origin = family;
  child.kin = kinOf(husband, wife);
  planFate(state.rng, child);
  if (emigration && !isOverseas && livesUntil(child, emigration.jdn)) {
    child.emigrated = emigration.jdn;
    child.village = emigration.to;
    child.residence = family.home;
  }
  family.children.push(child);
  return addPerson(state, child);
};

const hasBudget = (state: State): boolean =>
  state.persons.length < state.input.target;

const addChildren = (state: State, family: SimFamily, count: number): void => {
  const { rng } = state;
  let day = avoidReserved(family, rng, family.marriage + rng.int(290, 700));
  for (let born = 0; born < count && hasBudget(state); born += 1) {
    if (!canHaveChild(family, day)) {
      return;
    }
    createChild(state, family, day);
    if (rng.chance(TWIN_CHANCE) && hasBudget(state)) {
      createChild(state, family, day + rng.int(0, 1));
    }
    const [from, to] =
      yearOfJdn(day) < MODERN_SPACING_FROM ? SPACING_OLD : SPACING_MODERN;
    day = avoidReserved(family, rng, day + rng.int(from, to));
  }
};

const EMIGRATION_WINDOWS: Record<string, readonly [number, number]> = {
  newLinden: [1846, 1888],
  picada: [1830, 1872],
};
const EMIGRATION_CHANCE = 0.05;
const SETTLE_MARGIN_DAYS = 700;

const planEmigration = (state: State, family: SimFamily): void => {
  const { rng } = state;
  const { destination } = family.village;
  const window = destination ? EMIGRATION_WINDOWS[destination] : undefined;
  const year = yearOfJdn(family.marriage);
  if (!destination || !window || year < window[0] || year > window[1]) {
    return;
  }
  const wanted = state.emigrantsWanted.get(family.village.key) ?? 0;
  if (wanted <= 0 && !rng.chance(EMIGRATION_CHANCE)) {
    return;
  }
  const jdn = family.marriage + rng.int(200, 2400);
  const { husband, wife } = family;
  const survive =
    livesUntil(husband, jdn + SETTLE_MARGIN_DAYS) &&
    livesUntil(wife, jdn + SETTLE_MARGIN_DAYS);
  if (!survive || family.reserved.length > 0) {
    return;
  }
  state.emigrantsWanted.set(family.village.key, wanted - 1);
  family.emigration = {
    from: family.village,
    jdn,
    to: villageOf(destination),
  };
  family.home = destination;
  for (const partner of [husband, wife]) {
    partner.emigrated = jdn;
    partner.residence = destination;
  }
};

const settle = (state: State, family: SimFamily): void => {
  const { rng } = state;
  const { village } = family;
  const share = urbanShare(yearOfJdn(family.marriage));
  const factor = village.culture === "de" ? 1 : 0.5;
  if (family.reserved.length === 0 && rng.chance(share * factor)) {
    family.home = village.city;
    family.firstHome = village.city;
  }
  for (const partner of [family.husband, family.wife]) {
    if (!partner.showcase) {
      partner.residence = family.home;
    }
  }
};

const startFamily = (
  state: State,
  husband: SimPerson,
  wife: SimPerson,
  marriage: number,
  reserved: ParentHook[] = []
): SimFamily => {
  const village = husband.rootless ? wife.village : husband.village;
  const family: SimFamily = {
    children: [],
    firstHome: village.key,
    home: village.key,
    husband,
    id: state.input.newId(),
    marriage,
    reserved,
    village,
    wife,
  };
  husband.married = true;
  wife.married = true;
  settle(state, family);
  planEmigration(state, family);
  state.families.push(family);
  state.lineYears.set(`${village.key}:${husband.surname}`, yearOfJdn(marriage));
  return family;
};

const REMARRIAGE_CHANCE = 0.45;
const REMARRIAGE_UNTIL = jdnOf(1930);
const WIDOWER_MAX_AGE = 50;
const MIN_WIDOWED_YEARS = 3;

const maybeRemarry = (state: State, family: SimFamily): void => {
  const { rng } = state;
  const { husband, wife } = family;
  const widowed = wife.death;
  if (
    widowed === null ||
    widowed > REMARRIAGE_UNTIL ||
    husband.showcase ||
    family.emigration ||
    !livesUntil(husband, widowed + yearsToDays(MIN_WIDOWED_YEARS)) ||
    widowed - husband.birth > yearsToDays(WIDOWER_MAX_AGE) ||
    !rng.chance(REMARRIAGE_CHANCE) ||
    !hasBudget(state)
  ) {
    return;
  }
  const marriage = widowed + rng.int(300, 1000);
  const bride = createSpouse(
    state,
    family.village,
    "F",
    marriage - yearsToDays(rng.int(20, 33)) - rng.int(0, 300),
    marriage + SPOUSE_MARGIN_DAYS
  );
  const second = startFamily(state, husband, bride, marriage);
  second.home = family.home;
  second.firstHome = family.home;
  bride.residence = family.home;
  addChildren(state, second, rng.int(0, 5));
};

/** Marries one person (to someone from the pool or from elsewhere). */
const marry = (state: State, person: SimPerson, cohortEnd: number): void => {
  const { rng } = state;
  const planned = marriageDay(rng, person);
  const isFuture = planned > DEMO_TODAY - SPOUSE_MARGIN_DAYS;
  if (
    person.married ||
    isFuture ||
    !livesUntil(person, planned + SPOUSE_MARGIN_DAYS)
  ) {
    return;
  }
  const POOL_CHANCE = 0.65;
  const match = rng.chance(POOL_CHANCE)
    ? findSpouse(state, person, planned, cohortEnd)
    : null;
  const other: BinarySex = person.sex === "M" ? "F" : "M";
  const day = match
    ? Math.max(planned, match.birth + yearsToDays(MIN_AGE[match.sex]))
    : planned;
  const [from, to] = MARRIAGE_AGE[other];
  const spouse =
    match ??
    createSpouse(
      state,
      person.village,
      other,
      day - yearsToDays(rng.int(from, to)) - rng.int(0, 300),
      day + SPOUSE_MARGIN_DAYS
    );
  const [husband, wife] =
    person.sex === "M" ? [person, spouse] : [spouse, person];
  const family = startFamily(state, husband, wife, day);
  addChildren(state, family, plannedChildren(rng, day));
  maybeRemarry(state, family);
};

// --- Hooks: showcase children born into mass families ---------------------------

const FATHER_WINDOW = [24, 44] as const;
const MOTHER_WINDOW = [21, 36] as const;
const HOOK_SURVIVAL_DAYS = 700;

const ageAtHook = (person: SimPerson, hook: ParentHook): number =>
  (hook.birth - person.birth) / DAYS_IN_YEAR;

/**
 * Fathers must carry the surname; any woman of the village may be mother.
 * Siblings of a showcase person are left out, so that two showcase spouses
 * do not turn out to be first cousins by accident.
 */
const isHookParent = (person: SimPerson, hook: ParentHook): boolean => {
  if (
    (person.origin?.reserved.length ?? 0) > 0 ||
    person.married ||
    person.showcase ||
    person.village.key !== hook.village ||
    !livesUntil(person, hook.birth + HOOK_SURVIVAL_DAYS)
  ) {
    return false;
  }
  const age = ageAtHook(person, hook);
  if (person.sex === "M") {
    return (
      person.surname === hook.surname &&
      age >= FATHER_WINDOW[0] &&
      age <= FATHER_WINDOW[1]
    );
  }
  return age >= MOTHER_WINDOW[0] && age <= MOTHER_WINDOW[1];
};

const HOOK_LEAD = [500, 2000] as const;

const resolveHook = (
  state: State,
  hook: ParentHook,
  parent: SimPerson
): void => {
  const { rng } = state;
  const earliest = parent.birth + yearsToDays(MIN_AGE[parent.sex]);
  const marriage = Math.max(
    earliest,
    hook.birth - rng.int(HOOK_LEAD[0], HOOK_LEAD[1])
  );
  const isFather = parent.sex === "M";
  const spouse = createSpouse(
    state,
    parent.village,
    isFather ? "F" : "M",
    marriage - yearsToDays(rng.int(20, isFather ? 24 : 28)) - rng.int(0, 300),
    hook.birth + HOOK_SURVIVAL_DAYS,
    isFather ? undefined : hook.surname
  );
  const [husband, wife] = isFather ? [parent, spouse] : [spouse, parent];
  const family = startFamily(state, husband, wife, marriage, [hook]);
  addChildren(state, family, plannedChildren(rng, marriage));
};

const resolveHooks = (state: State, cohort: number): void => {
  const candidates = state.cohorts.get(cohort) ?? [];
  const open: ParentHook[] = [];
  for (const hook of state.hooks) {
    const father = candidates.find(
      (person) => person.sex === "M" && isHookParent(person, hook)
    );
    const parent =
      father ?? candidates.find((person) => isHookParent(person, hook));
    if (parent) {
      resolveHook(state, hook, parent);
    } else {
      open.push(hook);
    }
  }
  state.hooks = open;
};

// --- Cohorts -------------------------------------------------------------------

/** Weight of a cohort in the size budget: later decades get more families. */
const cohortWeight = (cohort: number): number => {
  const span = LAST_COHORT - FIRST_COHORT;
  return 1 + (2.2 * (cohort - FIRST_COHORT)) / span;
};

const PERSONS_PER_COUPLE: readonly (readonly [number, number])[] = [
  [1775, 8.2],
  [1855, 7.6],
  [1890, 5],
  [1920, 3.2],
  [1950, 2.7],
];
const MODERN_PERSONS_PER_COUPLE = 2.2;

const personsPerCouple = (cohort: number): number => {
  for (const [until, persons] of PERSONS_PER_COUPLE) {
    if (cohort < until) {
      return persons;
    }
  }
  return MODERN_PERSONS_PER_COUPLE;
};

/** Couples this cohort may found so that the total lands near the target. */
const coupleBudget = (state: State, cohort: number): number => {
  let weight = 0;
  for (let later = cohort; later < LAST_COHORT; later += COHORT_YEARS) {
    weight += cohortWeight(later) * personsPerCouple(later);
  }
  const remaining = state.input.target - state.persons.length;
  return Math.max(0, Math.round((remaining * cohortWeight(cohort)) / weight));
};

const LINE_INTERVAL_YEARS = 27;

/** A man whose village line has not founded a family for a generation. */
const keepsLine = (state: State, person: SimPerson): boolean => {
  const { village } = person;
  if (person.sex !== "M" || !village.surnames.includes(person.surname)) {
    return false;
  }
  const last = state.lineYears.get(`${village.key}:${person.surname}`);
  const due = yearOfJdn(person.birth) + MARRIAGE_AGE.M[0];
  return last === undefined || due - last >= LINE_INTERVAL_YEARS;
};

const isAdult = (person: SimPerson): boolean =>
  livesUntil(person, person.birth + yearsToDays(MARRIAGE_AGE[person.sex][1]));

const shuffled = <T>(rng: Rng, items: readonly T[]): T[] => {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const other = rng.int(0, index);
    const held = result[index];
    const swapped = result[other];
    if (held !== undefined && swapped !== undefined) {
      result[index] = swapped;
      result[other] = held;
    }
  }
  return result;
};

const runCohort = (state: State, cohort: number): void => {
  resolveHooks(state, cohort);
  const cohortEnd = cohort + COHORT_YEARS;
  const adults = shuffled(
    state.rng,
    (state.cohorts.get(cohort) ?? []).filter(isAdult)
  );
  let budget = coupleBudget(state, cohort);
  for (const person of adults) {
    if (!person.married && (person.showcase || keepsLine(state, person))) {
      marry(state, person, cohortEnd);
      budget -= 1;
    }
  }
  for (const person of adults) {
    if (budget <= 0) {
      break;
    }
    if (!person.married) {
      marry(state, person, cohortEnd);
      budget -= person.married ? 1 : 0;
    }
  }
};

// --- Founders ------------------------------------------------------------------

const foundersPerVillage = (target: number): number => {
  const german = VILLAGES.filter((village) => village.surnames.length > 0);
  const lines = Math.max(MIN_LINES, Math.round(target / PERSONS_PER_LINE));
  return Math.max(1, Math.ceil(lines / german.length));
};

const createFounders = (state: State): void => {
  const perVillage = foundersPerVillage(state.input.target);
  for (const village of VILLAGES) {
    for (const surname of village.surnames.slice(0, perVillage)) {
      const birth = jdnOf(state.rng.int(FOUNDER_FROM, FOUNDER_TO), 1, 1);
      const founder = newPerson(
        state,
        village,
        "M",
        birth + state.rng.int(0, DAYS_IN_YEAR - 1),
        surname
      );
      founder.rootless = true;
      planFateBeyond(state.rng, founder, founder.birth + yearsToDays(45));
      addPerson(state, founder);
    }
  }
};

const EMIGRANT_FAMILIES_PER_VILLAGE = 2;

/** Runs the whole simulation. */
export const simulate = (input: SimInput): SimResult => {
  const state: State = {
    cohorts: new Map(),
    emigrantsWanted: new Map(
      VILLAGES.map((village) => [village.key, EMIGRANT_FAMILIES_PER_VILLAGE])
    ),
    families: [],
    hooks: [...input.hooks],
    input,
    lineYears: new Map(),
    persons: [],
    rng: input.rng,
  };
  for (const seed of input.seeds) {
    register(state, seed);
  }
  createFounders(state);
  for (
    let cohort = FIRST_COHORT;
    cohort < LAST_COHORT;
    cohort += COHORT_YEARS
  ) {
    runCohort(state, cohort);
  }
  return {
    families: state.families,
    persons: state.persons,
    unresolved: state.hooks,
  };
};
