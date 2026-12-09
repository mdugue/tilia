import { upcomingAnniversaries } from "@urahn/core";
import type { Anniversary } from "@urahn/core";
import { useMemo } from "react";

import { Section } from "../../components/page";
import { PersonChip } from "../../components/person-chip";
import { useLocale, useTranslation } from "../../i18n";
import { useSnapshot } from "../../state/app";

/** How far ahead the overview looks, and how many days it names. */
const WITHIN_DAYS = 30;
const MAX_ROWS = 4;
/** Jubilees: every 25 years. */
const ROUND_YEARS = 25;

/** A leap year, so that 29 February can be named too. */
const ANY_YEAR = 2000;

const useWhen = () => {
  const { t } = useTranslation("shell");
  const locale = useLocale();
  const format = new Intl.DateTimeFormat(locale, {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  });
  return (anniversary: Anniversary): string => {
    if (anniversary.inDays === 0) {
      return t("overview.upcoming.today");
    }
    if (anniversary.inDays === 1) {
      return t("overview.upcoming.tomorrow");
    }
    return format.format(
      Date.UTC(ANY_YEAR, anniversary.month - 1, anniversary.day)
    );
  };
};

const useWhat = () => {
  const { t } = useTranslation("shell");
  return ({ kind, living, years }: Anniversary): string => {
    if (living) {
      return t("overview.upcoming.turns", { count: years });
    }
    if (kind === "death") {
      return t("overview.upcoming.died", { count: years });
    }
    if (kind === "marriage") {
      return t("overview.upcoming.married", { count: years });
    }
    return t("overview.upcoming.born", { count: years });
  };
};

/**
 * Births, deaths and weddings whose day comes round in the next weeks: a
 * reason to look at the tree that changes by itself from day to day.
 */
export const Upcoming = () => {
  const { t } = useTranslation("shell");
  const snapshot = useSnapshot();
  const when = useWhen();
  const what = useWhat();
  const rows = useMemo(
    () => upcomingAnniversaries(snapshot, WITHIN_DAYS).slice(0, MAX_ROWS),
    [snapshot]
  );
  if (rows.length === 0) {
    return null;
  }
  return (
    <Section title={t("overview.upcoming.title")}>
      <ul className="-mx-2 flex flex-col">
        {rows.map((row) => {
          const [personId] = row.personIds;
          const soon = row.inDays <= 1;
          const round = row.living || row.years % ROUND_YEARS === 0;
          return personId ? (
            <li
              className="flex min-h-9 flex-wrap items-center gap-x-2 px-2 max-sm:py-1"
              key={row.eventId}
            >
              <span
                className={`w-16 shrink-0 text-xs tabular-nums ${soon ? "text-accent font-medium" : "text-muted-foreground"}`}
              >
                {when(row)}
              </span>
              <PersonChip
                className="-ms-1.5 min-w-0 flex-1"
                inline
                personId={personId}
              />
              <span
                className={`shrink-0 text-xs max-sm:w-full max-sm:ps-18 ${round ? "text-foreground font-medium" : "text-muted-foreground"}`}
              >
                {what(row)}
              </span>
            </li>
          ) : null;
        })}
      </ul>
    </Section>
  );
};
