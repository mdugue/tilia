import { yearOf } from "@tilia/core";
import type { EventType, LifeEvent } from "@tilia/core";
import { TriangleAlertIcon } from "lucide-react";
import { useMemo, useState } from "react";

import { EventDialog } from "../../../components/editors/event-dialog";
import type { RowState } from "../../../components/record-field";
import { RecordSection, useEditing } from "../../../components/record-page";
import {
  Timeline,
  TIMELINE_INDENT,
  TimelineGone,
  TimelineList,
  yearsOnce,
} from "../../../components/timeline";
import { useTranslation } from "../../../i18n";
import { yearOfEvent } from "../../../lib/event-year";
import { useLabels } from "../../../lib/labels";
import { useSnapshot } from "../../../state/app";
import { DerivedRowView, EventRowView } from "../detail/timeline-row";
import {
  diesBeforeBirth,
  eventFieldsOf,
  isVitalEmpty,
  newEvent,
  otherEventsOf,
  suggestedEventTypes,
  VITAL_TYPES,
} from "../edit/draft";
import type {
  EventFields,
  PersonDraft,
  VitalDraft,
  VitalType,
} from "../edit/draft";
import { AddEvent, UNION_TYPES } from "../edit/events-section";
import { buildTimeline } from "../timeline";
import type { TimelineRow } from "../timeline";
import { EventEditRow } from "./event-row";
import type { DraftProps } from "./kin";

const sameFields = (a: object, b: object): boolean =>
  JSON.stringify(a) === JSON.stringify(b);

const vitalFields = (type: VitalType, vital: VitalDraft): EventFields => ({
  cause: vital.cause,
  customLabel: "",
  date: vital.date,
  description: vital.description,
  placeId: vital.placeId,
  type,
  value: "",
});

const clearedVital = (vital: VitalDraft): VitalDraft => ({
  ...vital,
  cause: "",
  date: null,
  description: "",
  placeId: null,
});

type Entry =
  | { kind: "vital"; key: string; type: VitalType }
  | { kind: "own"; key: string; event: LifeEvent }
  | { kind: "read"; key: string; row: TimelineRow };

const isVitalType = (type: EventType): type is VitalType =>
  VITAL_TYPES.some((vital) => vital === type);

interface EditListProps extends DraftProps {
  label: string;
  entries: readonly Entry[];
  stored: PersonDraft;
  openId: string | null;
  onToggle: (eventId: string) => void;
  onOpenDialog: (eventId: string) => void;
  /** Takes an empty birth or death row off the page again. */
  onDismiss: (type: VitalType) => void;
}

/** The timeline while editing: own events are fields, the rest steps back. */
const EditList = ({
  label,
  entries,
  draft,
  patch,
  stored,
  openId,
  onToggle,
  onOpenDialog,
  onDismiss,
}: EditListProps) => {
  const { t } = useTranslation("persons");
  const labels = useLabels();
  const fieldsOf = (event: LifeEvent): EventFields =>
    draft.eventEdits[event.id] ?? eventFieldsOf(event);
  const years = yearsOnce(
    entries.map((entry) => {
      if (entry.kind === "vital") {
        return yearOf(draft.vitals[entry.type].date);
      }
      return entry.kind === "own"
        ? yearOf(fieldsOf(entry.event).date)
        : yearOfEvent(entry.row.event);
    })
  );
  const renderVital = (
    entry: Extract<Entry, { kind: "vital" }>,
    year: number | null
  ) => {
    const vital = draft.vitals[entry.type];
    const before = stored.vitals[entry.type];
    const setVital = (next: VitalDraft) => {
      patch({ vitals: { ...draft.vitals, [entry.type]: next } });
    };
    if (isVitalEmpty(vital) && !isVitalEmpty(before)) {
      return (
        <TimelineGone
          key={entry.key}
          restore={() => {
            setVital(before);
          }}
        >
          {t(`domain:eventType.${entry.type}`)}
        </TimelineGone>
      );
    }
    let state: RowState;
    if (!sameFields(vital, before)) {
      state = before.eventId ? "changed" : "new";
    }
    return (
      <EventEditRow
        eventId={vital.eventId}
        fields={vitalFields(entry.type, vital)}
        fixedType
        key={entry.key}
        onChange={(fields) => {
          setVital({
            ...vital,
            cause: fields.cause,
            date: fields.date,
            description: fields.description,
            placeId: fields.placeId,
          });
        }}
        onOpenDialog={onOpenDialog}
        onRemove={() => {
          setVital(clearedVital(vital));
          onDismiss(entry.type);
        }}
        settled={state === undefined}
        state={state}
        year={year}
      />
    );
  };
  const renderOwn = (
    entry: Extract<Entry, { kind: "own" }>,
    year: number | null
  ) => {
    const { event } = entry;
    if (draft.removedEvents.includes(event.id)) {
      return (
        <TimelineGone
          key={entry.key}
          restore={() => {
            patch({
              removedEvents: draft.removedEvents.filter(
                (id) => id !== event.id
              ),
            });
          }}
        >
          {[labels.event(event), labels.date(event.dateValue, "short")]
            .filter(Boolean)
            .join(", ")}
        </TimelineGone>
      );
    }
    const before = eventFieldsOf(event);
    const fields = fieldsOf(event);
    const settled = sameFields(fields, before);
    return (
      <EventEditRow
        eventId={event.id}
        fields={fields}
        key={entry.key}
        omit={UNION_TYPES}
        onChange={(next) => {
          // Fields that read as the event does are no edit: the row is the
          // event's again, also after the dialog has written to it.
          const others = Object.entries(draft.eventEdits).filter(
            ([id]) => id !== event.id
          );
          patch({
            eventEdits: Object.fromEntries(
              sameFields(next, before) ? others : [...others, [event.id, next]]
            ),
          });
        }}
        onOpenDialog={onOpenDialog}
        onRemove={() => {
          patch({ removedEvents: [...draft.removedEvents, event.id] });
        }}
        settled={settled}
        state={settled ? undefined : "changed"}
        year={year}
      />
    );
  };
  const renderEntry = (entry: Entry, index: number) => {
    const year = years[index] ?? null;
    if (entry.kind === "vital") {
      return renderVital(entry, year);
    }
    if (entry.kind === "own") {
      return renderOwn(entry, year);
    }
    return entry.row.kind === "event" ? (
      <EventRowView
        foreign
        key={entry.key}
        onToggle={onToggle}
        open={openId === entry.row.event.id}
        row={entry.row}
        year={year}
      />
    ) : (
      <DerivedRowView key={entry.key} row={entry.row} year={year} />
    );
  };
  return <TimelineList label={label}>{entries.map(renderEntry)}</TimelineList>;
};

