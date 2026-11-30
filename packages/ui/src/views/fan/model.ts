import {
  birthOf,
  deathOf,
  displayName,
  fromCanonical,
  kinshipTerm,
  primaryName,
  yearOf,
} from "@tilia/core";
import type {
  KinLocale,
  Kinship,
  LifeEvent,
  Sex,
  TreeSnapshot,
} from "@tilia/core";

import { occurrencesOf, slotGeneration } from "./layout";
import type { AhnentafelSlots } from "./layout";
import type { ChartLabels, SlotLabel } from "./scene/types";

/** Direct ancestor `generation` steps up (0 = the person itself). */
export const ancestorKinship = (generation: number): Kinship => ({
  commonAncestorIds: [],
  down: 0,
  half: false,
  kind: generation === 0 ? "self" : "blood",
  nonBiological: false,
  partnerFamilyType: null,
  path: [],
  up: generation,
  viaPartnerOfA: false,
  viaPartnerOfB: false,
});

/** "Urgroßvater" / "great-grandfather" for generation 3 and sex M. */
export const ancestorTerm = (
  generation: number,
  sex: Sex,
  locale: KinLocale
): string => kinshipTerm(ancestorKinship(generation), { sex }, locale);

const yearOfEvent = (event: LifeEvent | undefined): number | null =>
  event?.dateValue ? yearOf(fromCanonical(event.dateValue)) : null;

/** "1743–1810", "* 1743", "† 1810" or "". */
export const lifeYears = (snapshot: TreeSnapshot, personId: string): string => {
  const born = yearOfEvent(birthOf(snapshot, personId));
  const died = yearOfEvent(deathOf(snapshot, personId));
  if (born !== null && died !== null) {
    return `${born}–${died}`;
  }
  if (born !== null) {
    return `* ${born}`;
  }
  return died === null ? "" : `† ${died}`;
};

export interface LabelTexts {
  title: string;
  description: string;
  addParent: string;
  unnamed: string;
  locale: KinLocale;
  /** Appended to the accessible name of repeated ancestors. */
  repeated: (count: number) => string;
}

const joinParts = (parts: (string | null | undefined)[]): string =>
  parts
    .map((part) => part?.trim())
    .filter(Boolean)
    .join(" ");

const slotLabel = (
  snapshot: TreeSnapshot,
  personId: string,
  sosa: number,
  occurrences: number,
  texts: LabelTexts
): SlotLabel => {
  const name = primaryName(snapshot, personId);
  const sex = snapshot.persons.get(personId)?.sex ?? "U";
  const full = displayName(snapshot, personId) || texts.unnamed;
  const years = lifeYears(snapshot, personId);
  const term = ancestorTerm(slotGeneration(sosa), sex, texts.locale);
  const facts = [
    full,
    years,
    occurrences > 1 ? texts.repeated(occurrences) : "",
  ]
    .filter(Boolean)
    .join(", ");
  return {
    aria: `${term}: ${facts}`,
    given: joinParts([name?.given ?? name?.callName]),
    name: full,
    sex,
    surname: joinParts([name?.surnamePrefix, name?.surname]),
    years,
  };
};

/** Display strings for every filled slot of an ancestor table. */
export const buildChartLabels = (
  snapshot: TreeSnapshot,
  slots: AhnentafelSlots,
  texts: LabelTexts
): ChartLabels => {
  const occurrences = occurrencesOf(slots);
  const labels = new Map<number, SlotLabel>();
  for (const [sosa, personId] of slots.entries()) {
    if (personId !== null && sosa > 0) {
      const count = occurrences.get(personId)?.length ?? 1;
      labels.set(sosa, slotLabel(snapshot, personId, sosa, count, texts));
    }
  }
  return {
    addParent: texts.addParent,
    description: texts.description,
    slots: labels,
    title: texts.title,
  };
};

export interface AhnentafelRow {
  sosa: number;
  generation: number;
  personId: string;
}

/** The numbered list: every filled slot in Kekulé order. */
export const buildAhnentafelRows = (
  slots: AhnentafelSlots
): AhnentafelRow[] => {
  const rows: AhnentafelRow[] = [];
  for (const [sosa, personId] of slots.entries()) {
    if (personId !== null && sosa > 0) {
      rows.push({ generation: slotGeneration(sosa), personId, sosa });
    }
  }
  return rows;
};
