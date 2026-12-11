import { isTreatedAsLiving } from "./living";
import { hasGenderChange } from "./selectors";
import type { PersonName, TreeSnapshot } from "./types";

/**
 * Whether a name is left out of what is passed on: a GEDCOM file, a poster.
 * The primary name always goes, so nobody leaves without a name. For a
 * further name a choice made for it holds; without one, an earlier name of
 * a living person whose gender entry was changed is not passed on (in
 * Germany § 13 SBGG forbids disclosing it without consent). The name stays
 * in the project and is shown and found there.
 */
export const isNameWithheld = (
  snapshot: TreeSnapshot,
  name: PersonName,
  todayJdn?: number
): boolean => {
  if (name.isPrimary) {
    return false;
  }
  if (name.withhold !== null) {
    return name.withhold;
  }
  return isWithheldByDefault(snapshot, name, todayJdn);
};

/** The rule a name without a choice of its own follows. */
export const isWithheldByDefault = (
  snapshot: TreeSnapshot,
  name: Pick<PersonName, "isPrimary" | "personId" | "type">,
  todayJdn?: number
): boolean =>
  !name.isPrimary &&
  name.type !== "changed" &&
  hasGenderChange(snapshot, name.personId) &&
  isTreatedAsLiving(snapshot, name.personId, todayJdn);
