import type {
  Calendar,
  DatePoint,
  DateQualifier,
  HistoricalDate,
} from "../types";

const MODULUS = 2_147_483_647;
const MULTIPLIER = 48_271;

/** Deterministic PRNG (Park-Miller) so failures are reproducible. */
export const createRandom = (seed: number): (() => number) => {
  let state = (seed % (MODULUS - 1)) + 1;
  return () => {
    state = (state * MULTIPLIER) % MODULUS;
    return (state - 1) / (MODULUS - 1);
  };
};

export const CALENDARS: readonly Calendar[] = [
  "GREGORIAN",
  "JULIAN",
  "FRENCH_REPUBLICAN",
  "HEBREW",
];

const QUALIFIERS: readonly DateQualifier[] = [
  "EXACT",
  "ABOUT",
  "CALCULATED",
  "ESTIMATED",
];

const PHRASES: readonly (string | null)[] = [
  null,
  null,
  "laut Kirchenbuch",
  "according to the gravestone (north side)",
  "",
];

const MONTH_COUNTS: Record<Calendar, number> = {
  FRENCH_REPUBLICAN: 13,
  GREGORIAN: 12,
  HEBREW: 13,
  JULIAN: 12,
};

export interface Generator {
  integer: (min: number, max: number) => number;
  chance: (probability: number) => boolean;
  pick: <T extends object | string | null>(items: readonly T[]) => T;
}

export const createGenerator = (seed: number): Generator => {
  const random = createRandom(seed);
  const integer = (min: number, max: number): number =>
    min + Math.floor(random() * (max - min + 1));
  return {
    chance: (probability) => random() < probability,
    integer,
    pick: (items) => {
      const item = items[integer(0, items.length - 1)];
      if (item === undefined) {
        throw new Error("cannot pick from an empty list");
      }
      return item;
    },
  };
};

/** A point every syntax can express: valid month, day 1..28, dual = year+1. */
export const randomPoint = (generator: Generator): DatePoint => {
  const calendar = generator.pick(CALENDARS);
  const point: DatePoint = { calendar, year: generator.integer(1, 9998) };
  if (generator.chance(0.7)) {
    point.month = generator.integer(1, MONTH_COUNTS[calendar]);
    if (generator.chance(0.7)) {
      point.day = generator.integer(1, 28);
    }
  }
  if (generator.chance(0.15)) {
    point.bce = true;
  }
  const isCivil = calendar === "GREGORIAN" || calendar === "JULIAN";
  if (isCivil && generator.chance(0.15)) {
    point.dualYear = point.year + 1;
  }
  return point;
};

const withPhrase = <T extends object>(generator: Generator, date: T): T => {
  const phrase = generator.pick(PHRASES);
  return phrase === null ? date : { ...date, phrase };
};

/** A date of any kind except text and the empty period. */
export const randomDate = (
  generator: Generator,
  point: (generator: Generator) => DatePoint = randomPoint
): HistoricalDate => {
  const first = point(generator);
  const second = point(generator);
  const dates: HistoricalDate[] = [
    { date: first, kind: "point", qualifier: generator.pick(QUALIFIERS) },
    { date: first, kind: "point", qualifier: generator.pick(QUALIFIERS) },
    { date: first, kind: "before" },
    { date: first, kind: "after" },
    { from: first, kind: "between", to: second },
    { from: first, kind: "period", to: second },
    generator.chance(0.5)
      ? { from: first, kind: "period" }
      : { kind: "period", to: first },
  ];
  return withPhrase(generator, generator.pick(dates));
};
