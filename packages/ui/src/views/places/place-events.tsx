import { Button } from "@ui-sdk/react/button";
import { useMemo, useState } from "react";

import { PersonChip } from "../../components/person-chip";
import { PlaceLink } from "../../components/place-link";
import { RecordSection } from "../../components/record-page";
import { useTranslation } from "../../i18n";
import { useLabels } from "../../lib/labels";
import { useSnapshot } from "../../state/app";
import { eventPersonIds } from "../sources/record-ref";
import { eventsAtPlace } from "./tree";
import type { PlaceEvent } from "./tree";

const PAGE_SIZE = 100;

const EventRow = ({ entry }: { entry: PlaceEvent }) => {
  const snapshot = useSnapshot();
  const labels = useLabels();
  const { event } = entry;
  const personIds = eventPersonIds(snapshot, event);
  return (
    <li className="flex min-w-0 flex-col gap-x-3 sm:flex-row sm:items-start">
      <span className="text-muted-foreground shrink-0 text-sm tabular-nums sm:w-24 sm:leading-8">
        {labels.date(event.dateValue, "short") || "–"}
      </span>
      <span className="min-w-0 text-sm sm:w-44 sm:shrink-0 sm:leading-8">
        <span className="font-medium">{labels.event(event)}</span>
        {entry.atSubPlace ? (
          <span className="text-muted-foreground ms-2 text-xs">
            {event.placeId ? (
              <PlaceLink
                placeId={event.placeId}
                slot={`event:${event.id}`}
                text={labels.place(event.placeId, 1)}
              />
            ) : null}
          </span>
        ) : null}
      </span>
      <span className="-ms-2 flex min-w-0 flex-1 flex-wrap items-center sm:ms-0">
        {personIds.map((personId) => (
          <PersonChip
            className="max-w-full"
            key={personId}
            morphSlot={`event:${event.id}`}
            personId={personId}
          />
        ))}
      </span>
    </li>
  );
};

/**
 * Everything that happened at a place or below it, oldest first. The
 * events belong to persons and families and are changed on their pages.
 */
export const PlaceEvents = ({ placeId }: { placeId: string }) => {
  const { t } = useTranslation("places");
  const snapshot = useSnapshot();
  const [limit, setLimit] = useState(PAGE_SIZE);
  const events = useMemo(
    () => eventsAtPlace(snapshot, placeId),
    [snapshot, placeId]
  );
  const rest = events.length - limit;

  return (
    <RecordSection
      count={events.length || undefined}
      foreign
      note={t("events.note")}
      title={t("events.title")}
    >
      {events.length === 0 ? (
        <p className="text-muted-foreground m-0 text-sm leading-7">
          {t("events.empty")}
        </p>
      ) : (
        <ul className="m-0 flex list-none flex-col p-0">
          {events.slice(0, limit).map((entry) => (
            <EventRow entry={entry} key={entry.event.id} />
          ))}
        </ul>
      )}
      {rest > 0 ? (
        <div>
          <Button
            className="-ms-2"
            data-variant="ghost"
            onClick={() => {
              setLimit((current) => current + PAGE_SIZE);
            }}
          >
            {t("events.more", { count: Math.min(rest, PAGE_SIZE) })}
          </Button>
        </div>
      ) : null}
    </RecordSection>
  );
};
