import { fromCanonical, toJdn } from "../dates";
import { gregorianFromJdn } from "../dates/jdn";
import {
  completedYears,
  isOpenAfter,
  isOpenBefore,
  OPEN_BOUND_WINDOW_DAYS,
} from "../dates/sort";
import type { EventType } from "../schema";
import type { LifeEvent, TreeSnapshot } from "../snapshot/types";
import { SANITY_SEVERITIES } from "./types";
import type { SanityCode, SanityIssue, SanityOptions } from "./types";

export const DAYS_PER_YEAR = 365.2425;

const MS_PER_DAY = 86_400_000;
/** Julian Day Number of 1970-01-01. */
const UNIX_EPOCH_JDN = 2_440_588;

export const jdnOfDate = (date: Date): number =>
  Math.floor(date.getTime() / MS_PER_DAY) + UNIX_EPOCH_JDN;

/** Today as the user's calendar shows it, not the date in UTC. */
export const todayAsJdn = (): number => {
  const now = new Date();
  return jdnOfDate(
    new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()))
  );
};

/** Astronomical Gregorian year of a Julian Day Number (1 BCE = 0). */
export const yearOfJdn = (jdn: number): number => gregorianFromJdn(jdn).year;

/**
 * A day as a moment in years: 1848.5 is the middle of 1848. The whole part
 * is the calendar's year, so the first of January never falls into the
 * year before.
 */
export const momentOfJdn = (jdn: number): number => {
  const year = yearOfJdn(jdn);
  const { max, min } = toJdn(
    year > 0
      ? { calendar: "GREGORIAN", year }
      : { bce: true, calendar: "GREGORIAN", year: 1 - year }
  );
  return year + (jdn - min) / (max - min + 1);
};

/**
 * Completed calendar years between two Julian Day Numbers (an age). Used
 * for the numbers shown to the user; thresholds are compared in days.
 */
export const yearsBetween = (fromDay: number, toDay: number): number =>
  Math.max(0, completedYears(fromDay, toDay));

/**
 * A date as a range of Julian Day Numbers. An open side is infinite, unlike
 * in the stored days, which end it after a generation for sorting.
 */
export interface Span {
  min: number;
  max: number;
  eventId: string;
  /** Derived from a substitute event (baptism for birth, burial for death). */
  proxy: boolean;
}

/** What `spanOfEvent` reads of an event. */
export type DatedEvent = Pick<
  LifeEvent,
  "id" | "dateValue" | "dateSortMin" | "dateSortMax" | "isNegated"
>;

export const spanOfEvent = (event: DatedEvent): Span | null => {
  const min = event.dateSortMin ?? event.dateSortMax;
  const max = event.dateSortMax ?? event.dateSortMin;
  if (min === null || max === null || event.isNegated) {
    return null;
  }
  // Only a wide range can be one with an open side; the others need no look.
  const date =
    max - min >= OPEN_BOUND_WINDOW_DAYS - 1 && event.dateValue
      ? fromCanonical(event.dateValue)
      : null;
  return {
    eventId: event.id,
    max: date && isOpenAfter(date) ? Number.POSITIVE_INFINITY : max,
    min: date && isOpenBefore(date) ? Number.NEGATIVE_INFINITY : min,
    proxy: false,
  };
};

export interface PersonFacts {
  /** Birth, falling back to baptism (widened, see `BAPTISM_SLACK_DAYS`). */
  birth: Span | null;
  /** Death, falling back to burial / cremation. */
  death: Span | null;
  /** Any death / burial / cremation is recorded, dated or not. */
  hasDeathEvent: boolean;
  /** Non-negated events where the person is a principal. */
  events: LifeEvent[];
}

/** A baptism bounds the birth from above; allow a year below it. */
const BAPTISM_SLACK_DAYS = 366;
/** A burial bounds the death from above; allow some weeks below it. */
const BURIAL_SLACK_DAYS = 60;

