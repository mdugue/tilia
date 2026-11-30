import type { EventParticipant, Sex } from "@tilia/core";
import { BookOpenIcon, MapPinIcon } from "lucide-react";
import { useState } from "react";

import { CitationList } from "../../components/panels/citation-list";
import { PersonChip } from "../../components/person-chip";
import { useTranslation } from "../../i18n";
import { useLabels } from "../../lib/labels";
import { useSnapshot } from "../../state/app";
import { navigate } from "../../state/router";
import { useAgeLabel } from "./header";
import type { DerivedRow, EventRow, TimelineRow } from "./timeline";

const ROW_CLASS =
  "hover:bg-muted flex min-w-0 flex-1 flex-wrap items-baseline gap-x-3 rounded-lg px-2 py-1.5 text-start md:flex-nowrap";
const DATE_CLASS =
  "text-muted-foreground shrink-0 text-xs tabular-nums md:w-32";
const AGE_CLASS = "text-muted-foreground shrink-0 text-xs tabular-nums md:w-14";
const BODY_CLASS = "flex min-w-0 basis-full flex-col md:flex-1 md:basis-0";
/** Aligns extras with the body column: padding + date + age + gaps. */
const INDENT_CLASS = "ps-2 md:ps-[13.5rem]";

interface WhenProps {
  row: TimelineRow;
}

const When = ({ row }: WhenProps) => {
  const labels = useLabels();
  const ageLabel = useAgeLabel();
  return (
    <>
      <span className={DATE_CLASS}>
        {labels.date(row.event.dateValue, "short") || "–"}
      </span>
      <span className={AGE_CLASS}>{row.age ? ageLabel(row.age) : ""}</span>
    </>
  );
};

interface CompanionProps {
  companion: EventParticipant;
}

const Companion = ({ companion }: CompanionProps) => {
  const { t } = useTranslation("domain");
  const role = companion.roleDetail ?? t(`role.${companion.role}`);
  if (companion.personId) {
    return <PersonChip detail={role} personId={companion.personId} />;
  }
  return (
    <span className="flex items-center gap-2 px-2 py-1">
      <span className="font-medium">{companion.personPhrase}</span>
      <span className="text-muted-foreground text-xs">{role}</span>
    </span>
  );
};

/** The people shown under a row: partner, principals, companions. */
const People = ({ row }: { row: EventRow }) => {
  const { t } = useTranslation("persons");
  const lead = row.partnerId ? [row.partnerId] : row.principalIds;
  if (lead.length === 0 && row.companions.length === 0) {
    return null;
  }
  return (
    <div
      className={`flex flex-wrap items-center gap-x-1 text-sm ${INDENT_CLASS}`}
    >
      {lead.length > 0 ? (
        <span className="text-muted-foreground text-xs">
          {t(row.partnerId ? "timeline.with" : "timeline.of")}
        </span>
      ) : null}
      {lead.map((personId) => (
        <PersonChip key={personId} personId={personId} />
      ))}
      {row.companions.map((companion) => (
        <Companion companion={companion} key={companion.id} />
      ))}
    </div>
  );
};

interface EventRowViewProps {
  row: EventRow;
  onEdit: (eventId: string) => void;
}

export const EventRowView = ({ row, onEdit }: EventRowViewProps) => {
  const { t } = useTranslation("persons");
  const labels = useLabels();
  const [showSources, setShowSources] = useState(false);
  const { event } = row;
  const place = labels.place(event.placeId, 2);
  const attends = row.role !== "principal";
  return (
    <li className="flex flex-col">
      <div className="flex items-start gap-1">
        <button
          className={ROW_CLASS}
          onClick={() => {
            onEdit(event.id);
          }}
          type="button"
        >
          <When row={row} />
          <span className={BODY_CLASS}>
            <span className="flex flex-wrap items-baseline gap-x-2">
              <span className="font-medium">{labels.event(event)}</span>
              {event.value ? <span>{event.value}</span> : null}
              {attends ? (
                <span className="bg-accent-soft text-primary rounded-full px-2 py-px text-xs">
                  {row.roleDetail ?? t(`domain:role.${row.role}`)}
                </span>
              ) : null}
            </span>
            {place ? (
              <span className="text-muted-foreground flex items-center gap-1 text-xs">
                <MapPinIcon aria-hidden="true" className="size-3 shrink-0" />
                <span className="truncate">{place}</span>
              </span>
            ) : null}
            {event.description || event.cause ? (
              <span className="text-muted-foreground line-clamp-2 text-xs">
                {[event.cause, event.description].filter(Boolean).join(" · ")}
              </span>
            ) : null}
          </span>
        </button>
        <button
          aria-expanded={showSources}
          aria-label={t("timeline.sources", { count: row.citationCount })}
          className="hover:bg-muted text-muted-foreground aria-expanded:bg-muted aria-expanded:text-foreground mt-0.5 flex h-7 min-w-9 shrink-0 items-center justify-center gap-1 rounded-md px-1.5 text-xs tabular-nums"
          onClick={() => {
            setShowSources((current) => !current);
          }}
          type="button"
        >
          <BookOpenIcon
            aria-hidden="true"
            className={`size-3.5 ${row.citationCount === 0 ? "opacity-40" : ""}`}
          />
          {row.citationCount > 0 ? row.citationCount : null}
        </button>
      </div>
      <People row={row} />
      {showSources ? (
        <div className={`pe-1 pt-1 pb-2 ${INDENT_CLASS}`}>
          <CitationList target={{ id: event.id, kind: "event" }} />
        </div>
      ) : null}
    </li>
  );
};

/** Context from a relative: lighter, and a link to that person. */
export const DerivedRowView = ({ row }: { row: DerivedRow }) => {
  const { t } = useTranslation("persons");
  const labels = useLabels();
  const sex: Sex = useSnapshot().persons.get(row.relativeId)?.sex ?? "U";
  return (
    <li className="flex">
      <button
        className={`${ROW_CLASS} text-muted-foreground`}
        onClick={() => {
          navigate({ id: row.relativeId, view: "person" });
        }}
        type="button"
      >
        <When row={row} />
        <span className={`${BODY_CLASS} text-[0.8125rem]`}>
          <span>
            {t(`timeline.derived.${row.relation}.${sex}`)}{" "}
            <span className="text-foreground">
              {labels.person(row.relativeId)}
            </span>
          </span>
        </span>
      </button>
    </li>
  );
};
