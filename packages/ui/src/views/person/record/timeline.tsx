import {
  addEvent,
  deleteEvent,
  partnersOf,
  unionStartOf,
  yearOf,
} from "@urahn/core";
import type { EventType, FamilyType, LifeEvent } from "@urahn/core";
import { TriangleAlertIcon } from "lucide-react";
import { useMemo, useState } from "react";
import type { ReactNode } from "react";

import { sameValue } from "../../../components/edit-page";
import { UNION_TYPES } from "../../../components/editors/event-draft";
import { useGone } from "../../../components/record-field";
import type { RowState } from "../../../components/record-field";
import { RecordSection, useEditing } from "../../../components/record-page";
import type { RowEdits } from "../../../components/row-edits";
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
import { change } from "../../../lib/run";
import { useSnapshot, useStoredSnapshot } from "../../../state/app";
import {
  LifePath,
  stopsByEvent,
  useJourney,
  usePlaceVisits,
} from "../detail/life-path";
import { DerivedRowView, EventRowView } from "../detail/timeline-row";
import type { RowStop } from "../detail/timeline-row";
import {
  addVitalEvent,
  clearedVital,
  diesBeforeBirth,
  eventFieldsOf,
  isVitalEmpty,
  otherEventsOf,
  removesVital,
  suggestedEventTypes,
  VITAL_TYPES,
} from "../edit/draft";
import type {
  EventFields,
  PersonDraft,
  VitalDraft,
  VitalType,
} from "../edit/draft";
import { AddEvent } from "../edit/events-section";
import type { UnionChoice } from "../edit/events-section";
import { buildTimeline } from "../timeline";
import type { TimelineRow } from "../timeline";
import { EventEditRow, UnionEventRow } from "./event-row";
import type { DraftProps } from "./kin";

/** Unions whose wedding may still be missing. */
const MARRYING: ReadonlySet<FamilyType> = new Set(["marriage", "unknown"]);

const vitalFields = (type: VitalType, vital: VitalDraft): EventFields => ({
  cause: vital.cause,
  customLabel: "",
  date: vital.date,
  description: vital.description,
  placeId: vital.placeId,
  type,
  value: "",
});

type Entry =
  | { kind: "vital"; key: string; type: VitalType }
  | { kind: "own"; key: string; event: LifeEvent }
  | { kind: "union"; key: string; event: LifeEvent; partnerId: string | null }
  | { kind: "read"; key: string; row: TimelineRow };

const isVitalType = (type: EventType): type is VitalType =>
  VITAL_TYPES.some((vital) => vital === type);

/** An event of a couple, added to the draft like any other change. */
const addUnion = (familyId: string, type: EventType) => {
  void change((tx) => {
    addEvent(tx, { familyId, type });
  });
};

interface EditListProps extends DraftProps {
  label: string;
  entries: readonly Entry[];
  stored: PersonDraft;
  unions: RowEdits<EventFields>;
  openId: string | null;
  onToggle: (eventId: string) => void;
  /** Takes an empty birth or death row off the page again. */
  onDismiss: (type: VitalType) => void;
  personId: string;
  undated?: { mark: string; hint: string };
}

