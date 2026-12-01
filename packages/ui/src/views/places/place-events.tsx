import { Button } from "@ui-sdk/react/button";
import { useMemo, useState } from "react";

import { EventDialog } from "../../components/editors/event-dialog";
import { Section } from "../../components/page";
import { PersonChip } from "../../components/person-chip";
import { useTranslation } from "../../i18n";
import { useLabels } from "../../lib/labels";
import { useSnapshot } from "../../state/app";
import { eventPersonIds } from "../sources/record-ref";
import { eventsAtPlace } from "./tree";
import type { PlaceEvent } from "./tree";

const PAGE_SIZE = 100;

interface EventRowProps {
  entry: PlaceEvent;
  onOpen: (eventId: string) => void;
}

const EventRow = ({ entry, onOpen }: EventRowProps) => {
  const snapshot = useSnapshot();
  const labels = useLabels();
  const { event } = entry;
  const personIds = eventPersonIds(snapshot, event);
  return (
    <li className="flex flex-col gap-x-2 px-1 py-1 sm:flex-row sm:items-center">
      <button
        className="hover:bg-muted flex min-w-0 items-baseline gap-2 rounded-md px-2 py-1 text-start sm:w-64 sm:shrink-0"
        onClick={() => {
          onOpen(event.id);
        }}
        type="button"
      >
        <span className="text-muted-foreground w-24 shrink-0 text-xs tabular-nums">
          {labels.date(event.dateValue, "short") || "–"}
        </span>
        <span className="min-w-0 truncate">
          <span className="font-medium">{labels.event(event)}</span>
          {entry.atSubPlace ? (
            <span className="text-muted-foreground ms-2 text-xs">
              {labels.place(event.placeId, 1)}
            </span>
          ) : null}
        </span>
      </button>
      <span className="flex min-w-0 flex-1 flex-wrap items-center">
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

/** Everything that happened at a place or below it, oldest first. */
export const PlaceEvents = ({ placeId }: { placeId: string }) => {
  const { t } = useTranslation("places");
  const snapshot = useSnapshot();
  const [limit, setLimit] = useState(PAGE_SIZE);
  const [openId, setOpenId] = useState<string | null>(null);
  const events = useMemo(
    () => eventsAtPlace(snapshot, placeId),
    [snapshot, placeId]
  );
  const rest = events.length - limit;

  return (
    <Section title={`${t("events.title")} · ${events.length}`}>
      {events.length === 0 ? (
        <p className="text-muted-foreground text-sm">{t("events.empty")}</p>
      ) : (
        <ul className="border-border bg-elevated divide-border flex flex-col divide-y rounded-lg border">
          {events.slice(0, limit).map((entry) => (
            <EventRow entry={entry} key={entry.event.id} onOpen={setOpenId} />
          ))}
        </ul>
      )}
      {rest > 0 ? (
        <Button
          className="self-start"
          onClick={() => {
            setLimit((current) => current + PAGE_SIZE);
          }}
        >
          {t("events.more", { count: Math.min(rest, PAGE_SIZE) })}
        </Button>
      ) : null}
      <EventDialog
        eventId={openId ?? undefined}
        onOpenChange={(open: boolean) => {
          if (!open) {
            setOpenId(null);
          }
        }}
        open={openId !== null}
      />
    </Section>
  );
};
