import { yearOfDay } from "../dates/sort";
import type { EventType } from "../schema";
import { parentsOf } from "../snapshot/selectors";
import type { LifeEvent } from "../snapshot/types";
import {
  DAYS_PER_YEAR,
  isBirthType,
  isDeathType,
  report,
  spanOfEvent,
  yearsBetween,
} from "./context";
import type { PersonFacts, SanityContext, Span } from "./context";

/** Events that legitimately happen after a death. */
const POSTHUMOUS_TYPES: ReadonlySet<EventType> = new Set(["probate", "custom"]);

const MAX_BIOLOGICAL_PARENTS = 2;

/**
 * Uncertain dates are closed ranges. A rule only fires when it is violated
 * for EVERY date inside both ranges, hence `max < min` comparisons.
 */
const isBefore = (earlier: Span, later: Span): boolean =>
  earlier.max < later.min;

/** Checks one event against the person's life span. */
export const checkEventInLife = (
  context: SanityContext,
  personId: string,
  event: LifeEvent,
  familyId?: string
): void => {
  const span = spanOfEvent(event);
  const { birth, death } = context.factsOf(personId);
  if (!span) {
    return;
  }
  const refs =
    familyId === undefined
      ? { eventId: event.id }
      : { eventId: event.id, familyId };
  if (birth && isBefore(span, birth)) {
    report(
      context,
      "event_before_birth",
      [personId],
      {
        birthYear: yearOfDay(birth.min),
        eventType: event.type,
        eventYear: yearOfDay(span.max),
      },
      refs
    );
    return;
  }
  if (death && isBefore(death, span) && !POSTHUMOUS_TYPES.has(event.type)) {
    report(
      context,
      "event_after_death",
      [personId],
      {
        deathYear: yearOfDay(death.max),
        eventType: event.type,
        eventYear: yearOfDay(span.min),
      },
      refs
    );
  }
};

/** Baptism before a recorded birth, burial before a recorded death. */
const checkVitalOrder = (
  context: SanityContext,
  personId: string,
  facts: PersonFacts,
  event: LifeEvent
): void => {
  const span = spanOfEvent(event);
  if (!span) {
    return;
  }
  const { birth, death } = facts;
  const refs = { eventId: event.id };
  if (event.type === "baptism" && birth && !birth.proxy) {
    if (isBefore(span, birth)) {
      const days = birth.min - span.max;
      report(context, "baptism_before_birth", [personId], { days }, refs);
    }
    return;
  }
  const isBurial = event.type === "burial" || event.type === "cremation";
  if (isBurial && death && !death.proxy && isBefore(span, death)) {
    const days = death.min - span.max;
    report(context, "burial_before_death", [personId], { days }, refs);
  }
};

const checkEvents = (
  context: SanityContext,
  personId: string,
  facts: PersonFacts
): void => {
  for (const event of facts.events) {
    if (isBirthType(event.type) || isDeathType(event.type)) {
      checkVitalOrder(context, personId, facts, event);
    } else {
      checkEventInLife(context, personId, event);
    }
  }
};

const checkLifespan = (
  context: SanityContext,
  personId: string,
  facts: PersonFacts
): void => {
  const { birth, death } = facts;
  if (!birth || !death) {
    return;
  }
  if (isBefore(death, birth)) {
    report(context, "birth_after_death", [personId], {
      birthYear: yearOfDay(birth.min),
      deathYear: yearOfDay(death.max),
    });
    return;
  }
  const limit = context.limits.maxAge;
  const minimumDays = death.min - birth.max;
  if (minimumDays > limit * DAYS_PER_YEAR) {
    report(context, "age_over_limit", [personId], {
      age: Math.max(limit, yearsBetween(birth.max, death.min)),
      limit,
    });
  }
};

/**
 * Born more than `maxAge` years ago without any death / burial on record.
 * Skipped when the person is explicitly marked as not living: then the
 * death is known, just undocumented.
 */
const checkProbablyDead = (
  context: SanityContext,
  personId: string,
  facts: PersonFacts
): void => {
  const { birth } = facts;
  const isMarkedDead =
    context.snapshot.persons.get(personId)?.isLiving === false;
  if (!birth || facts.hasDeathEvent || isMarkedDead) {
    return;
  }
  const limit = context.limits.maxAge;
  const minimumDays = context.limits.todayJdn - birth.max;
  if (minimumDays > limit * DAYS_PER_YEAR) {
    report(context, "probably_dead_no_death", [personId], {
      age: Math.max(limit, yearsBetween(birth.max, context.limits.todayJdn)),
      birthYear: yearOfDay(birth.max),
      limit,
    });
  }
};

const checkParentCount = (context: SanityContext, personId: string): void => {
  const biological = new Set<string>();
  for (const link of parentsOf(context.snapshot, personId)) {
    if (link.relation === "biological") {
      biological.add(link.parentId);
    }
  }
  if (biological.size > MAX_BIOLOGICAL_PARENTS) {
    report(context, "too_many_biological_parents", [personId], {
      count: biological.size,
    });
  }
};

/** All rules that only need the person's own records. */
export const checkPersonRecords = (
  context: SanityContext,
  personId: string
): void => {
  const facts = context.factsOf(personId);
  checkLifespan(context, personId, facts);
  checkProbablyDead(context, personId, facts);
  checkEvents(context, personId, facts);
  checkParentCount(context, personId);
};
