import {
  Menu,
  MenuContent,
  MenuItem,
  MenuSeparator,
  MenuTrigger,
} from "@ui-sdk/react/menu";
import { deleteEvent, updateEvent, yearOf } from "@urahn/core";
import type {
  EventType,
  FamilyType,
  LifeEvent,
  TreeSnapshot,
} from "@urahn/core";
import { EllipsisIcon, TextIcon, Trash2Icon, UserPlusIcon } from "lucide-react";
import { useState } from "react";
import type { ReactNode } from "react";

import { DateField } from "../../../components/date-field";
import { countChanges } from "../../../components/edit-page";
import {
  hasCauseField,
  hasValueField,
  VALUE_LABELS,
} from "../../../components/editors/event-draft";
import {
  EventPeopleEdit,
  useAddWord,
} from "../../../components/editors/event-people";
import { EventTypeSelect } from "../../../components/editors/event-type-select";
import { useClaimEvidence } from "../../../components/panels/evidence";
import { PlacePicker } from "../../../components/pickers";
import {
  EDIT_ROW_SHORT,
  LabelledContext,
  TextValue,
  useRowState,
} from "../../../components/record-field";
import type { RowState } from "../../../components/record-field";
import type { RowEdits, RowKind } from "../../../components/row-edits";
import {
  TIMELINE_CONTROLS,
  TIMELINE_INDENT,
  TimelineMark,
} from "../../../components/timeline";
import { useTranslation } from "../../../i18n";
import { KeyTip } from "../../../keys/key-tip";
import { eventTitle, familyTypeOfEvent, useLabels } from "../../../lib/labels";
import { change } from "../../../lib/run";
import { useSnapshot } from "../../../state/app";
import { eventFieldsOf, eventPatch, isUnnamed } from "../edit/draft";
import type { EventFields } from "../edit/draft";

/**
 * Events as rows edited in place, on every page that shows them as fields
 * (ADR 014): the fields wait in the page's draft and are written on Save.
 */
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

export const useEventName = (
  familyType?: FamilyType
): ((fields: EventFields, isNegated?: boolean) => string) => {
  const { t } = useTranslation("persons");
  return (fields, isNegated = false) =>
    eventTitle(
      {
        customLabel: fields.customLabel.trim() || null,
        isNegated,
        type: fields.type,
      },
      t,
      familyType
    );
};

type Extra = "description" | "cause";

interface EventEditRowProps {
  fields: EventFields;
  /** The event in the tree; `null` while it only exists as typed fields. */
  eventId: string | null;
  onChange: (fields: EventFields) => void;
  /** The type is given (birth, death): it reads as text. */
  fixedType?: boolean;
  /** Added in this draft. */
  fresh?: boolean;
  /**
   * The partner who shares the event (a marriage in a person's life): the
   * row says so, since a change holds for both.
   */
  sharedWith?: string | null;
  /** The types of a union instead of those of a person. */
  family?: boolean;
  /** The kind of that union, whose words some types take (D-113). */
  familyType?: FamilyType;
  omit?: readonly EventType[];
  /**
   * The year before the row. Left out, it follows the date in the row; a
   * list passes `null` where the row above already carries the year.
   */
  year?: number | null;
  state: RowState;
  onRemove: () => void;
  /**
   * Makes the event of a row that only exists as typed fields (a new birth
   * or death) a real one of the draft, so it can be cited and take people
   * before Save, as every other new event can.
   */
  onMakeReal?: () => Promise<void>;
}

interface RowMenuProps {
  name: string;
  /** Whether the event can take people: a stored one, or one made on demand. */
  takesPeople: boolean;
  addWord: string;
  description: boolean;
  /** The word for "add a cause", or `null` where none is offered. */
  cause: string | null;
  onAdd: (what: Extra | "people") => void;
  onRemove: () => void;
}

