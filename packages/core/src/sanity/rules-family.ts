import { yearOfDay } from "../dates/sort";
import { childrenOf, relationIn } from "../snapshot/selectors";
import type { LifeEvent } from "../snapshot/types";
import { DAYS_PER_YEAR, report, spanOfEvent, yearsBetween } from "./context";
import type { SanityContext, Span } from "./context";
import { checkEventInLife } from "./rules-person";

/** A child may be born up to about ten months after the father's death. */
const POSTHUMOUS_BIRTH_DAYS = 306;
/** Births of one mother closer than nine months apart ... */
const MIN_BIRTH_SPACING_DAYS = 270;
/** ... unless they are (possibly) twins born within a few days. */
const TWIN_WINDOW_DAYS = 3;

interface EventRefs {
  eventId: string;
  familyId: string;
}

const checkMarriage = (
  context: SanityContext,
  personId: string,
  marriage: Span,
  refs: EventRefs
): void => {
  const { birth, death } = context.factsOf(personId);
  const limit = context.limits.minMarriageAge;
  if (birth && marriage.max < birth.min) {
    report(
      context,
      "marriage_before_birth",
      [personId],
      {
        birthYear: yearOfDay(birth.min),
        marriageYear: yearOfDay(marriage.max),
      },
      refs
    );
  } else if (birth && marriage.max - birth.min < limit * DAYS_PER_YEAR) {
    // Even the latest marriage date and the earliest birth are too close.
    const age = Math.min(limit - 1, yearsBetween(birth.min, marriage.max));
    report(context, "marriage_too_young", [personId], { age, limit }, refs);
  }
  if (death && marriage.min > death.max) {
    report(
      context,
      "marriage_after_death",
      [personId],
      {
        deathYear: yearOfDay(death.max),
        marriageYear: yearOfDay(marriage.min),
      },
      refs
    );
  }
};

const checkFamilyEvent = (
  context: SanityContext,
  event: LifeEvent,
  familyId: string,
  partnerIds: string[]
): void => {
  const span = spanOfEvent(event);
  if (!span) {
    return;
  }
  for (const personId of partnerIds) {
    if (event.type === "marriage") {
      checkMarriage(context, personId, span, { eventId: event.id, familyId });
    } else {
      checkEventInLife(context, personId, event, familyId);
    }
  }
};

const checkFamilyEvents = (
  context: SanityContext,
  familyId: string,
  partnerIds: string[]
): void => {
  for (const event of context.snapshot.eventsByFamily.get(familyId) ?? []) {
    checkFamilyEvent(context, event, familyId, partnerIds);
  }
};

const checkPartnerAgeGap = (
  context: SanityContext,
  familyId: string,
  partnerIds: string[]
): void => {
  const [firstId, secondId] = partnerIds;
  if (firstId === undefined || secondId === undefined) {
    return;
  }
  const first = context.factsOf(firstId).birth;
  const second = context.factsOf(secondId).birth;
  if (!first || !second) {
    return;
  }
  const limit = context.limits.maxPartnerAgeGap;
  const firstIsOlder = first.min <= second.min;
  const [older, younger] = firstIsOlder ? [first, second] : [second, first];
  if (younger.min - older.max > limit * DAYS_PER_YEAR) {
    const years = Math.max(limit, yearsBetween(older.max, younger.min));
    report(
      context,
      "partner_age_gap",
      firstIsOlder ? [firstId, secondId] : [secondId, firstId],
      { limit, years },
      { familyId }
    );
  }
};

interface ParentChild {
  parentId: string;
  childId: string;
  familyId: string;
}

const checkParentAge = (
  context: SanityContext,
  link: ParentChild,
  parentBirth: Span,
  childBirth: Span
): void => {
  const { limits, snapshot } = context;
  const refs = { familyId: link.familyId };
  if (childBirth.max < parentBirth.min) {
    report(
      context,
      "child_before_parent_birth",
      [link.childId, link.parentId],
      {
        childYear: yearOfDay(childBirth.max),
        parentYear: yearOfDay(parentBirth.min),
      },
      refs
    );
    return;
  }
  const people = [link.parentId, link.childId];
  const oldest = childBirth.max - parentBirth.min;
  if (oldest < limits.minParentAge * DAYS_PER_YEAR) {
    const limit = limits.minParentAge;
    const age = Math.min(
      limit - 1,
      yearsBetween(parentBirth.min, childBirth.max)
    );
    const params = { age, limit };
    report(context, "parent_too_young", people, params, refs);
  }
  const youngest = childBirth.min - parentBirth.max;
  const sex = snapshot.persons.get(link.parentId)?.sex;
  if (sex === "F" && youngest > limits.maxMotherAge * DAYS_PER_YEAR) {
    const limit = limits.maxMotherAge;
    const age = Math.max(limit, yearsBetween(parentBirth.max, childBirth.min));
    const params = { age, limit };
    report(context, "mother_too_old", people, params, refs);
  }
  if (sex === "M" && youngest > limits.maxFatherAge * DAYS_PER_YEAR) {
    const limit = limits.maxFatherAge;
    const age = Math.max(limit, yearsBetween(parentBirth.max, childBirth.min));
    const params = { age, limit };
    report(context, "father_too_old", people, params, refs);
  }
};

