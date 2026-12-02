import type { LifeEvent } from "@tilia/core";
import { TriangleAlertIcon } from "lucide-react";
import { useMemo, useState } from "react";

import { EventDialog } from "../../../components/editors/event-dialog";
import { GoneRow } from "../../../components/record-field";
import type { RowState } from "../../../components/record-field";
import { RecordSection, useEditing } from "../../../components/record-page";
import { useTranslation } from "../../../i18n";
import { useLabels } from "../../../lib/labels";
import { useSnapshot } from "../../../state/app";
import { useAgeLabel } from "../detail/age-label";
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
import type { TimelineAge, TimelineRow } from "../timeline";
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
  | { kind: "vital"; key: string; type: VitalType; age: TimelineAge | null }
  | { kind: "own"; key: string; event: LifeEvent; age: TimelineAge | null }
  | { kind: "read"; key: string; row: TimelineRow };

interface EditListProps extends DraftProps {
  label: string;
  entries: readonly Entry[];
  stored: PersonDraft;
  openId: string | null;
  onToggle: (eventId: string) => void;
  onOpenDialog: (eventId: string) => void;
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
}: EditListProps) => {
  const { t } = useTranslation("persons");
  const labels = useLabels();
  const ageLabel = useAgeLabel();
  const renderVital = (entry: Extract<Entry, { kind: "vital" }>) => {
    const vital = draft.vitals[entry.type];
    const before = stored.vitals[entry.type];
    const setVital = (next: VitalDraft) => {
      patch({ vitals: { ...draft.vitals, [entry.type]: next } });
    };
    if (isVitalEmpty(vital) && !isVitalEmpty(before)) {
      return (
        <GoneRow
          key={entry.key}
          restore={() => {
            setVital(before);
          }}
        >
          {t(`domain:eventType.${entry.type}`)}
        </GoneRow>
      );
    }
    let state: RowState;
    if (!sameFields(vital, before)) {
      state = before.eventId ? "changed" : "new";
    }
    return (
      <EventEditRow
        aside={entry.age ? ageLabel(entry.age) : ""}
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
        }}
        settled={state === undefined}
        state={state}
      />
    );
  };
  const renderOwn = (entry: Extract<Entry, { kind: "own" }>) => {
    const { event } = entry;
    if (draft.removedEvents.includes(event.id)) {
      return (
        <GoneRow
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
        </GoneRow>
      );
    }
    const before = eventFieldsOf(event);
    const fields = draft.eventEdits[event.id] ?? before;
    const settled = sameFields(fields, before);
    return (
      <EventEditRow
        aside={entry.age ? ageLabel(entry.age) : ""}
        eventId={event.id}
        fields={fields}
        key={entry.key}
        omit={UNION_TYPES}
        onChange={(next) => {
          patch({ eventEdits: { ...draft.eventEdits, [event.id]: next } });
        }}
        onOpenDialog={onOpenDialog}
        onRemove={() => {
          patch({ removedEvents: [...draft.removedEvents, event.id] });
        }}
        settled={settled}
        state={settled ? undefined : "changed"}
      />
    );
  };
  const renderEntry = (entry: Entry) => {
    if (entry.kind === "vital") {
      return renderVital(entry);
    }
    if (entry.kind === "own") {
      return renderOwn(entry);
    }
    return entry.row.kind === "event" ? (
      <EventRowView
        foreign
        key={entry.key}
        onToggle={onToggle}
        open={openId === entry.row.event.id}
        row={entry.row}
      />
    ) : (
      <DerivedRowView foreign key={entry.key} row={entry.row} />
    );
  };
  return (
    <ol aria-label={label} className="m-0 -mx-2 flex list-none flex-col p-0">
      {entries.map(renderEntry)}
    </ol>
  );
};

interface ReadListProps {
  label: string;
  rows: readonly TimelineRow[];
  openId: string | null;
  onToggle: (eventId: string) => void;
}

const ReadList = ({ label, rows, openId, onToggle }: ReadListProps) => (
  <ol aria-label={label} className="m-0 -mx-2 flex list-none flex-col p-0">
    {rows.map((row) =>
      row.kind === "event" ? (
        <EventRowView
          key={row.key}
          onToggle={onToggle}
          open={openId === row.event.id}
          row={row}
        />
      ) : (
        <DerivedRowView key={row.key} row={row} />
      )
    )}
  </ol>
);

interface PersonTimelineProps extends DraftProps {
  personId: string;
  stored: PersonDraft;
}

/**
 * The life of the person in order. Reading: a row unfolds to its people,
 * place and sources. Editing: the person's own events are fields in the
 * same rows; events of a union and of relatives stay text, because they
 * are changed on their own pages.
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
    <h3 className="text-muted-foreground m-0 pt-2 text-sm font-medium">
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
        ) : null}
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
      return { age: row.age, key: row.key, kind: "vital", type };
    }
    if (row.kind === "event" && own.has(row.event.id)) {
      return { age: row.age, event: row.event, key: row.key, kind: "own" };
    }
    return { key: row.key, kind: "read", row };
  };
  const missing = (type: VitalType): Entry[] =>
    draft.vitals[type].eventId
      ? []
      : [{ age: null, key: `vital:${type}`, kind: "vital", type }];
  const dated = [
    ...missing("birth"),
    ...timeline.dated.map(entryOf),
    ...missing("death"),
  ];
  const undated = timeline.undated.map(entryOf);
  const foreign = [...dated, ...undated].some((entry) => entry.kind === "read");
  const lists = { draft, onOpenDialog: setDialogId, patch, stored };
  return (
    <RecordSection title={title}>
      <EditList
        {...lists}
        entries={dated}
        label={title}
        onToggle={toggle}
        openId={openId}
      />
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
        <ol className="m-0 -mx-2 flex list-none flex-col p-0">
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
        </ol>
      ) : null}
      {diesBeforeBirth(draft) ? (
        <p className="text-warning m-0 flex items-center gap-2 text-xs">
          <TriangleAlertIcon aria-hidden="true" className="size-3.5 shrink-0" />
          {t("edit.vitals.deathBeforeBirth")}
        </p>
      ) : null}
      <AddEvent
        onAdd={(type) => {
          patch({ addedEvents: [...draft.addedEvents, newEvent(type)] });
        }}
        suggestions={suggestions}
      />
      {foreign ? (
        <p className="text-muted-foreground m-0 text-xs">
          {t("timeline.foreign")}
        </p>
      ) : null}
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