interface ReadListProps {
  label: string;
  rows: readonly TimelineRow[];
  openId: string | null;
  onToggle: (eventId: string) => void;
}

const ReadList = ({ label, rows, openId, onToggle }: ReadListProps) => {
  const years = yearsOnce(rows.map((row) => yearOfEvent(row.event)));
  return (
    <TimelineList label={label}>
      {rows.map((row, index) =>
        row.kind === "event" ? (
          <EventRowView
            key={row.key}
            onToggle={onToggle}
            open={openId === row.event.id}
            row={row}
            year={years[index] ?? null}
          />
        ) : (
          <DerivedRowView key={row.key} row={row} year={years[index] ?? null} />
        )
      )}
    </TimelineList>
  );
};

interface PersonTimelineProps extends DraftProps {
  personId: string;
  stored: PersonDraft;
}

/**
 * The life of the person in order, along a line. Reading: a row unfolds to
 * its people, place and sources. Editing: the person's own events are
 * fields in the same rows; events of a union and of relatives stay text,
 * because they are changed on their own pages. A birth or death that is
 * not known yet is offered among the suggestions, not as an empty row.
 */
export const PersonTimeline = ({
  personId,
  draft,
  patch,
  stored,
}: PersonTimelineProps) => {
  const { t } = useTranslation("persons");
  const editing = useEditing();
  const snapshot = useSnapshot();
  const [openId, setOpenId] = useState<string | null>(null);
  const [dialogId, setDialogId] = useState<string | null>(null);
  const [asked, setAsked] = useState<readonly VitalType[]>([]);
  if (!editing && asked.length > 0) {
    // The page stays mounted: what was asked for belongs to one edit.
    setAsked([]);
  }
  const timeline = useMemo(
    () => buildTimeline(snapshot, personId),
    [snapshot, personId]
  );
  const own = useMemo(
    () => new Set(otherEventsOf(snapshot, personId).map((event) => event.id)),
    [snapshot, personId]
  );
  const suggestions = useMemo(
    () => (editing ? suggestedEventTypes(snapshot, personId, draft) : []),
    [editing, snapshot, personId, draft]
  );
  const toggle = (eventId: string) => {
    setOpenId((current) => (current === eventId ? null : eventId));
  };
  const title = t("timeline.title");
  const undatedTitle = (
    <h3
      className={`text-muted-foreground m-0 pt-2 text-sm font-medium ${TIMELINE_INDENT}`}
    >
      {t("timeline.undated")}
    </h3>
  );

  if (!editing) {
    const isEmpty =
      timeline.dated.length === 0 && timeline.undated.length === 0;
    return (
      <RecordSection title={title}>
        {isEmpty ? (
          <p className="text-muted-foreground m-0 text-sm leading-7 text-pretty">
            {t("timeline.empty")}
          </p>
        ) : (
          <Timeline>
            {timeline.dated.length > 0 ? (
              <ReadList
                label={title}
                onToggle={toggle}
                openId={openId}
                rows={timeline.dated}
              />
            ) : null}
            {timeline.undated.length > 0 ? (
              <>
                {undatedTitle}
                <ReadList
                  label={t("timeline.undated")}
                  onToggle={toggle}
                  openId={openId}
                  rows={timeline.undated}
                />
              </>
            ) : null}
          </Timeline>
        )}
      </RecordSection>
    );
  }

  const vitalOf = new Map(
    VITAL_TYPES.flatMap((type) => {
      const { eventId } = draft.vitals[type];
      return eventId ? [[eventId, type] as const] : [];
    })
  );
  const entryOf = (row: TimelineRow): Entry => {
    const type = row.kind === "event" ? vitalOf.get(row.event.id) : undefined;
    if (type) {
      return { key: row.key, kind: "vital", type };
    }
    if (row.kind === "event" && own.has(row.event.id)) {
      return { event: row.event, key: row.key, kind: "own" };
    }
    return { key: row.key, kind: "read", row };
  };
  /** A birth or death without a stored event: no row, typed in, or offered. */
  const pending = (type: VitalType): "none" | "row" | "offer" => {
    const vital = draft.vitals[type];
    if (vital.eventId) {
      return "none";
    }
    if (asked.includes(type) || !isVitalEmpty(vital)) {
      return "row";
    }
    return type === "death" && draft.living === "living" ? "none" : "offer";
  };
  const missing = (type: VitalType): Entry[] =>
    pending(type) === "row"
      ? [{ key: `vital:${type}`, kind: "vital", type }]
      : [];
  const dated = [
    ...missing("birth"),
    ...timeline.dated.map(entryOf),
    ...missing("death"),
  ];
  const undated = timeline.undated.map(entryOf);
  const foreign = [...dated, ...undated].some((entry) => entry.kind === "read");
  const lists = {
    draft,
    onDismiss: (type: VitalType) => {
      setAsked((current) => current.filter((entry) => entry !== type));
    },
    onOpenDialog: setDialogId,
    patch,
    stored,
  };
  const add = (type: EventType) => {
    if (isVitalType(type) && pending(type) !== "none") {
      setAsked((current) => [...current, type]);
      return;
    }
    patch({ addedEvents: [...draft.addedEvents, newEvent(type)] });
  };
  return (
    <RecordSection title={title}>
      <Timeline>
        {dated.length > 0 ? (
          <EditList
            {...lists}
            entries={dated}
            label={title}
            onToggle={toggle}
            openId={openId}
          />
        ) : null}
        {undated.length > 0 ? (
          <>
            {undatedTitle}
            <EditList
              {...lists}
              entries={undated}
              label={t("timeline.undated")}
              onToggle={toggle}
              openId={openId}
            />
          </>
        ) : null}
        {draft.addedEvents.length > 0 ? (
          <TimelineList>
            {draft.addedEvents.map((added) => (
              <EventEditRow
                eventId={null}
                fields={added}
                key={added.key}
                omit={UNION_TYPES}
                onChange={(fields) => {
                  patch({
                    addedEvents: draft.addedEvents.map((entry) =>
                      entry.key === added.key
                        ? { ...fields, key: entry.key }
                        : entry
                    ),
                  });
                }}
                onOpenDialog={setDialogId}
                onRemove={() => {
                  patch({
                    addedEvents: draft.addedEvents.filter(
                      (entry) => entry.key !== added.key
                    ),
                  });
                }}
                settled={false}
                state="new"
              />
            ))}
          </TimelineList>
        ) : null}
        <div className={`flex flex-col gap-3 ${TIMELINE_INDENT}`}>
          {diesBeforeBirth(draft) ? (
            <p className="text-warning m-0 flex items-center gap-2 text-xs">
              <TriangleAlertIcon
                aria-hidden="true"
                className="size-3.5 shrink-0"
              />
              {t("edit.vitals.deathBeforeBirth")}
            </p>
          ) : null}
          <AddEvent
            onAdd={add}
            suggestions={[
              ...VITAL_TYPES.filter((type) => pending(type) === "offer"),
              ...suggestions,
            ]}
          />
          {foreign ? (
            <p className="text-muted-foreground m-0 text-xs">
              {t("timeline.foreign")}
            </p>
          ) : null}
        </div>
      </Timeline>
      <EventDialog
        eventId={dialogId ?? undefined}
        onOpenChange={(open) => {
          if (!open) {
            setDialogId(null);
          }
        }}
        open={dialogId !== null}
      />
    </RecordSection>
  );
};
