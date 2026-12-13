import type { TreeSnapshot } from "../snapshot/types";
import { familiesOfCouple } from "../store/merge-families";
import { report } from "./context";
import type { SanityContext } from "./context";

/** Both partners of a family, in their places, or `null` for fewer. */
const coupleOf = (
  snapshot: TreeSnapshot,
  familyId: string
): [string, string] | null => {
  const [first, second] = snapshot.partnersByFamily.get(familyId) ?? [];
  return first && second ? [first.personId, second.personId] : null;
};

/**
 * One finding per couple with more than one family. A couple is one
 * family: a divorce and a second wedding are events of it. The finding
 * names the couple as the oldest family has them, and that family.
 */
const checkCouple = (
  context: SanityContext,
  firstId: string,
  secondId: string
): void => {
  const familyIds = familiesOfCouple(context.snapshot, firstId, secondId);
  const [familyId] = familyIds;
  if (!familyId || familyIds.length < 2) {
    return;
  }
  const couple = coupleOf(context.snapshot, familyId);
  if (couple) {
    report(
      context,
      "duplicate_family",
      couple,
      { count: familyIds.length },
      { familyId }
    );
  }
};

/** Every couple, once: the pass over all families stays linear. */
export const checkDuplicateFamily = (
  context: SanityContext,
  familyId: string
): void => {
  const couple = coupleOf(context.snapshot, familyId);
  if (couple) {
    checkCouple(context, ...couple);
  }
};
