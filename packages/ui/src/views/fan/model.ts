import { ancestorTerm, displayName, primaryName, shownForm } from "@urahn/core";
import type { KinLocale, TreeSnapshot } from "@urahn/core";

import { lifespanOf } from "../../lib/event-year";
import { portraitOf } from "../../lib/face-frame";
import { calledName } from "../../lib/labels";
import { circleSizeOf } from "../person/circle";
import type { CircleSize } from "../person/circle";
import { occurrencesOf } from "./layout/implex";
import { slotGeneration } from "./layout/nav";
import type { AhnentafelSlots } from "./layout/types";
import type { ChartLabels, SlotLabel } from "./scene/types";

interface LabelTexts {
  title: string;
  description: string;
  /** Names an empty slot by the person whose parent would stand there. */
  addParent: (childName: string) => string;
  unnamed: string;
  locale: KinLocale;
  /** Appended to the accessible name of repeated ancestors. */
  repeated: (count: number) => string;
  /** Appended to the accessible name of a person with a circle. */
  circle: (count: number) => string;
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
  circle: CircleSize | null,
  texts: LabelTexts
): SlotLabel => {
  const stored = primaryName(snapshot, personId);
  const name = stored && shownForm(stored, snapshot.nameScript);
  const sex = snapshot.persons.get(personId)?.sex ?? "U";
  const full = displayName(snapshot, personId) || texts.unnamed;
  const years = lifespanOf(snapshot, personId, texts.locale);
  const term = ancestorTerm(slotGeneration(sosa), sex, texts.locale);
  const facts = [
    full,
    years,
    occurrences > 1 ? texts.repeated(occurrences) : "",
    circle ? texts.circle(circle.known + circle.names) : "",
  ]
    .filter(Boolean)
    .join(", ");
  return {
    aria: `${term}: ${facts}`,
    called: calledName(snapshot, personId) || texts.unnamed,
    circle,
    hasFace: portraitOf(snapshot, personId) !== null,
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
  // An ancestor who stands in several slots has one circle.
  const circles = new Map<string, CircleSize | null>();
  for (const [sosa, personId] of slots.entries()) {
    if (personId !== null && sosa > 0) {
      const count = occurrences.get(personId)?.length ?? 1;
      if (!circles.has(personId)) {
        circles.set(personId, circleSizeOf(snapshot, personId));
      }
      const circle = circles.get(personId) ?? null;
      labels.set(
        sosa,
        slotLabel(snapshot, personId, sosa, count, circle, texts)
      );
    }
  }
  return {
    addParent: (childId) =>
      texts.addParent(
        (childId === null ? "" : displayName(snapshot, childId)) ||
          texts.unnamed
      ),
    description: texts.description,
    slots: labels,
    title: texts.title,
  };
};