const BIRTH_TYPES: readonly EventType[] = ["birth", "baptism"];
const DEATH_TYPES: readonly EventType[] = ["death", "burial", "cremation"];

export const isBirthType = (type: EventType): boolean =>
  BIRTH_TYPES.includes(type);
export const isDeathType = (type: EventType): boolean =>
  DEATH_TYPES.includes(type);

/**
 * The first dated event in type order; primary events win within a type.
 * All types but the first are substitutes, which bound the date from above:
 * theirs may be up to `slackDays` earlier.
 */
const datedEvent = (
  events: LifeEvent[],
  types: readonly EventType[],
  slackDays: number
): Span | null => {
  for (const type of types) {
    const candidates = events
      .filter((event) => event.type === type && spanOfEvent(event) !== null)
      .toSorted((a, b) => Number(b.isPrimary) - Number(a.isPrimary));
    const span = candidates[0] ? spanOfEvent(candidates[0]) : null;
    if (span) {
      return type === types[0]
        ? span
        : { ...span, min: span.min - slackDays, proxy: true };
    }
  }
  return null;
};

const principalEvents = (
  snapshot: TreeSnapshot,
  personId: string
): LifeEvent[] => {
  const events: LifeEvent[] = [];
  for (const participation of snapshot.participationsByPerson.get(personId) ??
    []) {
    const event = snapshot.events.get(participation.eventId);
    if (event && participation.role === "principal" && !event.isNegated) {
      events.push(event);
    }
  }
  return events;
};

/** What is dated about a person, from their recorded events alone. */
export const computeFacts = (
  snapshot: TreeSnapshot,
  personId: string
): PersonFacts => {
  const events = principalEvents(snapshot, personId);
  return {
    birth: datedEvent(events, BIRTH_TYPES, BAPTISM_SLACK_DAYS),
    death: datedEvent(events, DEATH_TYPES, BURIAL_SLACK_DAYS),
    events,
    hasDeathEvent: events.some((event) => isDeathType(event.type)),
  };
};

type SanityLimits = Required<SanityOptions>;

const DEFAULT_LIMITS = {
  includeDuplicates: true,
  includeMissingSources: true,
  maxAge: 110,
  maxFatherAge: 80,
  maxMotherAge: 55,
  maxPartnerAgeGap: 30,
  minMarriageAge: 14,
  minParentAge: 13,
} as const;

export interface SanityContext {
  snapshot: TreeSnapshot;
  limits: SanityLimits;
  /** Memoised per person. */
  factsOf: (personId: string) => PersonFacts;
  /** Collected issues by id (de-duplicated). */
  issues: Map<string, SanityIssue>;
}

export const createContext = (
  snapshot: TreeSnapshot,
  options: SanityOptions
): SanityContext => {
  const cache = new Map<string, PersonFacts>();
  return {
    factsOf: (personId) => {
      let facts = cache.get(personId);
      if (!facts) {
        facts = computeFacts(snapshot, personId);
        cache.set(personId, facts);
      }
      return facts;
    },
    issues: new Map(),
    limits: {
      ...DEFAULT_LIMITS,
      ...options,
      todayJdn: options.todayJdn ?? todayAsJdn(),
    },
    snapshot,
  };
};

export interface IssueRefs {
  familyId?: string;
  eventId?: string;
}

/** Registers an issue; its id is the code plus all involved ids. */
export const report = (
  context: SanityContext,
  code: SanityCode,
  personIds: string[],
  params: SanityIssue["params"] = {},
  refs: IssueRefs = {}
): void => {
  const parts = [code, ...personIds];
  if (refs.eventId !== undefined) {
    parts.push(refs.eventId);
  }
  const id = parts.join(":");
  if (!context.issues.has(id)) {
    context.issues.set(id, {
      code,
      id,
      params,
      personIds,
      severity: SANITY_SEVERITIES[code],
      ...refs,
    });
  }
};