/** The timeline while editing: own events are fields, the rest steps back. */
const EditList = ({
  label,
  entries,
  draft,
  patch,
  stored,
  unions,
  openId,
  onToggle,
  onDismiss,
  personId,
  undated,
}: EditListProps) => {
  const { t } = useTranslation("persons");
  const labels = useLabels();
  const snapshot = useSnapshot();
  const saved = useStoredSnapshot();
  const fieldsOf = (event: LifeEvent): EventFields =>
    draft.eventEdits[event.id] ?? eventFieldsOf(event);
  const years = yearsOnce(
    entries.map((entry) => {
      if (entry.kind === "vital") {
        return yearOf(draft.vitals[entry.type].date);
      }
      if (entry.kind === "union") {
        return yearOf(
          unions.of(entry.event.id, eventFieldsOf(entry.event)).date
        );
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
    if (removesVital(snapshot, personId, draft, entry.type)) {
      return (
        <TimelineGone
          key={entry.key}
          restore={() => {
            patch({
              removedEvents: draft.removedEvents.filter(
                (id) => id !== vital.eventId
              ),
              vitals: { ...draft.vitals, [entry.type]: before },
            });
          }}
        >
          {t(`domain:eventType.${entry.type}`)}
        </TimelineGone>
      );
    }
    let state: RowState;
    if (!sameValue(vital, before)) {
      state = before.eventId ? "changed" : "new";
    }
    // Typed only so far: to be cited or take people before Save, the row
    // becomes a real event of the draft, holding what was typed.
    const makeReal =
      vital.eventId || isVitalEmpty(vital)
        ? undefined
        : async () => {
            await change((tx) => {
              addVitalEvent(tx, personId, entry.type, vital);
            });
          };
    return (
      <EventEditRow
        eventId={vital.eventId}
        fields={vitalFields(entry.type, vital)}
        fixedType
        key={entry.key}
        onMakeReal={makeReal}
        onChange={(fields) => {
          setVital({
            ...vital,
            cause: fields.cause,
            date: fields.date,
            description: fields.description,
            placeId: fields.placeId,
          });
        }}
        onRemove={() => {
          patch({
            removedEvents: vital.eventId
              ? [...draft.removedEvents, vital.eventId]
              : draft.removedEvents,
            vitals: { ...draft.vitals, [entry.type]: clearedVital(vital) },
          });
          onDismiss(entry.type);
        }}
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
    // Added in this draft: it goes again with the draft, not on Save.
    const isNew = !saved.events.has(event.id);
    let state: RowState;
    if (isNew) {
      state = "new";
    } else if (!sameValue(fields, before)) {
      state = "changed";
    }
    return (
      <EventEditRow
        eventId={event.id}
        fields={fields}
        fresh={isNew}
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
              sameValue(next, before) ? others : [...others, [event.id, next]]
            ),
          });
        }}
        onRemove={() => {
          if (isNew) {
            void change((tx) => {
              deleteEvent(tx, event.id);
            });
            return;
          }
          patch({ removedEvents: [...draft.removedEvents, event.id] });
        }}
        state={state}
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
    if (entry.kind === "union") {
      return (
        <UnionEventRow
          edits={unions}
          event={entry.event}
          key={entry.key}
          sharedWith={entry.partnerId}
          year={year}
        />
      );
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
  return (
    <TimelineList label={label} undated={undated}>
      {entries.map(renderEntry)}
    </TimelineList>
  );
};

interface ReadListProps {
  label: string;
  undated?: { mark: string; hint: string };
  rows: readonly TimelineRow[];
  openId: string | null;
  onToggle: (eventId: string) => void;
  stopOf: (eventId: string) => RowStop | undefined;
}

const ReadList = ({
  label,
  rows,
  openId,
  onToggle,
  stopOf,
  undated,
}: ReadListProps) => {
  const years = yearsOnce(rows.map((row) => yearOfEvent(row.event)));
  return (
    <TimelineList label={label} undated={undated}>
      {rows.map((row, index) =>
        row.kind === "event" ? (
          <EventRowView
            key={row.key}
            onToggle={onToggle}
            open={openId === row.event.id}
            row={row}
            stop={stopOf(row.event.id)}
            year={years[index] ?? null}
          />
        ) : (
          <DerivedRowView key={row.key} row={row} year={years[index] ?? null} />
        )
      )}
    </TimelineList>
  );
};

/**
 * A life to read: its rows, and where the page is wide enough the map
 * beside them, which stays in sight while the rows go by.
 */
const LifeColumns = ({
  map,
  children,
}: {
  map: ReactNode;
  children: ReactNode;
}) => (
  <div className="life-columns" data-map={map ? "" : undefined}>
    <Timeline>{children}</Timeline>
    {map ? <div className="life-map">{map}</div> : null}
  </div>
);

/**
 * The map and the timeline of one life point at each other: a row marks its
 * place, a place its rows, and the journey the row it has come to.
 */
const useLifeMap = (personId: string) => {
  const visits = usePlaceVisits(personId);
  const journey = useJourney(visits);
  const stops = useMemo(() => stopsByEvent(journey), [journey]);
  /** The place pressed on the map; it stays until it is pressed again. */
  const [chosen, setChosen] = useState<string | null>(null);
  /** The place of the row the pointer is on. */
  const [pointed, setPointed] = useState<string | null>(null);
  /** The event the traveller has come to. */
  const [visited, setVisited] = useState<string | null>(null);
  const isNumbered = journey.stops.length > 1;
  const stopOf = (eventId: string): RowStop | undefined => {
    const stop = stops.get(eventId);
    return stop
      ? {
          isMarked: visited ? visited === eventId : chosen === stop.placeId,
          number: isNumbered ? stop.number : undefined,
          onPoint: (here) => {
            setPointed(here ? stop.placeId : null);
          },
        }
      : undefined;
  };
  const map =
    visits.length > 0 ? (
      <LifePath
        journey={journey}
        marked={pointed ?? chosen}
        onMark={setChosen}
        onVisit={setVisited}
        personId={personId}
      />
    ) : null;
  return { map, stopOf };
};

interface PersonTimelineProps extends DraftProps {
  personId: string;
  stored: PersonDraft;
  /** The fields of the events of the person's unions, edited in place. */
  unions: RowEdits<EventFields>;
}

/**
 * The life of the person in order, along a line. Reading: a row unfolds to
 * its people, place and sources. Editing: every event the person is a
 * principal of is fields in the same rows, the events of a union too,
 * which belong to both partners (ADR 014); what the person only attended
 * and what happened to relatives stays text. A birth or death that is
 * not known yet is offered among the suggestions, not as an empty row.
 */
export const PersonTimeline = ({
  personId,
  draft,
  patch,
  stored,
  unions,
}: PersonTimelineProps) => {
  const { t } = useTranslation("persons");
  const labels = useLabels();
  const editing = useEditing();
  const snapshot = useSnapshot();
  const links = useMemo(
    () => partnersOf(snapshot, personId),
    [snapshot, personId]
  );
  const goneUnions = useGone(
    "events",
    (row) =>
      row.familyId !== null &&
      links.some((link) => link.familyId === row.familyId)
  );
  const [openId, setOpenId] = useState<string | null>(null);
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
  const { map, stopOf } = useLifeMap(personId);
  const title = t("timeline.title");
  const undatedMark = {
    hint: t("timeline.undated"),
    mark: t("timeline.undatedMark"),
  };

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
          <LifeColumns map={map}>
            {timeline.dated.length > 0 ? (
              <ReadList
                label={title}
                onToggle={toggle}
                openId={openId}
                stopOf={stopOf}
                rows={timeline.dated}
              />
            ) : null}
            {timeline.undated.length > 0 ? (
              <ReadList
                label={t("timeline.undated")}
                onToggle={toggle}
                openId={openId}
                stopOf={stopOf}
                rows={timeline.undated}
                undated={undatedMark}
              />
            ) : null}
          </LifeColumns>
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
      // The same key as the row before its event existed: citing a new
      // birth makes its event, and the row must stay open meanwhile.
      return { key: `vital:${type}`, kind: "vital", type };
    }
    if (row.kind === "event" && own.has(row.event.id)) {
      return { event: row.event, key: row.key, kind: "own" };
    }
    if (row.kind === "event" && row.familyId && row.role === "principal") {
      return {
        event: row.event,
        key: row.key,
        kind: "union",
        partnerId: row.partnerId,
      };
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
  // A birth or death stays first or last while editing, dated or not: a
  // row typed in keeps its place once it becomes an event of the draft.
  const undatedAll = timeline.undated.map(entryOf);
  const undatedVital = (type: VitalType): Entry[] =>
    undatedAll.filter((entry) => entry.kind === "vital" && entry.type === type);
  const dated = [
    ...missing("birth"),
    ...undatedVital("birth"),
    ...timeline.dated.map(entryOf),
    ...missing("death"),
    ...undatedVital("death"),
  ];
  const undated = undatedAll.filter((entry) => entry.kind !== "vital");
  const foreign = [...dated, ...undated].some((entry) => entry.kind === "read");
  const lists = {
    draft,
    onDismiss: (type: VitalType) => {
      setAsked((current) => current.filter((entry) => entry !== type));
    },
    patch,
    personId,
    stored,
    unions,
  };
  const add = (type: EventType) => {
    if (isVitalType(type) && !draft.vitals[type].eventId) {
      setAsked((current) => [...current, type]);
      // Whoever has a death is no longer living.
      if (type === "death" && draft.living === "living") {
        patch({ living: "deceased" });
      }
      return;
    }
    // A real event in the draft at once, so its people and sources can
    // follow before the page is saved (ADR 014).
    void change((tx) => {
      addEvent(tx, { principalId: personId, type });
    });
  };
  const choices = links.map(({ familyId, partnerId }): UnionChoice => {
    const familyType = snapshot.families.get(familyId)?.type ?? "unknown";
    return {
      familyId,
      familyType,
      // A couple that is not married, or whose start is known, offers no wedding.
      married:
        unionStartOf(snapshot, familyId) !== undefined ||
        !MARRYING.has(familyType),
      partnerId,
    };
  });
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
          <EditList
            {...lists}
            entries={undated}
            label={t("timeline.undated")}
            onToggle={toggle}
            openId={openId}
            undated={undatedMark}
          />
        ) : null}
        {goneUnions.length > 0 ? (
          <TimelineList>
            {goneUnions.map(({ row, restore }) => (
              <TimelineGone key={row.id} restore={restore}>
                {[labels.event(row), labels.date(row.dateValue, "short")]
                  .filter(Boolean)
                  .join(", ")}
              </TimelineGone>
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
            onAddUnion={addUnion}
            suggestions={[
              ...VITAL_TYPES.filter((type) => pending(type) === "offer"),
              ...suggestions,
            ]}
            unions={choices}
          />
          {foreign ? (
            <p className="text-muted-foreground m-0 text-xs">
              {t("timeline.foreign")}
            </p>
          ) : null}
        </div>
      </Timeline>
      {map}
    </RecordSection>
  );
};
