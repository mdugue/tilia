import { chooseUpcoming, upcomingAnniversaries } from "@urahn/core";
import type { Anniversary } from "@urahn/core";
import { useMemo } from "react";

import { Section } from "../../components/page";
import { PersonChip } from "../../components/person-chip";
import { useLocale, useTranslation } from "../../i18n";
import { useSnapshot } from "../../state/app";
import { formatRoute } from "../../state/router";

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

/** One date: when, who, and what happened how long ago. */
export const UpcomingRow = ({ row }: { row: Anniversary }) => {
  const when = useWhen();
  const what = useWhat();
  const [personId] = row.personIds;
  if (!personId) {
    return null;
  }
  const soon = row.inDays <= 1;
  const round = row.living || row.years % ROUND_YEARS === 0;
  return (
    <div className="flex min-h-9 flex-wrap items-center gap-x-2 px-2 max-sm:py-1">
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
    </div>
  );
};

/** How far ahead the page of figures lists every date. */
export const UPCOMING_DAYS = WITHIN_DAYS;

/**
 * Births, deaths and weddings whose day comes round in the next weeks: a
 * reason to look at the tree that changes by itself from day to day. A
 * large family has hundreds a month; the overview shows the birthdays of
 * the living and round years first and leads to the full list.
 */
export const Upcoming = () => {
  const { t } = useTranslation("shell");
  const snapshot = useSnapshot();
  const { more, shown } = useMemo(
    () =>
      chooseUpcoming(upcomingAnniversaries(snapshot, WITHIN_DAYS), MAX_ROWS),
    [snapshot]
  );
  if (shown.length === 0) {
    return null;
  }
  return (
    <Section title={t("overview.upcoming.title")}>
      <ul className="-mx-2 flex flex-col">
        {shown.map((row) => (
          <li key={row.eventId}>
            <UpcomingRow row={row} />
          </li>
        ))}
      </ul>
      {more > 0 ? (
        <a
          className="text-muted-foreground hover:text-foreground ps-18 text-xs no-underline max-sm:ps-0"
          href={formatRoute({ view: "numbers" })}
        >
          {t("overview.upcoming.more", { count: more })}
        </a>
      ) : null}
    </Section>
  );
};
