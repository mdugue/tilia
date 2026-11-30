import { targetKey } from "@tilia/core";
import type { EventParticipant, Sex, TreeSnapshot } from "@tilia/core";
import { Button } from "@ui-sdk/react/button";
import {
  Collapsible,
  CollapsiblePanel,
  CollapsibleTrigger,
} from "@ui-sdk/react/collapsible";
import { BookOpenIcon, MapPinIcon, PencilIcon } from "lucide-react";

import { CitationList } from "../../../components/panels/citation-list";
import { PersonChip } from "../../../components/person-chip";
import { useTranslation } from "../../../i18n";
import { useLabels } from "../../../lib/labels";
import { useSnapshot } from "../../../state/app";
import type { DerivedRow, EventRow, TimelineRow } from "../timeline";
import { useAgeLabel } from "./age-label";

const ROW_CLASS =
  "hover:bg-muted aria-expanded:bg-muted flex min-w-0 flex-1 flex-wrap items-baseline gap-x-3 rounded-xl px-2 py-2.5 text-start leading-relaxed md:flex-nowrap";
const DATE_CLASS =
  "font-display text-muted-foreground shrink-0 text-sm tabular-nums md:w-32";
const AGE_CLASS =
  "font-display text-muted-foreground shrink-0 text-sm tabular-nums md:w-14";
const BODY_CLASS = "flex min-w-0 basis-full flex-col md:flex-1 md:basis-0";
/** Aligns the expansion with the body column: padding + date + age + gaps. */
const INDENT_CLASS = "ps-2 md:ps-[13.5rem]";

const When = ({ row }: { row: TimelineRow }) => {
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

/** The first picture linked to an event, e.g. a church-book facsimile. */
const eventThumbnail = (
  snapshot: TreeSnapshot,
  eventId: string
): string | null => {
  const links =
    snapshot.mediaLinksByTarget.get(targetKey("event", eventId)) ?? [];
  for (const link of links) {
    const thumbnail = snapshot.media.get(link.mediaId)?.thumbnailDataUrl;
    if (thumbnail) {
      return thumbnail;
    }
  }
  return null;
};

/** Quiet evidence markers at the end of a row: picture and source count. */
const Evidence = ({ row }: { row: EventRow }) => {
  const { t } = useTranslation("persons");
  const snapshot = useSnapshot();
  const thumbnail = eventThumbnail(snapshot, row.event.id);
  if (!thumbnail && row.citationCount === 0) {
    return null;
  }
  return (
    <span className="ms-auto flex shrink-0 items-center gap-2 self-center">
      {thumbnail ? (
        <img
          alt=""
          className="size-9 rounded-lg object-cover"
          draggable={false}
          src={thumbnail}
        />
      ) : null}
      {row.citationCount > 0 ? (
        <span className="text-muted-foreground flex items-center gap-1 text-xs tabular-nums">
          <BookOpenIcon aria-hidden="true" className="size-3.5" />
          <span aria-hidden="true">{row.citationCount}</span>
          <span className="sr-only">
            {t("timeline.sourceCount", { count: row.citationCount })}
          </span>
        </span>
      ) : null}
    </span>
  );
};

const Companion = ({ companion }: { companion: EventParticipant }) => {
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

interface DetailsProps {
  row: EventRow;
  onEdit: (eventId: string) => void;
}

/** What a row unfolds to: full place, people, notes, sources. */
const EventDetails = ({ row, onEdit }: DetailsProps) => {
  const { t } = useTranslation("persons");
  const labels = useLabels();
  const { event } = row;
  const place = labels.place(event.placeId);
  const people = row.partnerId ? [row.partnerId] : row.principalIds;
  const note = [event.cause, event.description].filter(Boolean).join(" · ");
  return (
    <div className={`flex flex-col gap-3 pe-2 pt-1 pb-4 ${INDENT_CLASS}`}>
      {place ? (
        <p className="text-muted-foreground flex items-start gap-1.5 text-sm">
          <MapPinIcon aria-hidden="true" className="mt-0.5 size-3.5 shrink-0" />
          {place}
        </p>
      ) : null}
      {note ? <p className="text-sm text-pretty">{note}</p> : null}
      {people.length > 0 || row.companions.length > 0 ? (
        <div className="-mx-2 flex flex-wrap items-center gap-x-1">
          {people.map((personId) => (
            <PersonChip key={personId} personId={personId} />
          ))}
          {row.companions.map((companion) => (
            <Companion companion={companion} key={companion.id} />
          ))}
        </div>
      ) : null}
      <CitationList readOnly target={{ id: event.id, kind: "event" }} />
      <div className="-ms-2">
        <Button
          data-variant="ghost"
          onClick={() => {
            onEdit(event.id);
          }}
        >
          <PencilIcon aria-hidden="true" />
          {t("timeline.editEvent")}
        </Button>
      </div>
    </div>
  );
};

interface EventRowViewProps extends DetailsProps {
  open: boolean;
  onToggle: (eventId: string) => void;
}

export const EventRowView = ({
  row,
  open,
  onToggle,
  onEdit,
}: EventRowViewProps) => {
  const { t } = useTranslation("persons");
  const labels = useLabels();
  const { event } = row;
  const place = labels.place(event.placeId, 2);
  const attends = row.role !== "principal";
  const lead = row.partnerId ?? (attends ? row.principalIds[0] : undefined);
  return (
    <Collapsible
      className="flex flex-col"
      onOpenChange={(next: boolean) => {
        if (next !== open) {
          onToggle(event.id);
        }
      }}
      open={open}
      render={<li />}
    >
      <CollapsibleTrigger className={`${ROW_CLASS} font-normal after:hidden`}>
        <When row={row} />
        <span className={BODY_CLASS}>
          <span className="flex flex-wrap items-baseline gap-x-2">
            <span className="font-medium">{labels.event(event)}</span>
            {event.value ? <span>{event.value}</span> : null}
            {lead ? (
              <span className="text-muted-foreground">
                {t(row.partnerId ? "timeline.with" : "timeline.of")}{" "}
                {labels.person(lead, "short")}
              </span>
            ) : null}
            {attends ? (
              <span className="bg-accent-soft text-primary rounded-full px-2 py-px text-xs">
                {row.roleDetail ?? t(`domain:role.${row.role}`)}
              </span>
            ) : null}
          </span>
          {place ? (
            <span className="text-muted-foreground truncate text-xs">
              {place}
            </span>
          ) : null}
        </span>
        <Evidence row={row} />
      </CollapsibleTrigger>
      <CollapsiblePanel className="text-foreground">
        <EventDetails onEdit={onEdit} row={row} />
      </CollapsiblePanel>
    </Collapsible>
  );
};

/** Context from a relative: lighter, and a link to that person. */
export const DerivedRowView = ({ row }: { row: DerivedRow }) => {
  const { t } = useTranslation("persons");
  const labels = useLabels();
  const sex: Sex = useSnapshot().persons.get(row.relativeId)?.sex ?? "U";
  return (
    <li className="flex">
      <a
        className={`${ROW_CLASS} text-muted-foreground`}
        href={`#/person/${encodeURIComponent(row.relativeId)}`}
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
      </a>
    </li>
  );
};