/** The one menu of an event row: what can still be added, then removal. */
const RowMenu = ({
  name,
  takesPeople,
  addWord,
  description,
  cause,
  onAdd,
  onRemove,
}: RowMenuProps) => {
  const { t } = useTranslation("persons");
  const items: {
    key: Extra | "people";
    icon: ReactNode;
    word: string;
  }[] = [];
  if (takesPeople) {
    items.push({
      icon: <UserPlusIcon aria-hidden="true" />,
      key: "people",
      word: addWord,
    });
  }
  if (description) {
    items.push({
      icon: <TextIcon aria-hidden="true" />,
      key: "description",
      word: t("edit.events.addDescription"),
    });
  }
  if (cause !== null) {
    items.push({
      icon: <TextIcon aria-hidden="true" />,
      key: "cause",
      word: cause,
    });
  }
  return (
    <Menu>
      <KeyTip iconOnly label={t("edit.events.details", { event: name })}>
        <MenuTrigger
          aria-label={t("edit.events.details", { event: name })}
          data-variant="ghost"
        >
          <EllipsisIcon aria-hidden="true" />
        </MenuTrigger>
      </KeyTip>
      <MenuContent>
        {items.map((item) => (
          <MenuItem
            key={item.key}
            onSelect={() => {
              onAdd(item.key);
            }}
            value={item.key}
          >
            {item.icon}
            {item.word}
          </MenuItem>
        ))}
        <MenuSeparator />
        <MenuItem onSelect={onRemove} value="remove">
          <Trash2Icon aria-hidden="true" className="text-destructive" />
          <span className="text-destructive">
            {t("edit.events.remove", { event: name })}
          </span>
        </MenuItem>
      </MenuContent>
    </Menu>
  );
};

/**
 * What an event holds besides kind, date and place, under the row in its
 * columns (D-102): the label under the kind, the value as wide as date and
 * place together.
 */
