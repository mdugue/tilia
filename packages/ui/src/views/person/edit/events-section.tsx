import type { EventType } from "@tilia/core";
import { Button } from "@ui-sdk/react/button";
import {
  Menu,
  MenuContent,
  MenuGroup,
  MenuGroupLabel,
  MenuItem,
  MenuSeparator,
  MenuTrigger,
} from "@ui-sdk/react/menu";
import {
  ChevronDownIcon,
  PlusIcon,
  Undo2Icon,
  UsersRoundIcon,
  XIcon,
} from "lucide-react";
import { useMemo, useState } from "react";

import { DateField } from "../../../components/date-field";
import { EventDialog } from "../../../components/editors/event-dialog";
import {
  EVENT_TYPE_GROUPS,
  hasCauseField,
  hasValueField,
} from "../../../components/editors/event-draft";
import { EventTypeSelect } from "../../../components/editors/event-type-select";
import { TextField } from "../../../components/editors/form-parts";
import { FormSection } from "../../../components/form-section";
import { PlacePicker } from "../../../components/pickers";
import { useTranslation } from "../../../i18n";
import { useSnapshot } from "../../../state/app";
import {
  eventFieldsOf,
  newEvent,
  otherEventsOf,
  suggestedEventTypes,
} from "./draft";
import type { EventFields } from "./draft";
import type { SectionProps } from "./identity-section";

/** Events of a union are edited with the family, not with one partner. */
const UNION_TYPES: readonly EventType[] = [
  "engagement",
  "marriage_banns",
  "marriage",
  "divorce",
];

const VALUE_LABELS: ReadonlySet<string> = new Set([
  "education",
  "military",
  "nationality",
  "occupation",
  "religion",
  "residence",
  "title",
]);

const ROW_CLASS =
  "grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-start gap-x-3 gap-y-2 md:grid-cols-[minmax(0,10rem)_minmax(0,10rem)_minmax(0,1fr)_4.25rem]";
const QUIET_LABELS =
  "md:[&_[data-slot=field-label]]:sr-only md:[&_[data-slot=combobox-label]]:sr-only";
const FLOATING_HINT =
  "[&_[data-slot=field]]:relative [&_[data-slot=field-description]]:bg-elevated [&_[data-slot=field-description]]:border-border [&_[data-slot=field-description]]:absolute [&_[data-slot=field-description]]:start-0 [&_[data-slot=field-description]]:top-full [&_[data-slot=field-description]]:z-10 [&_[data-slot=field-description]]:mt-1 [&_[data-slot=field-description]]:hidden [&_[data-slot=field-description]]:w-max [&_[data-slot=field-description]]:max-w-72 [&_[data-slot=field-description]]:rounded-md [&_[data-slot=field-description]]:border [&_[data-slot=field-description]]:px-2 [&_[data-slot=field-description]]:py-1 [&_[data-slot=field-description]]:shadow-sm focus-within:[&_[data-slot=field-description]]:block";

interface Row {
  key: string;
  /** The stored event; `null` for a row added in this session. */
  eventId: string | null;
  fields: EventFields;
  removed: boolean;
  /** Whether the row differs from what is stored (or is new). */
  staged: boolean;
}

interface EventRowProps {
  row: Row;
  onChange: (fields: EventFields) => void;
  onToggle: () => void;
  onOpenDialog: (eventId: string) => void;
}

const useEventName = (): ((fields: EventFields) => string) => {
  const { t } = useTranslation("persons");
  return (fields) =>
    (fields.type === "custom" && fields.customLabel.trim()) ||
    t(`domain:eventType.${fields.type}`);
};

