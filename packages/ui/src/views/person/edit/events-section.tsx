import { Button } from "@ui-sdk/react/button";
import {
  Collapsible,
  CollapsiblePanel,
  CollapsibleTrigger,
} from "@ui-sdk/react/collapsible";
import {
  Menu,
  MenuContent,
  MenuGroup,
  MenuGroupLabel,
  MenuItem,
  MenuSeparator,
  MenuTrigger,
} from "@ui-sdk/react/menu";
import { unionTypesOf } from "@urahn/core";
import type { EventType, FamilyType } from "@urahn/core";
import { ChevronRightIcon, PlusIcon, XIcon } from "lucide-react";
import { useMemo, useState } from "react";

import { DateField } from "../../../components/date-field";
import {
  EVENT_TYPE_GROUPS,
  UNION_TYPES,
  hasCauseField,
  hasValueField,
  VALUE_LABELS,
} from "../../../components/editors/event-draft";
import { EventTypeSelect } from "../../../components/editors/event-type-select";
import { TextField } from "../../../components/editors/form-parts";
import { FormSection } from "../../../components/form-section";
import { IconButton } from "../../../components/icon-button";
import { PlacePicker } from "../../../components/pickers";
import { useTranslation } from "../../../i18n";
import { KeyTip } from "../../../keys/key-tip";
import { eventTitle, useLabels } from "../../../lib/labels";
import { useSnapshot } from "../../../state/app";
import { useEventName } from "../record/event-row";
import { newEvent, suggestedEventTypes } from "./draft";
import type { EventFields } from "./draft";
import type { SectionProps } from "./identity-section";

const ROW_CLASS =
  "grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-start gap-x-3 md:grid-cols-[minmax(0,10rem)_minmax(0,10rem)_minmax(0,1fr)_4.25rem]";
const QUIET_LABELS =
  "md:[&_[data-slot=field-label]]:sr-only md:[&_[data-slot=combobox-label]]:sr-only";
const FLOATING_HINT =
  "[&_[data-slot=field]]:relative [&_[data-slot=field-description]]:bg-elevated [&_[data-slot=field-description]]:border-border [&_[data-slot=field-description]]:absolute [&_[data-slot=field-description]]:start-0 [&_[data-slot=field-description]]:top-full [&_[data-slot=field-description]]:z-10 [&_[data-slot=field-description]]:mt-1 [&_[data-slot=field-description]]:hidden [&_[data-slot=field-description]]:w-max [&_[data-slot=field-description]]:max-w-72 [&_[data-slot=field-description]]:rounded-md [&_[data-slot=field-description]]:border [&_[data-slot=field-description]]:px-2 [&_[data-slot=field-description]]:py-1 [&_[data-slot=field-description]]:shadow-sm focus-within:[&_[data-slot=field-description]]:block";

interface Row {
  key: string;
  fields: EventFields;
}

interface EventRowProps {
  row: Row;
  onChange: (fields: EventFields) => void;
  onToggle: () => void;
}

const EventDetails = ({ row, onChange }: EventRowProps) => {
  const { t } = useTranslation("persons");
  const { fields } = row;
  const patch = (changes: Partial<EventFields>) => {
    onChange({ ...fields, ...changes });
  };
  const valueKey = VALUE_LABELS.has(fields.type) ? fields.type : "generic";
  return (
    <div className="flex flex-col gap-3 pt-2 pb-3">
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
      <span className="text-muted-foreground text-xs">
        {t("edit.events.afterSave")}
      </span>
    </div>
  );
};

const EventRow = (props: EventRowProps) => {
  const { row, onChange, onToggle } = props;
  const { t } = useTranslation("persons");
  const { fields } = row;
  const name = useEventName()(fields);
  const [open, setOpen] = useState(
    () => fields.type === "custom" || hasValueField(fields)
  );
  return (
    <li>
      <Collapsible
        aria-label={name}
        className={ROW_CLASS}
        onOpenChange={setOpen}
        open={open}
        render={<fieldset />}
      >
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
          <KeyTip iconOnly label={t("edit.events.details", { event: name })}>
            <CollapsibleTrigger
              aria-label={t("edit.events.details", { event: name })}
              className="max-md:size-11"
              data-variant="ghost"
              render={<Button />}
            >
              <ChevronRightIcon
                aria-hidden="true"
                className="urahn-disclosure"
              />
            </CollapsibleTrigger>
          </KeyTip>
          <IconButton
            label={t("edit.events.remove", { event: name })}
            className="max-md:size-11"
            onClick={onToggle}
          >
            <XIcon aria-hidden="true" />
          </IconButton>
        </div>
        <div
          className={`max-md:col-span-2 max-md:mt-2 ${QUIET_LABELS} ${FLOATING_HINT}`}
        >
          <DateField
            onChange={(date) => {
              onChange({ ...fields, date });
            }}
            value={fields.date}
          />
        </div>
        <div className={`max-md:col-span-2 max-md:mt-2 ${QUIET_LABELS}`}>
          <PlacePicker
            label={t("eventEditor.place")}
            onChange={(placeId) => {
              onChange({ ...fields, placeId });
            }}
            placeholder={t("eventEditor.placePlaceholder")}
            value={fields.placeId}
          />
        </div>
        <CollapsiblePanel className="col-span-2 md:col-span-3">
          <EventDetails {...props} />
        </CollapsiblePanel>
      </Collapsible>
    </li>
  );
};

/** A union of the person, to add an event of the couple to. */
export interface UnionChoice {
  familyId: string;
  familyType: FamilyType;
  partnerId: string | null;
  /** Whether the union has a marriage already; else one is suggested. */
  married: boolean;
}

