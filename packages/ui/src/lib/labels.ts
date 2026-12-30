import {
  displayName,
  firstGivenName,
  formatDate,
  formatYear,
  fromCanonical,
  placeLabel,
  primaryName,
} from "@urahn/core";
import type {
  FamilyType,
  LifeEvent,
  NameStyle,
  TreeSnapshot,
} from "@urahn/core";
import { useMemo } from "react";

import { useLocale, useTranslation } from "../i18n";
import type { Locale } from "../i18n";
import { useSnapshot } from "../state/app";
import { lifespanOf } from "./event-year";
import { shortPlaceLabel } from "./place-path";

/** The one name somebody is called by; empty where nothing is known. */
export const calledName = (snapshot: TreeSnapshot, personId: string): string =>
  primaryName(snapshot, personId)?.callName ||
  firstGivenName(snapshot, personId) ||
  displayName(snapshot, personId);

export const formatDateValue = (
  value: string | null | undefined,
  locale: Locale,
  style: "long" | "short" = "long"
): string => (value ? formatDate(fromCanonical(value), locale, { style }) : "");

/** "12.3.1743, Lindenau": when and where an event happened, "" for neither. */
export const whenAndWhere = (
  snapshot: TreeSnapshot,
  event: Pick<LifeEvent, "dateValue" | "placeId"> | undefined,
  locale: Locale
): string =>
  event
    ? [
        formatDateValue(event.dateValue, locale, "short"),
        placeLabel(snapshot, event.placeId, 2),
      ]
        .filter(Boolean)
        .join(", ")
    : "";

/**
 * Event title: the type label, or the custom label when set. The kind of
 * the union picks its words where it has some of its own, a civil union
 * for its marriage and divorce (D-113, i18next context). An event recorded
 * as not having happened (GEDCOM `NO MARR`) says so.
 */
export const eventTitle = (
  event: Pick<LifeEvent, "type" | "customLabel"> &
    Partial<Pick<LifeEvent, "isNegated">>,
  translate: (
    key: string,
    options: { context?: string; event?: string }
  ) => string,
  familyType?: FamilyType
): string => {
  const title =
    event.type === "custom" && event.customLabel
      ? event.customLabel
      : translate(`domain:eventType.${event.type}`, { context: familyType });
  return event.isNegated
    ? translate("domain:eventNegated", { event: title })
    : title;
};

/** The type of the family an event belongs to, for its wording. */
export const familyTypeOfEvent = (
  snapshot: TreeSnapshot,
  event: Pick<LifeEvent, "familyId">
): FamilyType | undefined =>
  event.familyId ? snapshot.families.get(event.familyId)?.type : undefined;

/** How many persons of a tree carry each name, worked out once a tree. */
const nameCounts = new WeakMap<TreeSnapshot, Map<string, number>>();

/**
 * Whether another person of the tree has the same name, so that the name
 * alone does not say who is meant (D-102): there the dates follow it.
 */
export const nameIsShared = (
  snapshot: TreeSnapshot,
  personId: string
): boolean => {
  let counts = nameCounts.get(snapshot);
  if (!counts) {
    counts = new Map();
    for (const id of snapshot.persons.keys()) {
      const name = displayName(snapshot, id);
      if (name) {
        counts.set(name, (counts.get(name) ?? 0) + 1);
      }
    }
    nameCounts.set(snapshot, counts);
  }
  const name = displayName(snapshot, personId);
  return name ? (counts.get(name) ?? 0) > 1 : false;
};

/**
 * Display helpers bound to the current snapshot and language. Use these
 * instead of formatting names, dates and events by hand.
 */
export const useLabels = () => {
  const snapshot = useSnapshot();
  const locale = useLocale();
  const { t } = useTranslation();
  return useMemo(
    () => ({
      /** The one name somebody is called by, for the least room. */
      called: (personId: string): string =>
        calledName(snapshot, personId) || t("unnamedPerson"),
      date: (value: string | null | undefined, style?: "long" | "short") =>
        formatDateValue(value, locale, style),
      event: (event: LifeEvent): string =>
        eventTitle(event, t, familyTypeOfEvent(snapshot, event)),
      lifespan: (personId: string) => lifespanOf(snapshot, personId, locale),
      locale,
      person: (personId: string | null | undefined, style?: NameStyle) =>
        (personId && displayName(snapshot, personId, style)) ||
        t("unnamedPerson"),
      place: (placeId: string | null | undefined, maxLevels?: number) =>
        placeLabel(snapshot, placeId, maxLevels),
      shortPlace: (placeId: string | null | undefined) =>
        shortPlaceLabel(snapshot, placeId),
      /** A year as it is said: "1743", "44 v. Chr."; "" where none is known. */
      year: (year: number | null) =>
        year === null ? "" : formatYear(year, locale),
    }),
    [snapshot, locale, t]
  );
};
