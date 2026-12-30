import {
  Collapsible,
  CollapsiblePanel,
  CollapsibleTrigger,
} from "@ui-sdk/react/collapsible";
import { targetKey } from "@urahn/core";
import type { Sex, TreeSnapshot } from "@urahn/core";
import { BookOpenIcon, MapPinIcon } from "lucide-react";

import { EventPeopleLine } from "../../../components/editors/event-people";
import { CitationLines } from "../../../components/panels/evidence";
import { PersonChip } from "../../../components/person-chip";
import { PlaceLink } from "../../../components/place-link";
import {
  TIMELINE_INDENT,
  TIMELINE_ROW,
  TIMELINE_TEXT,
  TimelineMark,
} from "../../../components/timeline";
import { useTranslation } from "../../../i18n";
import { useLabels } from "../../../lib/labels";
import { useSnapshot } from "../../../state/app";
import type { DerivedRow, EventRow, TimelineRow } from "../timeline";
import { useAgeLabel } from "./age-label";

interface FactsProps {
  row: TimelineRow;
  /** Context from a relative says when, not where. */
  brief?: boolean;
}

/** When and where, then the age: one quiet run after what happened. */
const Facts = ({ row, brief = false }: FactsProps) => {
  const labels = useLabels();
  const ageLabel = useAgeLabel();
  const where = [
    labels.date(row.event.dateValue),
    brief ? "" : labels.place(row.event.placeId, 2),
  ]
    .filter(Boolean)
    .join(", ");
  return (
    <>
      {where ? <span className="text-muted-foreground">{where}</span> : null}
      {row.age ? (
        <span className="text-muted-foreground text-xs tabular-nums">
          {ageLabel(row.age)}
        </span>
      ) : null}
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
    <span className="flex h-[var(--timeline-line)] shrink-0 items-center gap-2 ps-3">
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

/** What a row unfolds to: full place, the persons it is about, notes, sources. */
const EventDetails = ({ row }: { row: EventRow }) => {
  const labels = useLabels();
  const { event } = row;
  const place = labels.place(event.placeId);
  const people = row.partnerId ? [row.partnerId] : row.principalIds;
  const note = [event.cause, event.description].filter(Boolean).join(" · ");
  return (
    <div className={`flex flex-col gap-3 pe-2 pt-1 pb-4 ${TIMELINE_INDENT}`}>
      {place ? (
        <p className="text-muted-foreground flex items-start gap-1.5 text-sm">
          <MapPinIcon aria-hidden="true" className="mt-0.5 size-3.5 shrink-0" />
          {event.placeId ? (
            <PlaceLink placeId={event.placeId} slot={`event:${event.id}`} />
          ) : null}
        </p>
      ) : null}
      {note ? <p className="text-sm text-pretty">{note}</p> : null}
      {people.length > 0 ? (
        <div className="-mx-2 flex flex-wrap items-center gap-x-1">
          {people.map((personId) => (
            <PersonChip
              key={personId}
              morphSlot={`event:${event.id}`}
              personId={personId}
            />
          ))}
        </div>
      ) : null}
      <CitationLines target={{ id: event.id, kind: "event" }} />
    </div>
  );
};

/** The row's place on the map beside the timeline. */
export interface RowStop {
  /** Its number there; left out where there is only one place. */
  number?: number;
  /** The map points at this place, or the journey is at this event. */
  isMarked: boolean;
  /** The pointer or the keyboard comes to the row, and leaves it again. */
  onPoint: (here: boolean) => void;
}

interface EventRowViewProps {
  row: EventRow;
  /** The year before the row; `null` where the row above carries it. */
  year: number | null;
  open: boolean;
  onToggle: (eventId: string) => void;
  /** Steps back: the event is changed on another page. */
  foreign?: boolean;
  stop?: RowStop;
}

export const EventRowView = ({
  row,
  year,
  open,
  onToggle,
  foreign = false,
  stop,
}: EventRowViewProps) => {
  const { t } = useTranslation("persons");
  const labels = useLabels();
  const { event } = row;
  const attends = row.role !== "principal";
  const lead = row.partnerId ?? (attends ? row.principalIds[0] : undefined);
  return (
    <Collapsible
      className="timeline-row flex flex-col"
      data-foreign={foreign ? "" : undefined}
      data-marked={stop?.isMarked ? "" : undefined}
      onBlur={() => {
        stop?.onPoint(false);
      }}
      onFocus={() => {
        stop?.onPoint(true);
      }}
      onPointerEnter={() => {
        stop?.onPoint(true);
      }}
      onPointerLeave={() => {
        stop?.onPoint(false);
      }}
      onOpenChange={() => {
        onToggle(event.id);
      }}
      open={open}
      render={<li />}
    >
      <CollapsibleTrigger
        className={`timeline-press ${TIMELINE_ROW} after:hidden`}
      >
        <TimelineMark stop={stop?.number} year={year} />
        <span className={TIMELINE_TEXT}>
          <span className="font-medium">{labels.event(event)}</span>
          {event.value ? <span>{event.value}</span> : null}
          {lead ? (
            <span>
              {t(row.partnerId ? "timeline.with" : "timeline.of")}{" "}
              {labels.person(lead, "short")}
            </span>
          ) : null}
          {attends ? (
            <span className="bg-accent-soft text-primary rounded-full px-2 py-px text-xs">
              {row.roleDetail ?? t(`domain:role.${row.role}`)}
            </span>
          ) : null}
          <Facts row={row} />
        </span>
        <Evidence row={row} />
      </CollapsibleTrigger>
      {/* Who stood there is read at once, not behind an unfolding. */}
      <EventPeopleLine
        className={`pe-2 pb-1.5 ${TIMELINE_INDENT}`}
        eventId={event.id}
        people={row.companions}
        type={event.type}
      />
      {/* Find in page (Cmd/Ctrl+F) reaches notes and sources and unfolds them. */}
      <CollapsiblePanel hiddenUntilFound>
        <EventDetails row={row} />
      </CollapsiblePanel>
    </Collapsible>
  );
};

interface DerivedRowViewProps {
  row: DerivedRow;
  year: number | null;
}

/**
 * Context from a relative: lighter, and not a row to press. Only the
 * relative is a link, shown as every other person reference, so it is
 * clear that a press there leaves the page while an event row unfolds.
 */
export const DerivedRowView = ({ row, year }: DerivedRowViewProps) => {
  const { t } = useTranslation("persons");
  const labels = useLabels();
  const sex: Sex = useSnapshot().persons.get(row.relativeId)?.sex ?? "U";
  return (
    <li className={`timeline-row ${TIMELINE_ROW}`} data-kind="context">
      <TimelineMark year={year} />
      <span
        className={`${TIMELINE_TEXT} text-muted-foreground items-center text-[0.8125rem]`}
      >
        <span className="flex min-w-0 flex-wrap items-center gap-x-1">
          {t(`timeline.derived.${row.relation}.${sex}`)}
          <PersonChip
            inline
            morphSlot={`derived:${row.key}`}
            personId={row.relativeId}
          />
          {row.otherParentId ? (
            <span>
              {t("timeline.with")} {labels.person(row.otherParentId, "short")}
            </span>
          ) : null}
        </span>
        <Facts brief row={row} />
      </span>
    </li>
  );
};