interface AddEventProps {
  suggestions: readonly EventType[];
  onAdd: (type: EventType) => void;
  /** The person's unions: their events are added here too (ADR 014). */
  unions?: readonly UnionChoice[];
  onAddUnion?: (familyId: string, type: EventType) => void;
}

const NO_UNIONS: readonly UnionChoice[] = [];

/**
 * What a union offers to add from a partner's life: how it began and how
 * it ended, in the words of its kind (D-113), a wedding with what came
 * before it, first of all the years as a couple. Anything else is chosen in the row.
 */
const unionMenuTypes = (type: FamilyType): readonly EventType[] => {
  const { start, end } = unionTypesOf(type);
  return start === "marriage"
    ? ["partnership", "engagement", "marriage_banns", start, end]
    : [start, end];
};

const CHIP =
  "border-border text-muted-foreground hover:text-foreground hover:bg-muted rounded-full border px-2.5 py-0.5 text-[0.8125rem] leading-6 max-md:min-h-10 max-md:px-4";

/**
 * Quick picks from this project, the full grouped list, and "custom";
 * with unions, the events of each couple under the partner's name.
 */
export const AddEvent = ({
  suggestions,
  onAdd,
  unions = NO_UNIONS,
  onAddUnion,
}: AddEventProps) => {
  const { t } = useTranslation("persons");
  const labels = useLabels();
  const partnerName = (union: UnionChoice): string =>
    union.partnerId
      ? labels.person(union.partnerId, "short")
      : t("edit.events.unknownPartner");
  const groups = useMemo(
    () =>
      EVENT_TYPE_GROUPS.map((group) => ({
        id: group.id,
        types: group.types.filter((type) => !UNION_TYPES.includes(type)),
      })).filter((group) => group.types.length > 0),
    []
  );
  return (
    <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5">
      <div className="-ms-2">
        <Menu>
          <MenuTrigger data-variant="ghost">
            <PlusIcon aria-hidden="true" />
            {t("edit.events.add")}
          </MenuTrigger>
          <MenuContent>
            {onAddUnion
              ? unions.map((union) => (
                  <MenuGroup key={union.familyId}>
                    <MenuGroupLabel>
                      {t("edit.events.withPartner", {
                        name: partnerName(union),
                      })}
                    </MenuGroupLabel>
                    {unionMenuTypes(union.familyType).map((type) => (
                      <MenuItem
                        key={type}
                        onSelect={() => {
                          onAddUnion(union.familyId, type);
                        }}
                        value={`${union.familyId}:${type}`}
                      >
                        {eventTitle(
                          { customLabel: null, type },
                          t,
                          union.familyType
                        )}
                      </MenuItem>
                    ))}
                  </MenuGroup>
                ))
              : null}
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
      <fieldset
        aria-label={t("edit.events.suggestions")}
        className="m-0 flex min-w-0 flex-wrap items-center gap-1.5 border-0 p-0"
      >
        {onAddUnion
          ? unions
              .filter((union) => !union.married)
              .map((union) => (
                <button
                  className={CHIP}
                  key={union.familyId}
                  onClick={() => {
                    onAddUnion(union.familyId, "marriage");
                  }}
                  type="button"
                >
                  {t("edit.events.marriageWith", {
                    name: partnerName(union),
                  })}
                </button>
              ))
          : null}
        {suggestions.map((type) => (
          <button
            className={CHIP}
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
          className="border-border text-muted-foreground hover:text-foreground hover:bg-muted rounded-full border border-dashed px-2.5 py-0.5 text-[0.8125rem] leading-6 max-md:min-h-10 max-md:px-4"
          onClick={() => {
            onAdd("custom");
          }}
          type="button"
        >
          {t("edit.events.custom")}
        </button>
      </fieldset>
    </div>
  );
};

/**
 * The events of a person being created, beyond birth and death: type,
 * date and place inline, rarer fields behind a disclosure. No type is
 * built in; quick picks follow what the project records. People and
 * sources follow once the person is saved, in their life (ADR 014).
 */
export const EventsSection = ({ draft, patch }: SectionProps) => {
  const { t } = useTranslation("persons");
  const snapshot = useSnapshot();
  const rows: Row[] = draft.addedEvents.map((entry) => ({
    fields: entry,
    key: entry.key,
  }));
  const suggestions = useMemo(
    () => suggestedEventTypes(snapshot, null, draft),
    [snapshot, draft]
  );

  const change = (row: Row, fields: EventFields) => {
    patch({
      addedEvents: draft.addedEvents.map((entry) =>
        entry.key === row.key ? { ...fields, key: entry.key } : entry
      ),
    });
  };
  const remove = (row: Row) => {
    patch({
      addedEvents: draft.addedEvents.filter((entry) => entry.key !== row.key),
    });
  };

  return (
    <FormSection hint={t("edit.events.hint")} title={t("edit.events.title")}>
      {rows.length > 0 ? (
        <ul className="flex flex-col gap-4 md:gap-2">
          {rows.map((row) => (
            <EventRow
              key={row.key}
              onChange={(fields) => {
                change(row, fields);
              }}
              onToggle={() => {
                remove(row);
              }}
              row={row}
            />
          ))}
        </ul>
      ) : null}
      <AddEvent
        onAdd={(type) => {
          patch({ addedEvents: [...draft.addedEvents, newEvent(type)] });
        }}
        suggestions={suggestions}
      />
    </FormSection>
  );
};
