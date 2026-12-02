import { addEvent, deleteEvent, updateEvent } from "@tilia/core";
import type { EventType, LifeEvent } from "@tilia/core";
import { Menu, MenuContent, MenuItem, MenuTrigger } from "@ui-sdk/react/menu";
import { MapPinIcon, PlusIcon } from "lucide-react";
import { useState } from "react";

import { countChanges } from "../../components/edit-page";
import { EventDialog } from "../../components/editors/event-dialog";
import { GoneRow, useGone, useRowState } from "../../components/record-field";
import { RecordSection, useEditing } from "../../components/record-page";
import type { RowEdits, RowKind } from "../../components/row-edits";
import { useTranslation } from "../../i18n";
import { useLabels } from "../../lib/labels";
import { change } from "../../lib/run";
import { formatRoute } from "../../state/router";
import {
  AGE_CLASS,
  BODY_CLASS,
  DATE_CLASS,
} from "../person/detail/timeline-row";
import { eventFieldsOf, eventPatch } from "../person/edit/draft";
import type { EventFields } from "../person/edit/draft";
import { EventEditRow } from "../person/record/event-row";
import type { FamilyStory, StoryRow } from "./story";

const QUICK_TYPES: readonly EventType[] = [
  "marriage",
  "marriage_banns",
  "engagement",
  "divorce",
  "custom",
];

/** Events as rows that are edited in place. */
export const EVENT_ROWS: RowKind<EventFields> = {
  storedOf: (snapshot, id) => {
    const event = snapshot.events.get(id);
    return event ? eventFieldsOf(event) : null;
  },
  write: (tx, snapshot, id, fields) => {
    const event = snapshot.events.get(id);
    const patch = event ? eventPatch(event, fields) : {};
    if (Object.keys(patch).length > 0) {
      updateEvent(tx, id, patch);
    }
  },
};

const useYearsIn = (): ((row: StoryRow) => string) => {
  const { t } = useTranslation("families");
  return (row) =>
    row.yearsIn !== null && row.yearsIn > 0
      ? t("page.story.yearsIn", { count: row.yearsIn })
      : "";
};

interface TimeRowProps {
  row: StoryRow;
  /** The row belongs to a person: it steps back while the family is edited. */
  foreign?: boolean;
}

const TimeRow = ({ row, foreign = false }: TimeRowProps) => {
  const { t } = useTranslation("families");
  const labels = useLabels();
  const yearsIn = useYearsIn();
  const place = labels.place(row.event.placeId, 2);
  const title =
    row.kind === "event"
      ? labels.event(row.event)
      : t(`page.story.${row.kind}`, { name: labels.person(row.personId) });
  return (
    <li
      className={`flex min-w-0 flex-wrap items-baseline gap-x-3 px-2 py-2.5 leading-relaxed md:flex-nowrap ${foreign ? "opacity-55" : ""}`}
    >
      <span className={DATE_CLASS}>
        {labels.date(row.event.dateValue, "short") || "–"}
      </span>
      <span className={`${AGE_CLASS} max-md:hidden`}>{yearsIn(row)}</span>
      <span className={`${BODY_CLASS} flex-wrap items-baseline gap-x-2`}>
        {row.personId ? (
          <a
            className="text-foreground no-underline hover:underline"
            href={formatRoute({ id: row.personId, view: "person" })}
          >
            {title}
          </a>
        ) : (
          <span className="font-medium">{title}</span>
        )}
        {place ? (
          <span className="text-muted-foreground inline-flex items-center gap-1 text-xs">
            <MapPinIcon aria-hidden="true" className="size-3 shrink-0" />
            {place}
          </span>
        ) : null}
      </span>
    </li>
  );
};

interface OwnEventProps {
  event: LifeEvent;
  aside: string;
  edits: RowEdits<EventFields>;
  onOpenDialog: (eventId: string) => void;
}

