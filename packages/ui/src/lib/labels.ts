import {
  birthOf,
  deathOf,
  displayName,
  formatDate,
  fromCanonical,
  placeLabel,
  yearOf,
} from "@tilia/core";
import type { LifeEvent, NameStyle, TreeSnapshot } from "@tilia/core";
import { useMemo } from "react";

import { useLocale, useTranslation } from "../i18n";
import type { Locale } from "../i18n";
import { useSnapshot } from "../state/app";

const yearOfEvent = (event: LifeEvent | undefined): number | null =>
  event?.dateValue ? yearOf(fromCanonical(event.dateValue)) : null;

/** "1743–1810", "* 1743", "† 1810" or "". */
export const lifespanOf = (
  snapshot: TreeSnapshot,
  personId: string
): string => {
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

export const formatDateValue = (
  value: string | null | undefined,
  locale: Locale,
  style: "long" | "short" = "long"
): string => (value ? formatDate(fromCanonical(value), locale, { style }) : "");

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
      date: (value: string | null | undefined, style?: "long" | "short") =>
        formatDateValue(value, locale, style),
      /** Event title: the type label, or the custom label when set. */
      event: (event: LifeEvent): string =>
        event.type === "custom" && event.customLabel
          ? event.customLabel
          : t(`domain:eventType.${event.type}`),
      lifespan: (personId: string) => lifespanOf(snapshot, personId),
      locale,
      person: (personId: string | null | undefined, style?: NameStyle) =>
        (personId && displayName(snapshot, personId, style)) || t("unnamed"),
      place: (placeId: string | null | undefined, maxLevels?: number) =>
        placeLabel(snapshot, placeId, maxLevels),
    }),
    [snapshot, locale, t]
  );
};