const EventDetails = ({ row, onChange, onOpenDialog }: EventRowProps) => {
  const { t } = useTranslation("persons");
  const { fields } = row;
  const patch = (changes: Partial<EventFields>) => {
    onChange({ ...fields, ...changes });
  };
  const valueKey = VALUE_LABELS.has(fields.type) ? fields.type : "generic";
  const canOpen = row.eventId !== null && !row.staged;
  return (
    <div className="col-span-2 flex flex-col gap-3 pb-3 md:col-span-3">
      <div className="grid gap-3 sm:grid-cols-2">
        {fields.type === "custom" ? (
          <TextField
            description={
              fields.customLabel.trim() === "" ? (
                <span className="text-warning">
                  {t("edit.events.labelMissing")}
                </span>
              ) : undefined
            }
            label={t("eventEditor.customLabel")}
            onChange={(customLabel) => {
              patch({ customLabel });
            }}
            placeholder={t("eventEditor.customLabelPlaceholder")}
            value={fields.customLabel}
          />
        ) : null}
        {hasValueField(fields) ? (
          <TextField
            label={t(`eventEditor.value.${valueKey}`)}
            onChange={(value) => {
              patch({ value });
            }}
            value={fields.value}
          />
        ) : null}
        <TextField
          label={t("eventEditor.description")}
          onChange={(description) => {
            patch({ description });
          }}
          value={fields.description}
        />
        {hasCauseField(fields) ? (
          <TextField
            label={t("eventEditor.cause.generic")}
            onChange={(cause) => {
              patch({ cause });
            }}
            value={fields.cause}
          />
        ) : null}
      </div>
      <div className="flex flex-col gap-1">
        <div className="-ms-2">
          <Button
            data-variant="ghost"
            disabled={!canOpen}
            onClick={() => {
              if (row.eventId) {
                onOpenDialog(row.eventId);
              }
            }}
          >
            <UsersRoundIcon aria-hidden="true" />
            {t("edit.events.participants")}
          </Button>
        </div>
        {canOpen ? null : (
          <span className="text-muted-foreground text-xs">
            {t("edit.events.afterSave")}
          </span>
        )}
      </div>
    </div>
  );
};

const RemovedRow = ({ row, onToggle }: EventRowProps) => {
  const { t } = useTranslation("persons");
  const name = useEventName()(row.fields);
  return (
    <li className="flex min-h-10 items-center gap-3">
      <span className="min-w-0 flex-1 truncate">
        <span className="line-through opacity-50">{name}</span>
        <span className="text-muted-foreground text-xs">
          {" "}
          · {t("edit.events.staged")}
        </span>
      </span>
      <Button
        aria-label={t("edit.events.restore", { event: name })}
        className="max-md:size-11"
        data-variant="ghost"
        onClick={onToggle}
      >
        <Undo2Icon aria-hidden="true" />
      </Button>
    </li>
  );
};

const EventRow = (props: EventRowProps) => {
  const { row, onChange, onToggle } = props;
  const { t } = useTranslation("persons");
  const { fields } = row;
  const name = useEventName()(fields);
  const [open, setOpen] = useState(() =>
    row.eventId === null
      ? fields.type === "custom" || hasValueField(fields)
      : [fields.value, fields.description, fields.cause].some(
          (part) => part !== ""
        )
  );
  return (
    <li>
      <fieldset aria-label={name} className={ROW_CLASS}>
        <div className={QUIET_LABELS}>
          <EventTypeSelect
            family={false}
            omit={UNION_TYPES}
            onChange={(type) => {
              onChange({ ...fields, type });
              if (type === "custom") {
                setOpen(true);
              }
            }}
            value={fields.type}
          />
        </div>
        <div className="flex items-center justify-end md:col-start-4 md:row-start-1">
          <Button
            aria-expanded={open}
            aria-label={t("edit.events.details", { event: name })}
            className="max-md:size-11"
            data-variant="ghost"
            onClick={() => {
              setOpen(!open);
            }}
          >
            <ChevronDownIcon
              aria-hidden="true"
              className={`transition-transform ${open ? "rotate-180" : ""}`}
            />
          </Button>
          <Button
            aria-label={t("edit.events.remove", { event: name })}
            className="max-md:size-11"
            data-variant="ghost"
            onClick={onToggle}
          >
            <XIcon aria-hidden="true" />
          </Button>
        </div>
        <div className={`max-md:col-span-2 ${QUIET_LABELS} ${FLOATING_HINT}`}>
          <DateField
            onChange={(date) => {
              onChange({ ...fields, date });
            }}
            value={fields.date}
          />
        </div>
        <div className={`max-md:col-span-2 ${QUIET_LABELS}`}>
          <PlacePicker
            label={t("eventEditor.place")}
            onChange={(placeId) => {
              onChange({ ...fields, placeId });
            }}
            placeholder={t("eventEditor.placePlaceholder")}
            value={fields.placeId}
          />
        </div>
        {open ? <EventDetails {...props} /> : null}
      </fieldset>
    </li>
  );
};

interface AddEventProps {
  suggestions: readonly EventType[];
  onAdd: (type: EventType) => void;
}