const EventFact = ({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) => (
  <div className={EDIT_ROW_SHORT}>
    <dt className="record-label text-muted-foreground">{label}</dt>
    <dd className="m-0 min-w-0">
      <LabelledContext value>{children}</LabelledContext>
    </dd>
  </div>
);

const EventFacts = ({ children }: { children: ReactNode }) => (
  <dl className="m-0 flex flex-col gap-1">{children}</dl>
);

interface FactsProps {
  fields: EventFields;
  patch: (changes: Partial<EventFields>) => void;
}

/** What a custom event is called and the value some types carry. */
const ValueFacts = ({ fields, patch }: FactsProps) => {
  const { t } = useTranslation("persons");
  const valueKey = VALUE_LABELS.has(fields.type) ? fields.type : "generic";
  const facts = [
    fields.type === "custom" ? (
      <EventFact key="label" label={t("eventEditor.customLabel")}>
        <TextValue
          label={t("eventEditor.customLabel")}
          onChange={(customLabel) => {
            patch({ customLabel });
          }}
          placeholder={t("eventEditor.customLabelPlaceholder")}
          value={fields.customLabel}
        />
      </EventFact>
    ) : null,
    hasValueField(fields) ? (
      <EventFact key="value" label={t(`eventEditor.value.${valueKey}`)}>
        <TextValue
          label={t(`eventEditor.value.${valueKey}`)}
          onChange={(value) => {
            patch({ value });
          }}
          value={fields.value}
        />
      </EventFact>
    ) : null,
  ].filter(Boolean);
  return facts.length > 0 ? <EventFacts>{facts}</EventFacts> : null;
};

/** Description and cause, each once it holds something or was asked for. */
const NoteFacts = ({
  fields,
  patch,
  shows,
}: FactsProps & { shows: (extra: Extra) => boolean }) => {
  const { t } = useTranslation("persons");
  const causeKey = fields.type === "death" ? "death" : "generic";
  const notes = [
    shows("description") ? (
      <EventFact key="description" label={t("eventEditor.description")}>
        <TextValue
          label={t("eventEditor.description")}
          multiline
          onChange={(description) => {
            patch({ description });
          }}
          value={fields.description}
        />
      </EventFact>
    ) : null,
    shows("cause") ? (
      <EventFact key="cause" label={t(`eventEditor.cause.${causeKey}`)}>
        <TextValue
          label={t(`eventEditor.cause.${causeKey}`)}
          onChange={(cause) => {
            patch({ cause });
          }}
          value={fields.cause}
        />
      </EventFact>
    ) : null,
  ].filter(Boolean);
  return notes.length > 0 ? <EventFacts>{notes}</EventFacts> : null;
};

/*
 * An event row's columns while editing (D-102): year, line, kind, date,
 * place, the citation column, one button. What the row holds besides
 * stands under it from the kind on, in the same columns (`EDIT_ROW`).
 * Where the page is narrow, the three fields wrap in one column.
 */
const EVENT_ROW =
  "grid min-w-0 grid-cols-[var(--timeline-year)_var(--timeline-rail)_minmax(0,1fr)_var(--row-evidence)_var(--row-end)] items-start";

const EVENT_FIELDS = `${TIMELINE_CONTROLS} flex-wrap gap-x-(--row-gap) gap-y-1 py-1 pe-(--row-gap) @2xl:grid @2xl:grid-cols-[var(--row-type)_var(--row-date)_minmax(0,1fr)]`;

/** A cell at the end of an event row, on the line of its point. */
const EVENT_END = `${TIMELINE_CONTROLS} justify-center py-1`;

interface MainFieldsProps {
  fields: EventFields;
  name: string;
  fixedType: boolean;
  family: boolean;
  familyType?: FamilyType;
  omit?: readonly EventType[];
  patch: (changes: Partial<EventFields>) => void;
}

/** What happened, when and where: the row's own columns. */
const MainFields = ({
  fields,
  name,
  fixedType,
  family,
  familyType,
  omit,
  patch,
}: MainFieldsProps) => {
  const { t } = useTranslation("persons");
  return (
    <span className={EVENT_FIELDS}>
      {fixedType ? (
        <span className="flex min-h-(--urahn-control-height) items-center text-sm font-medium @max-2xl:basis-full">
          {name}
        </span>
      ) : (
        <span className="min-w-0 @max-2xl:flex-[1_1_7rem]">
          <EventTypeSelect
            family={family}
            familyType={familyType}
            omit={omit}
            onChange={(type) => {
              patch({ type });
            }}
            value={fields.type}
          />
        </span>
      )}
      <span className="min-w-0 @max-2xl:flex-[1_1_9.5rem]">
        <DateField
          className="w-full"
          label={t("domain:date.label")}
          onChange={(date) => {
            patch({ date });
          }}
          value={fields.date}
          variant="inline"
        />
      </span>
      <span className="min-w-0 @max-2xl:basis-full">
        <PlacePicker
          label={t("eventEditor.place")}
          onChange={(placeId) => {
            patch({ placeId });
          }}
          placeholder={t("eventEditor.placePlaceholder")}
          value={fields.placeId}
        />
      </span>
    </span>
  );
};

/**
 * An event as fields, in the columns and the order it is read in: what
 * happened, when and where. Everything else the event holds stands under
 * it, always in the same order (value, people, description, cause,
 * sources), and only once it holds something: the one menu at the end of
 * the row adds what is still missing and removes the event (ADR 014).
 */
export const EventEditRow = ({
  fields,
  fixedType = false,
  fresh = false,
  sharedWith = null,
  family = false,
  familyType,
  omit,
  year,
  state,
  eventId,
  onChange,
  onRemove,
  onMakeReal,
}: EventEditRowProps) => {
  const { t } = useTranslation("persons");
  const labels = useLabels();
  // Its title says that it did not happen, which a list of types cannot.
  const isNegated = useSnapshot().events.get(eventId ?? "")?.isNegated ?? false;
  const name = useEventName(familyType)(fields, isNegated);
  const addWord = useAddWord()(fields.type);
  const [asked, setAsked] = useState<readonly Extra[]>([]);
  const [picking, setPicking] = useState(false);
  const evidence = useClaimEvidence(
    eventId === null ? null : { id: eventId, kind: "event" },
    name,
    onMakeReal
  );
  const patch = (changes: Partial<EventFields>) => {
    onChange({ ...fields, ...changes });
  };
  const shows = (extra: Extra) => asked.includes(extra) || fields[extra] !== "";
  const causeKey = fields.type === "death" ? "death" : "generic";
  const causeOffered =
    hasCauseField({ cause: "", type: fields.type }) && !shows("cause");
  // A birth or death only typed so far becomes an event of the draft first.
  const pickPeople = async () => {
    if (eventId === null) {
      await onMakeReal?.();
    }
    setPicking(true);
  };
  const add = (what: Extra | "people") => {
    if (what === "people") {
      void pickPeople();
    } else {
      setAsked((current) => [...current, what]);
    }
  };
  const takesPeople = eventId !== null || onMakeReal !== undefined;
  return (
    <li
      aria-label={name}
      className="timeline-row flex flex-col"
      data-row={state}
    >
      <div className={EVENT_ROW} data-quiet-labels="">
        <TimelineMark year={year === undefined ? yearOf(fields.date) : year} />
        <MainFields
          family={family}
          familyType={familyType}
          fields={fields}
          fixedType={fixedType || isNegated}
          name={name}
          omit={omit}
          patch={patch}
        />
        <span className={EVENT_END}>{evidence.mark}</span>
        <span className={EVENT_END}>
          <RowMenu
            addWord={addWord}
            cause={causeOffered ? t(`edit.events.addCause.${causeKey}`) : null}
            description={!shows("description")}
            name={name}
            onAdd={add}
            onRemove={onRemove}
            takesPeople={takesPeople}
          />
        </span>
      </div>
      <div
        className={`flex flex-col gap-1 empty:hidden ${TIMELINE_INDENT} [&:not(:empty)]:pb-3`}
      >
        {sharedWith ? (
          <p className="text-muted-foreground m-0 text-xs">
            {t("edit.events.shared", {
              name: labels.person(sharedWith, "short"),
            })}
          </p>
        ) : null}
        <ValueFacts fields={fields} patch={patch} />
        {eventId === null ? null : (
          <EventPeopleEdit
            eventId={eventId}
            onPickingChange={setPicking}
            picking={picking}
            type={fields.type}
          />
        )}
        <NoteFacts fields={fields} patch={patch} shows={shows} />
        {evidence.panel}
        {takesPeople || fresh ? null : (
          <p className="text-muted-foreground m-0 text-xs">
            {t("edit.events.afterSave")}
          </p>
        )}
      </div>
    </li>
  );
};

interface UnionEventRowProps {
  event: LifeEvent;
  /** Left out, the year follows the date in the row. */
  year?: number | null;
  edits: RowEdits<EventFields>;
  /** Types the row does not offer, unless it has one of them. */
  omit?: readonly EventType[];
  /** In a partner's life: the other partner, since a change holds for both. */
  sharedWith?: string | null;
}

/**
 * A stored event of a union as fields, the same row on the family's page
 * and in each partner's life (ADR 014).
 */
export const UnionEventRow = ({
  event,
  year,
  edits,
  omit,
  sharedWith = null,
}: UnionEventRowProps) => {
  const snapshot = useSnapshot();
  const stored = eventFieldsOf(event);
  const fields = edits.of(event.id, stored);
  const state = useRowState(event.id);
  const settled = countChanges(fields, stored) === 0;
  return (
    <EventEditRow
      eventId={event.id}
      family
      familyType={familyTypeOfEvent(snapshot, event)}
      fields={fields}
      omit={omit}
      fresh={state === "new"}
      onChange={(next) => {
        edits.patch(event.id, stored, next);
      }}
      onRemove={() => {
        void change((tx) => {
          deleteEvent(tx, event.id);
        });
      }}
      sharedWith={sharedWith}
      state={state ?? (settled ? undefined : "changed")}
      year={year}
    />
  );
};

/**
 * Whether one of a union's events that this draft added or changed is of
 * the own kind and still has no name: such a page is not saved.
 */
export const hasUnnamedUnionEvent = (
  events: readonly LifeEvent[],
  edits: RowEdits<EventFields>,
  stored: TreeSnapshot
): boolean =>
  events.some((event) => {
    const before = eventFieldsOf(event);
    const fields = edits.of(event.id, before);
    const touched =
      !stored.events.has(event.id) || countChanges(fields, before) > 0;
    return touched && isUnnamed(fields);
  });
