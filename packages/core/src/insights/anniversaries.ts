import { gregorianSystem } from "../dates/calendar-civil";
import { fromCanonical } from "../dates/canonical";
import { todayAsJdn } from "../sanity/context";
import { principalEvent } from "../snapshot/selectors";
import type { LifeEvent, TreeSnapshot } from "../snapshot/types";
import { isAlive } from "./life";

export type AnniversaryKind = "birth" | "death" | "marriage";

export interface Anniversary {
  eventId: string;
  kind: AnniversaryKind;
  /** The person, or for a marriage both partners. */
  personIds: string[];
  /** Month and day as the date was written down. */
  month: number;
  day: number;
  /** Days from today; 0 is today. */
  inDays: number;
  /** Years since the event on that day. */
  years: number;
  /** A birthday of someone alive: they turn `years`. */
  living: boolean;
}

const KINDS: ReadonlySet<string> = new Set(["birth", "death", "marriage"]);

const isKind = (type: string): type is AnniversaryKind => KINDS.has(type);

interface DayOfYear {
  year: number;
  month: number;
  day: number;
}

/** An exact day in the Gregorian or Julian calendar, as written. */
const dayOf = (event: LifeEvent): DayOfYear | null => {
  if (!event.dateValue || event.isNegated) {
    return null;
  }
  const date = fromCanonical(event.dateValue);
  if (date.kind !== "point" || date.qualifier !== "EXACT") {
    return null;
  }
  const { bce, calendar, day, dualYear, month, year } = date.date;
  const civil = calendar === "GREGORIAN" || calendar === "JULIAN";
  if (!(civil && month && day) || bce) {
    return null;
  }
  return { day, month, year: dualYear ?? year };
};

const peopleOf = (snapshot: TreeSnapshot, event: LifeEvent): string[] => {
  if (event.type === "marriage" && event.familyId) {
    return (snapshot.partnersByFamily.get(event.familyId) ?? []).map(
      (partner) => partner.personId
    );
  }
  return (snapshot.participantsByEvent.get(event.id) ?? [])
    .filter((participant) => participant.role === "principal")
    .map((participant) => participant.personId)
    .filter((personId) => personId !== null);
};

/**
 * Births, deaths and marriages whose day comes round within `withinDays`
 * of `today` (a Julian Day Number), soonest first. Only dates known to the
 * day count; an anniversary needs at least one full year.
 */
export const upcomingAnniversaries = (
  snapshot: TreeSnapshot,
  withinDays: number,
  today: number = todayAsJdn()
): Anniversary[] => {
  const now = gregorianSystem.fromJdn(today);
  const found: Anniversary[] = [];
  for (const event of snapshot.events.values()) {
    if (!isKind(event.type)) {
      continue;
    }
    const date = dayOf(event);
    if (!date) {
      continue;
    }
    let { year } = now;
    let inDays = gregorianSystem.toJdn(year, date.month, date.day) - today;
    if (inDays < 0) {
      year += 1;
      inDays = gregorianSystem.toJdn(year, date.month, date.day) - today;
    }
    const years = year - date.year;
    if (inDays > withinDays || years <= 0) {
      continue;
    }
    const personIds = peopleOf(snapshot, event);
    const [first] = personIds;
    // Nobody was born twice: of two dates that disagree the preferred counts.
    const preferred =
      first && event.type !== "marriage"
        ? principalEvent(snapshot, first, [event.type])
        : undefined;
    const isOvershadowed =
      preferred !== undefined && preferred !== event && !preferred.isNegated;
    if (!first || isOvershadowed) {
      continue;
    }
    found.push({
      day: date.day,
      eventId: event.id,
      inDays,
      kind: event.type,
      living: event.type === "birth" && isAlive(snapshot, first, today),
      month: date.month,
      personIds,
      years,
    });
  }
  return found.toSorted(
    (left, right) => left.inDays - right.inDays || right.years - left.years
  );
};

/** Every this many years an anniversary counts as round. */
const ROUND_YEARS = 25;

/** A jubilee worth drawing attention to: 25, 50, 75 … years. */
export const isRoundAnniversary = (entry: Anniversary): boolean =>
  entry.years % ROUND_YEARS === 0;

/**
 * What fits beside the overview's title when a large family has hundreds
 * of dates a month: birthdays of the living first, then round
 * anniversaries, then the soonest; shown in the order of their days.
 */
export const chooseUpcoming = (
  list: readonly Anniversary[],
  max: number
): { shown: Anniversary[]; more: number } => {
  const rank = (entry: Anniversary): number => {
    if (entry.living) {
      return 0;
    }
    return isRoundAnniversary(entry) ? 1 : 2;
  };
  const shown = list
    .toSorted(
      (left, right) => rank(left) - rank(right) || left.inDays - right.inDays
    )
    .slice(0, max)
    .toSorted((left, right) => left.inDays - right.inDays);
  return { more: list.length - shown.length, shown };
};