/** Quick picks from this project, the full grouped list, and "custom". */
const AddEvent = ({ suggestions, onAdd }: AddEventProps) => {
  const { t } = useTranslation("persons");
  const groups = useMemo(
    () =>
      EVENT_TYPE_GROUPS.map((group) => ({
        id: group.id,
        types: group.types.filter((type) => !UNION_TYPES.includes(type)),
      })).filter((group) => group.types.length > 0),
    []
  );
  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="text-muted-foreground pe-1 text-xs">
          {t("edit.events.suggestions")}
        </span>
        {suggestions.map((type) => (
          <button
            className="border-border hover:bg-muted rounded-full border px-3 py-1 text-sm max-md:min-h-10 max-md:px-4"
            key={type}
            onClick={() => {
              onAdd(type);
            }}
            type="button"
          >
            {t(`domain:eventType.${type}`)}
          </button>
        ))}
        <button
          className="border-border hover:bg-muted rounded-full border border-dashed px-3 py-1 text-sm max-md:min-h-10 max-md:px-4"
          onClick={() => {
            onAdd("custom");
          }}
          type="button"
        >
          {t("edit.events.custom")}
        </button>
      </div>
      <div className="-ms-2">
        <Menu>
          <MenuTrigger data-variant="ghost">
            <PlusIcon aria-hidden="true" />
            {t("edit.events.add")}
          </MenuTrigger>
          <MenuContent>
            {groups.map((group) => (
              <MenuGroup key={group.id}>
                <MenuGroupLabel>
                  {t(`eventEditor.group.${group.id}`)}
                </MenuGroupLabel>
                {group.types.map((type) => (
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
              </MenuGroup>
            ))}
            <MenuSeparator />
            <MenuItem
              onSelect={() => {
                onAdd("custom");
              }}
              value="custom"
            >
              {t("edit.events.custom")}
            </MenuItem>
          </MenuContent>
        </Menu>
      </div>
    </div>
  );
};

interface EventsSectionProps extends SectionProps {
  /** `null` while the person is being created. */
  personId: string | null;
}

/**
 * Every event of the person beyond birth and death, as one staged list:
 * type, date and place inline, rarer fields behind a disclosure. No type
 * is built in; quick picks follow what the project records. Participants
 * and citations of a saved event live in its dialog.
 */
export const EventsSection = ({
  personId,
  draft,
  patch,
}: EventsSectionProps) => {
  const { t } = useTranslation("persons");
  const snapshot = useSnapshot();
  const [dialogId, setDialogId] = useState<string | null>(null);
  const rows = useMemo((): Row[] => {
    const stored = personId ? otherEventsOf(snapshot, personId) : [];
    return [
      ...stored.map((event) => ({
        eventId: event.id,
        fields: draft.eventEdits[event.id] ?? eventFieldsOf(event),
        key: event.id,
        removed: draft.removedEvents.includes(event.id),
        staged: draft.eventEdits[event.id] !== undefined,
      })),
      ...draft.addedEvents.map((entry) => ({
        eventId: null,
        fields: entry,
        key: entry.key,
        removed: false,
        staged: true,
      })),
    ];
  }, [snapshot, personId, draft]);
  const suggestions = useMemo(
    () => suggestedEventTypes(snapshot, personId, draft),
    [snapshot, personId, draft]
  );

  const change = (row: Row, fields: EventFields) => {
    if (row.eventId) {
      patch({ eventEdits: { ...draft.eventEdits, [row.eventId]: fields } });
    } else {
      patch({
        addedEvents: draft.addedEvents.map((entry) =>
          entry.key === row.key ? { ...fields, key: entry.key } : entry
        ),
      });
    }
  };
  const toggle = (row: Row) => {
    const { eventId } = row;
    if (!eventId) {
      patch({
        addedEvents: draft.addedEvents.filter((entry) => entry.key !== row.key),
      });
    } else if (row.removed) {
      patch({
        removedEvents: draft.removedEvents.filter((id) => id !== eventId),
      });
    } else {
      patch({ removedEvents: [...draft.removedEvents, eventId] });
    }
  };

  return (
    <FormSection hint={t("edit.events.hint")} title={t("edit.events.title")}>
      {rows.length > 0 ? (
        <ul className="flex flex-col gap-4 md:gap-2">
          {rows.map((row) => {
            const RowView = row.removed ? RemovedRow : EventRow;
            return (
              <RowView
                key={row.key}
                onChange={(fields) => {
                  change(row, fields);
                }}
                onOpenDialog={setDialogId}
                onToggle={() => {
                  toggle(row);
                }}
                row={row}
              />
            );
          })}
        </ul>
      ) : null}
      <AddEvent
        onAdd={(type) => {
          patch({ addedEvents: [...draft.addedEvents, newEvent(type)] });
        }}
        suggestions={suggestions}
      />
      <EventDialog
        eventId={dialogId ?? undefined}
        onOpenChange={(open) => {
          if (!open) {
            setDialogId(null);
          }
        }}
        open={dialogId !== null}
      />
    </FormSection>
  );
};
