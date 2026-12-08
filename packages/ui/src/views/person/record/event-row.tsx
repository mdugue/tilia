import { Button } from "@ui-sdk/react/button";
import {
  Collapsible,
  CollapsiblePanel,
  CollapsibleTrigger,
} from "@ui-sdk/react/collapsible";
import { yearOf } from "@urahn/core";
import type { EventType } from "@urahn/core";
import { ChevronDownIcon, XIcon } from "lucide-react";
import { useState } from "react";

import { DateField } from "../../../components/date-field";
import {
  hasCauseField,
  hasValueField,
  VALUE_LABELS,
} from "../../../components/editors/event-draft";
import {
  companionsOf,
  EventPeopleEdit,
  hasCompanions,
} from "../../../components/editors/event-people";
import { EventTypeSelect } from "../../../components/editors/event-type-select";
import { PlacePicker } from "../../../components/pickers";
import { Fact, Facts, TextValue } from "../../../components/record-field";
import type { RowState } from "../../../components/record-field";
import {
  TIMELINE_CONTROLS,
  TIMELINE_INDENT,
  TIMELINE_ROW,
  TimelineMark,
} from "../../../components/timeline";
import { useTranslation } from "../../../i18n";
import { useSnapshot } from "../../../state/app";
import type { EventFields } from "../edit/draft";

export const useEventName = (): ((fields: EventFields) => string) => {
  const { t } = useTranslation("persons");
  return (fields) =>
    (fields.type === "custom" && fields.customLabel.trim()) ||
    t(`domain:eventType.${fields.type}`);
};

interface DetailsProps {
  fields: EventFields;
  /** The event in the tree; `null` while it only exists as typed fields. */
  eventId: string | null;
  /** Its people stand under the row itself, not among these details. */
  people: boolean;
  onChange: (fields: EventFields) => void;
}

const EditDetails = ({ fields, eventId, people, onChange }: DetailsProps) => {
  const { t } = useTranslation("persons");
  const patch = (changes: Partial<EventFields>) => {
    onChange({ ...fields, ...changes });
  };
  const valueKey = VALUE_LABELS.has(fields.type) ? fields.type : "generic";
  const causeKey = fields.type === "death" ? "death" : "generic";
  return (
    <div className={`flex flex-col gap-1 pe-2 pb-3 ${TIMELINE_INDENT}`}>
      <Facts>
        {fields.type === "custom" ? (
          <Fact label={t("eventEditor.customLabel")}>
            <TextValue
              label={t("eventEditor.customLabel")}
              onChange={(customLabel) => {
                patch({ customLabel });
              }}
              placeholder={t("eventEditor.customLabelPlaceholder")}
              value={fields.customLabel}
            />
          </Fact>
        ) : null}
        {hasValueField(fields) ? (
          <Fact label={t(`eventEditor.value.${valueKey}`)}>
            <TextValue
              label={t(`eventEditor.value.${valueKey}`)}
              onChange={(value) => {
                patch({ value });
              }}
              value={fields.value}
            />
          </Fact>
        ) : null}
        <Fact label={t("eventEditor.description")}>
          <TextValue
            label={t("eventEditor.description")}
            multiline
            onChange={(description) => {
              patch({ description });
            }}
            value={fields.description}
          />
        </Fact>
        {hasCauseField(fields) ? (
          <Fact label={t(`eventEditor.cause.${causeKey}`)}>
            <TextValue
              label={t(`eventEditor.cause.${causeKey}`)}
              onChange={(cause) => {
                patch({ cause });
              }}
              value={fields.cause}
            />
          </Fact>
        ) : null}
      </Facts>
      {eventId !== null && !people ? (
        <EventPeopleEdit eventId={eventId} type={fields.type} />
      ) : null}
      {eventId === null ? (
        <p className="text-muted-foreground m-0 text-xs">
          {t("edit.events.afterSave")}
        </p>
      ) : null}
    </div>
  );
};

