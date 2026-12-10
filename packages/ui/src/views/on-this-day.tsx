import { anniversaries } from "@urahn/core";
import type { DayAnniversary } from "@urahn/core";
import { useMemo } from "react";

import { Section } from "../components/page";
import { PersonChip } from "../components/person-chip";
import { useTranslation } from "../i18n";
import { useLabels } from "../lib/labels";
import { useSnapshot } from "../state/app";

/** How far ahead the overview looks when nothing happened on this very day. */
const AHEAD_DAYS = 14;
const SHOWN = 4;
const SLOT = "overview-today";

/** Types with a sentence of their own; others use the plain one. */
const TOLD = new Set([
  "birth",
  "baptism",
  "marriage",
  "death",
  "burial",
  "emigration",
  "immigration",
]);

const todayParts = () => {
  const now = new Date();
  return {
    day: now.getDate(),
    month: now.getMonth() + 1,
    year: now.getFullYear(),
  };
};

/** "Heute vor 200 Jahren wurde Emilie Auguste Lindner geboren." */
const Headline = ({ item }: { item: DayAnniversary }) => {
  const { t } = useTranslation("today");
  const labels = useLabels();
  const kind = TOLD.has(item.event.type) ? item.event.type : "other";
  const place = labels.place(item.event.placeId, 1);
  return (
    <p className="font-display m-0 text-2xl leading-snug text-balance max-md:text-xl">
      {t(`sentence.${kind}`, {
        event: labels.event(item.event),
        name: labels.person(item.personId),
        years: item.years,
      })}
      {place ? ` ${t("inPlace", { place })}` : ""}
    </p>
  );
};

const Row = ({ item }: { item: DayAnniversary }) => {
  const { t } = useTranslation("today");
  const labels = useLabels();
  const when =
    item.inDays === 0 ? t("today") : t("inDays", { count: item.inDays });
  return (
    <li className="grid grid-cols-[6.5rem_minmax(0,1fr)] items-baseline gap-x-3 py-1">
      <span className="flex flex-col">
        <span
          className={`tabular-nums ${item.round ? "text-primary font-semibold" : ""}`}
        >
          {item.inDays === 0
            ? t("years", { count: item.years })
            : t("span", { count: item.years })}
        </span>
        <span className="text-muted-foreground text-xs">{when}</span>
      </span>
      <span className="flex min-w-0 flex-col">
        <PersonChip
          className="-ms-2"
          morphSlot={SLOT}
          personId={item.personId}
        />
        <span className="text-muted-foreground text-xs">
          {[
            labels.event(item.event),
            labels.date(item.event.dateValue),
            labels.place(item.event.placeId, 1),
          ]
            .filter(Boolean)
            .join(" · ")}
        </span>
      </span>
    </li>
  );
};

/**
 * "Heute vor 200 Jahren": what happened in the family on this day, or in
 * the days ahead when nothing did. Round anniversaries come first. Shows
 * nothing when no exact day comes round in the next two weeks.
 */
export const OnThisDay = () => {
  const { t } = useTranslation("today");
  const snapshot = useSnapshot();
  const found = useMemo(
    () => anniversaries(snapshot, todayParts(), AHEAD_DAYS),
    [snapshot]
  );
  if (found.length === 0) {
    return null;
  }
  const [first] = found;
  const lead = first?.inDays === 0 ? first : undefined;
  const rest = (lead ? found.slice(1) : found).slice(0, SHOWN);
  return (
    <Section title={lead ? t("titleToday") : t("titleAhead")}>
      <div className="flex flex-col gap-3">
        {lead ? <Headline item={lead} /> : null}
        {rest.length > 0 ? (
          <ul className="m-0 flex list-none flex-col p-0">
            {rest.map((item) => (
              <Row item={item} key={item.event.id} />
            ))}
          </ul>
        ) : null}
      </div>
    </Section>
  );
};
