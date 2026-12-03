import { addEvent, deleteEvent, updateEvent, yearOf } from "@tilia/core";
import type { EventType, LifeEvent } from "@tilia/core";
import { Menu, MenuContent, MenuItem, MenuTrigger } from "@ui-sdk/react/menu";
import { PlusIcon } from "lucide-react";
import { useState } from "react";

import { countChanges } from "../../components/edit-page";
import { EventDialog } from "../../components/editors/event-dialog";
import { MorphLink } from "../../components/morph";
import { useGone, useRowState } from "../../components/record-field";
import { RecordSection, useEditing } from "../../components/record-page";
import type { RowEdits, RowKind } from "../../components/row-edits";
import {
  Timeline,
  TIMELINE_INDENT,
  TIMELINE_ROW,
  TIMELINE_TEXT,
  TimelineGone,
  TimelineList,
  TimelineMark,
  yearsOnce,
} from "../../components/timeline";
import { useTranslation } from "../../i18n";
import { yearOfEvent } from "../../lib/event-year";
import { useLabels } from "../../lib/labels";
import { change } from "../../lib/run";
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
  year: number | null;
}

/**
 * A row for reading. The union's own events lead; a birth or death among
 * them is context and links to the person it belongs to.
 */
const TimeRow = ({ row, year }: TimeRowProps) => {
  const { t } = useTranslation("families");
  const labels = useLabels();
  const yearsIn = useYearsIn()(row);
  const where = [
    labels.date(row.event.dateValue),
    labels.place(row.event.placeId, 2),
  ]
    .filter(Boolean)
    .join(", ");
  const title =
    row.kind === "event"
      ? labels.event(row.event)
      : t(`page.story.${row.kind}`, { name: labels.person(row.personId) });
  return (
    <li
      className={`timeline-row ${TIMELINE_ROW}`}
      data-kind={row.personId ? "context" : undefined}
    >
      <TimelineMark year={year} />
      <span
        className={`${TIMELINE_TEXT} pe-2 ${row.personId ? "text-[0.8125rem]" : ""}`}
      >
        {row.personId ? (
          <MorphLink
            className="text-foreground inline-block no-underline hover:underline"
            id={row.personId}
            section="persons"
            slot={`time:${row.key}`}
          >
            {title}
          </MorphLink>
        ) : (
          <span className="font-medium">{title}</span>
        )}
        {where ? <span className="text-muted-foreground">{where}</span> : null}
        {yearsIn ? (
          <span className="text-muted-foreground text-xs">{yearsIn}</span>
        ) : null}
      </span>
    </li>
  );
};

interface OwnEventProps {
  event: LifeEvent;
  year: number | null;
  edits: RowEdits<EventFields>;
  onOpenDialog: (eventId: string) => void;
}

/** An event of the union as fields. */
const OwnEvent = ({ event, year, edits, onOpenDialog }: OwnEventProps) => {
  const stored = eventFieldsOf(event);
  const fields = edits.of(event.id, stored);
  const state = useRowState(event.id);
  const settled = countChanges(fields, stored) === 0;
  return (
    <EventEditRow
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
      year={year}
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
  const [dialogId, setDialogId] = useState<string | null>(null);
  const gone = useGone("events", (row) => row.familyId === familyId);
  const title = t("page.story.title");
  const isEmpty = story.rows.length === 0 && gone.length === 0;
  const foreign = story.rows.some((row) => row.kind !== "event");
  const years = yearsOnce(
    story.rows.map((row) =>
      editing && row.kind === "event"
        ? yearOf(edits.of(row.event.id, eventFieldsOf(row.event)).date)
        : yearOfEvent(row.event)
    )
  );
  return (
    <RecordSection title={title}>
      {isEmpty && !editing ? (
        <p className="text-muted-foreground m-0 text-sm leading-7 text-pretty">
          {t("page.story.empty")}
        </p>
      ) : (
        <Timeline>
          {isEmpty ? null : (
            <TimelineList label={title}>
              {story.rows.map((row, index) =>
                editing && row.kind === "event" ? (
                  <OwnEvent
                    edits={edits}
                    event={row.event}
                    key={row.key}
                    onOpenDialog={setDialogId}
                    year={years[index] ?? null}
                  />
                ) : (
                  <TimeRow
                    key={row.key}
                    row={row}
                    year={years[index] ?? null}
                  />
                )
              )}
              {gone.map(({ row, restore }) => (
                <TimelineGone key={row.id} restore={restore}>
                  {[labels.event(row), labels.date(row.dateValue, "short")]
                    .filter(Boolean)
                    .join(", ")}
                </TimelineGone>
              ))}
            </TimelineList>
          )}
          {editing ? (
            <div className={`flex flex-col gap-3 ${TIMELINE_INDENT}`}>
              <AddEvent
                onAdd={(type) => {
                  void change((tx) => addEvent(tx, { familyId, type }));
                }}
              />
              {foreign ? (
                <p className="text-muted-foreground m-0 text-xs">
                  {t("page.story.foreign")}
                </p>
              ) : null}
            </div>
          ) : null}
        </Timeline>
      )}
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
