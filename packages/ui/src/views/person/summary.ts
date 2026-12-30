import { ageBetween, birthOf, deathOf, fromCanonical } from "@urahn/core";
import type { LifeEvent, TreeSnapshot } from "@urahn/core";

import type { TimelineAge } from "./timeline";

export interface PersonSummary {
  birth: LifeEvent | undefined;
  death: LifeEvent | undefined;
  /** Age at death; `null` unless both dates are known. */
  ageAtDeath: TimelineAge | null;
}

export const summarize = (
  snapshot: TreeSnapshot,
  personId: string
): PersonSummary => {
  const birth = birthOf(snapshot, personId);
  const death = deathOf(snapshot, personId);
  return {
    ageAtDeath:
      birth?.dateValue && death?.dateValue
        ? ageBetween(
            fromCanonical(birth.dateValue),
            fromCanonical(death.dateValue)
          )
        : null,
    birth,
    death,
  };
};
