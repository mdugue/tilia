import { fromCanonical } from "../dates";
import { gregorianSystem } from "../dates/calendar-civil";
import type { EventType } from "../schema";
import type { LifeEvent, TreeSnapshot } from "../snapshot";

/** Events worth remembering on their day; the rest is everyday detail. */
const REMEMBERED: ReadonlySet<EventType> = new Set([
  "birth",
  "baptism",
  "marriage",
  "death",
  "burial",
  "emigration",
  "immigration",
]);

export interface DayAnniversary {
  event: LifeEvent;
  /** The person, or the first partner of a family event. */
  personId: string;
  /** Years since the event, counted on the day itself. */
  years: number;
  /** Days from today to the day: 0 is today. */
  inDays: number;
  /** A round number of years: 50, 100, 150, … */
  round: boolean;
}

const ROUND_EVERY = 50;

const personOf = (snapshot: TreeSnapshot, event: LifeEvent): string | null => {
  if (event.familyId) {
    return snapshot.partnersByFamily.get(event.familyId)?.[0]?.personId ?? null;
  }
  const principal = (snapshot.participantsByEvent.get(event.id) ?? []).find(
    (participant) => participant.role === "principal" && participant.personId
  );
  return principal?.personId ?? null;
};

/**
 * Events whose day comes round within `days` days from `today` (a Gregorian
 * calendar day), nearest first and round years before others. Only exact
 * days count, read as they are written (a Julian date keeps its day); the
 * event must lie at least one year back.
 */
export const anniversaries = (
  snapshot: TreeSnapshot,
  today: { year: number; month: number; day: number },
  days = 0
): DayAnniversary[] => {
  const start = gregorianSystem.toJdn(today.year, today.month, today.day);
  const window = new Map<string, number>();
  for (let offset = 0; offset <= days; offset += 1) {
    const day = gregorianSystem.fromJdn(start + offset);
    window.set(`${day.month}-${day.day}`, offset);
  }
  const found: DayAnniversary[] = [];
  for (const event of snapshot.events.values()) {
    if (!REMEMBERED.has(event.type) || !event.dateValue) {
      continue;
    }
    const date = fromCanonical(event.dateValue);
    if (date.kind !== "point" || date.qualifier !== "EXACT" || date.date.bce) {
      continue;
    }
    const { calendar, day, month, year } = date.date;
    if ((calendar !== "GREGORIAN" && calendar !== "JULIAN") || !day || !month) {
      continue;
    }
    const inDays = window.get(`${month}-${day}`);
    if (inDays === undefined) {
      continue;
    }
    const thatYear = gregorianSystem.fromJdn(start + inDays).year;
    const years = thatYear - year;
    const personId = personOf(snapshot, event);
    if (years < 1 || !personId) {
      continue;
    }
    found.push({
      event,
      inDays,
      personId,
      round: years % ROUND_EVERY === 0,
      years,
    });
  }
  return found.toSorted(
    (a, b) =>
      a.inDays - b.inDays ||
      Number(b.round) - Number(a.round) ||
      b.years - a.years
  );
};