/** An event of the union as fields. */
const OwnEvent = ({ event, aside, edits, onOpenDialog }: OwnEventProps) => {
  const stored = eventFieldsOf(event);
  const fields = edits.of(event.id, stored);
  const state = useRowState(event.id);
  const settled = countChanges(fields, stored) === 0;
  return (
    <EventEditRow
      aside={aside}
      eventId={event.id}
      family
      fields={fields}
      onChange={(next) => {
        edits.patch(event.id, stored, next);
      }}
      onOpenDialog={onOpenDialog}
      onRemove={() => {
        void change((tx) => {
          deleteEvent(tx, event.id);
        });
      }}
      settled={settled}
      state={state ?? (settled ? undefined : "changed")}
    />
  );
};

interface AddEventProps {
  onAdd: (type: EventType) => void;
}

const AddEvent = ({ onAdd }: AddEventProps) => {
  const { t } = useTranslation("families");
  return (
    <div className="-ms-2">
      <Menu>
        <MenuTrigger data-variant="ghost">
          <PlusIcon aria-hidden="true" />
          {t("detail.addEvent")}
        </MenuTrigger>
        <MenuContent>
          {QUICK_TYPES.map((type) => (
            <MenuItem
              key={type}
              onSelect={() => {
                onAdd(type);
              }}
              value={type}
            >
              {t(`domain:eventType.${type}`)}
            </MenuItem>
          ))}
        </MenuContent>
      </Menu>
    </div>
  );
};

interface FamilyTimeProps {
  familyId: string;
  story: FamilyStory;
  edits: RowEdits<EventFields>;
}

/**
 * What the family lived through, in order. Reading: the union's events
 * among the births and deaths around them. Editing: the union's own events
 * are fields in the same rows; what belongs to a person steps back.
 */
export const FamilyTime = ({ familyId, story, edits }: FamilyTimeProps) => {
  const { t } = useTranslation("families");
  const editing = useEditing();
  const labels = useLabels();
  const yearsIn = useYearsIn();
  const [dialogId, setDialogId] = useState<string | null>(null);
  const gone = useGone("events", (row) => row.familyId === familyId);
  const title = t("page.story.title");
  const isEmpty = story.rows.length === 0 && gone.length === 0;
  const foreign = story.rows.some((row) => row.kind !== "event");
  return (
    <RecordSection title={title}>
      {isEmpty && !editing ? (
        <p className="text-muted-foreground m-0 text-sm leading-7 text-pretty">
          {t("page.story.empty")}
        </p>
      ) : null}
      {isEmpty ? null : (
        <ol
          aria-label={title}
          className="m-0 -mx-2 flex list-none flex-col p-0 [--tilia-aside:7rem]"
        >
          {story.rows.map((row) =>
            editing && row.kind === "event" ? (
              <OwnEvent
                aside={yearsIn(row)}
                edits={edits}
                event={row.event}
                key={row.key}
                onOpenDialog={setDialogId}
              />
            ) : (
              <TimeRow foreign={editing} key={row.key} row={row} />
            )
          )}
          {gone.map(({ row, restore }) => (
            <GoneRow key={row.id} restore={restore}>
              {[labels.event(row), labels.date(row.dateValue, "short")]
                .filter(Boolean)
                .join(", ")}
            </GoneRow>
          ))}
        </ol>
      )}
      {editing ? (
        <AddEvent
          onAdd={(type) => {
            void change((tx) => addEvent(tx, { familyId, type }));
          }}
        />
      ) : null}
      {editing && foreign ? (
        <p className="text-muted-foreground m-0 text-xs">
          {t("page.story.foreign")}
        </p>
      ) : null}
      {editing ? (
        <EventDialog
          eventId={dialogId ?? undefined}
          onOpenChange={(open) => {
            if (!open) {
              setDialogId(null);
            }
          }}
          open={dialogId !== null}
        />
      ) : null}
    </RecordSection>
  );
};
