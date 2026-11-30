import {
  ageBetween,
  birthOf,
  deathOf,
  fromCanonical,
  primaryName,
} from "@tilia/core";
import type { LifeEvent, TreeSnapshot } from "@tilia/core";

import type { TimelineAge } from "./timeline";

export interface PersonSummary {
  birth: LifeEvent | undefined;
  death: LifeEvent | undefined;
  /** Age at death; `null` unless both dates are known. */
  ageAtDeath: TimelineAge | null;
  /** One or two letters for the avatar fallback. */
  initials: string;
}

const firstLetter = (value: string | null | undefined): string => {
  const point = value?.trim().codePointAt(0);
  return point === undefined ? "" : String.fromCodePoint(point).toUpperCase();
};

export const initialsOf = (
  snapshot: TreeSnapshot,
  personId: string
): string => {
  const name = primaryName(snapshot, personId);
  const given = firstLetter(name?.callName ?? name?.given ?? name?.nickname);
  return `${given}${firstLetter(name?.surname)}`;
};

export const summarize = (
  snapshot: TreeSnapshot,
  personId: string
): PersonSummary => {
  const birth = birthOf(snapshot, personId);
  const death = deathOf(snapshot, personId);
  const age =
    birth?.dateValue && death?.dateValue
      ? ageBetween(
          fromCanonical(birth.dateValue),
          fromCanonical(death.dateValue)
        )
      : null;
  return {
    ageAtDeath: age,
    birth,
    death,
    initials: initialsOf(snapshot, personId),
  };
};