const checkBirthAfterParentDeath = (
  context: SanityContext,
  link: ParentChild,
  parentDeath: Span,
  childBirth: Span
): void => {
  const sex = context.snapshot.persons.get(link.parentId)?.sex;
  const params = {
    childYear: yearOfDay(childBirth.min),
    deathYear: yearOfDay(parentDeath.max),
  };
  const people = [link.childId, link.parentId];
  const refs = { familyId: link.familyId };
  if (sex === "F" && childBirth.min > parentDeath.max) {
    report(context, "child_after_mother_death", people, params, refs);
  }
  if (sex === "M" && childBirth.min > parentDeath.max + POSTHUMOUS_BIRTH_DAYS) {
    report(context, "child_after_father_death", people, params, refs);
  }
};

const checkParentChild = (context: SanityContext, link: ParentChild): void => {
  const childBirth = context.factsOf(link.childId).birth;
  if (!childBirth || link.childId === link.parentId) {
    return;
  }
  const parent = context.factsOf(link.parentId);
  if (parent.birth) {
    checkParentAge(context, link, parent.birth, childBirth);
  }
  if (parent.death) {
    checkBirthAfterParentDeath(context, link, parent.death, childBirth);
  }
};

/** Age rules apply to biological parent links only. */
const checkChildren = (context: SanityContext, familyId: string): void => {
  const { snapshot } = context;
  const partners = snapshot.partnersByFamily.get(familyId) ?? [];
  for (const child of snapshot.childrenByFamily.get(familyId) ?? []) {
    for (const partner of partners) {
      const relation = relationIn(child, partner.slot);
      if (relation === "biological") {
        checkParentChild(context, {
          childId: child.childId,
          familyId,
          parentId: partner.personId,
        });
      }
    }
  }
};

/** Marriage, partner and parent / child rules of one family. */
export const checkFamily = (context: SanityContext, familyId: string): void => {
  const partnerIds = (
    context.snapshot.partnersByFamily.get(familyId) ?? []
  ).map((partner) => partner.personId);
  checkFamilyEvents(context, familyId, partnerIds);
  checkPartnerAgeGap(context, familyId, partnerIds);
  checkChildren(context, familyId);
};

interface DatedChild {
  childId: string;
  birth: Span;
  familyId: string;
}

/** Biological children with a real (non-substituted) birth, oldest first. */
const datedChildren = (
  context: SanityContext,
  motherId: string
): DatedChild[] => {
  const result = new Map<string, DatedChild>();
  for (const link of childrenOf(context.snapshot, motherId)) {
    const { birth } = context.factsOf(link.childId);
    if (link.relation === "biological" && birth && !birth.proxy) {
      result.set(link.childId, {
        birth,
        childId: link.childId,
        familyId: link.familyId,
      });
    }
  }
  return [...result.values()].toSorted(
    (a, b) =>
      Number(a.birth.min > b.birth.min) - Number(a.birth.min < b.birth.min) ||
      a.childId.localeCompare(b.childId)
  );
};

/**
 * Consecutive births of one mother that are certainly more than a twin
 * window but certainly less than nine months apart.
 */
export const checkBirthSpacing = (
  context: SanityContext,
  motherId: string
): void => {
  if (context.snapshot.persons.get(motherId)?.sex !== "F") {
    return;
  }
  const children = datedChildren(context, motherId);
  for (const [index, later] of children.entries()) {
    const earlier = children[index - 1];
    if (!earlier) {
      continue;
    }
    const shortest = later.birth.min - earlier.birth.max;
    const longest = later.birth.max - earlier.birth.min;
    if (shortest > TWIN_WINDOW_DAYS && longest < MIN_BIRTH_SPACING_DAYS) {
      // Children of one union are seen together on its family page.
      const sameFamily = later.familyId === earlier.familyId;
      report(
        context,
        "sibling_too_close",
        [later.childId, earlier.childId, motherId],
        { days: longest },
        sameFamily ? { familyId: later.familyId } : {}
      );
    }
  }
};