interface EventEditRowProps extends Omit<DetailsProps, "people"> {
  /** The type is given (birth, death): it reads as text. */
  fixedType?: boolean;
  /** The types of a union instead of those of a person. */
  family?: boolean;
  omit?: readonly EventType[];
  /**
   * The year before the row. Left out, it follows the date in the row; a
   * list passes `null` where the row above already carries the year.
   */
  year?: number | null;
  state: RowState;
  onRemove: () => void;
}

/**
 * An event as fields, in the columns and the order it is read in: what
 * happened, when and where. The rarer facts unfold below.
 */
export const EventEditRow = ({
  fields,
  fixedType = false,
  family = false,
  omit,
  year,
  state,
  eventId,
  onChange,
  onRemove,
}: EventEditRowProps) => {
  const snapshot = useSnapshot();
  const { t } = useTranslation("persons");
  const name = useEventName()(fields);
  // People who stand at such an event as a rule, or are named already,
  // are in sight under the row; others are added among the details.
  const people =
    hasCompanions(fields.type) ||
    companionsOf(
      eventId === null ? undefined : snapshot.participantsByEvent.get(eventId)
    ).length > 0;
  const [open, setOpen] = useState(
    () =>
      eventId === null &&
      !fixedType &&
      (fields.type === "custom" || hasValueField(fields))
  );
  return (
    <Collapsible
      aria-label={name}
      className="timeline-row flex flex-col"
      data-row={state}
      onOpenChange={setOpen}
      open={open}
      render={<li />}
    >
      <div className={TIMELINE_ROW} data-quiet-labels="">
        <TimelineMark year={year === undefined ? yearOf(fields.date) : year} />
        <span
          className={`${TIMELINE_CONTROLS} flex-wrap gap-x-2 gap-y-1 py-1.5`}
        >
          {fixedType ? (
            <span className="w-24 shrink-0 text-sm font-medium max-md:basis-full">
              {name}
            </span>
          ) : (
            <span className="w-40 shrink-0 max-md:flex-1">
              <EventTypeSelect
                family={family}
                omit={omit}
                onChange={(type) => {
                  onChange({ ...fields, type });
                  if (type === "custom") {
                    setOpen(true);
                  }
                }}
                value={fields.type}
              />
            </span>
          )}
          <span className="w-36 shrink-0 max-md:flex-1">
            <DateField
              className="w-full"
              label={t("domain:date.label")}
              onChange={(date) => {
                onChange({ ...fields, date });
              }}
              value={fields.date}
              variant="inline"
            />
          </span>
          <span className="min-w-40 flex-1 max-md:basis-full">
            <PlacePicker
              label={t("eventEditor.place")}
              onChange={(placeId) => {
                onChange({ ...fields, placeId });
              }}
              placeholder={t("eventEditor.placePlaceholder")}
              value={fields.placeId}
            />
          </span>
        </span>
        <span className={`${TIMELINE_CONTROLS} shrink-0 ps-1`}>
          <CollapsibleTrigger
            aria-label={t("edit.events.details", { event: name })}
            render={<Button data-variant="ghost" />}
          >
            <ChevronDownIcon
              aria-hidden="true"
              className={open ? "rotate-180" : ""}
            />
          </CollapsibleTrigger>
          <Button
            aria-label={t("edit.events.remove", { event: name })}
            data-variant="ghost"
            onClick={onRemove}
          >
            <XIcon aria-hidden="true" />
          </Button>
        </span>
      </div>
      {people && eventId !== null ? (
        <div className={`pe-2 pb-2 ${TIMELINE_INDENT}`}>
          <EventPeopleEdit eventId={eventId} type={fields.type} />
        </div>
      ) : null}
      <CollapsiblePanel>
        <EditDetails
          eventId={eventId}
          fields={fields}
          onChange={onChange}
          people={people}
        />
      </CollapsiblePanel>
    </Collapsible>
  );
};
