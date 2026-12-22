import { Button } from "@ui-sdk/react/button";
import {
  Collapsible,
  CollapsiblePanel,
  CollapsibleTrigger,
} from "@ui-sdk/react/collapsible";
import { ChevronRightIcon, TriangleAlertIcon, XIcon } from "lucide-react";

import { DateField } from "../../../components/date-field";
import { TextField } from "../../../components/editors/form-parts";
import { FormSection } from "../../../components/form-section";
import { IconButton } from "../../../components/icon-button";
import { PlacePicker } from "../../../components/pickers";
import { useTranslation } from "../../../i18n";
import { KeyTip } from "../../../keys/key-tip";
import { diesBeforeBirth, isVitalEmpty, VITAL_TYPES } from "./draft";
import type { PersonDraft, VitalDraft, VitalType } from "./draft";
import type { SectionProps } from "./identity-section";

const GLYPH: Record<VitalType, string> = { birth: "*", death: "†" };

const ROW_CLASS =
  "grid grid-cols-[minmax(0,1fr)_auto] items-start gap-x-3 md:grid-cols-[5.5rem_minmax(0,11rem)_minmax(0,1fr)_4.25rem]";
/** On wide screens the column headings name the fields once. */
const QUIET_LABELS =
  "md:[&_[data-slot=field-label]]:sr-only md:[&_[data-slot=combobox-label]]:sr-only";
/**
 * How a date was understood floats under the field while it has focus, so
 * the rows keep their height and the hint is not repeated four times.
 */
const FLOATING_HINT =
  "[&_[data-slot=field]]:relative [&_[data-slot=field-description]]:bg-elevated [&_[data-slot=field-description]]:border-border [&_[data-slot=field-description]]:absolute [&_[data-slot=field-description]]:start-0 [&_[data-slot=field-description]]:top-full [&_[data-slot=field-description]]:z-10 [&_[data-slot=field-description]]:mt-1 [&_[data-slot=field-description]]:hidden [&_[data-slot=field-description]]:w-max [&_[data-slot=field-description]]:max-w-72 [&_[data-slot=field-description]]:rounded-md [&_[data-slot=field-description]]:border [&_[data-slot=field-description]]:px-2 [&_[data-slot=field-description]]:py-1 [&_[data-slot=field-description]]:shadow-sm focus-within:[&_[data-slot=field-description]]:block";

interface VitalRowProps {
  type: VitalType;
  vital: VitalDraft;
  /** What is stored, to offer bringing a cleared row back. */
  stored: VitalDraft;
  onChange: (vital: VitalDraft) => void;
}

const VitalDetails = ({ type, vital, onChange }: VitalRowProps) => {
  const { t } = useTranslation("persons");
  return (
    <div className="grid gap-3 pt-2 pb-2 sm:grid-cols-2">
      <TextField
        className={type === "death" ? "" : "sm:col-span-2"}
        label={t("eventEditor.description")}
        onChange={(description) => {
          onChange({ ...vital, description });
        }}
        value={vital.description}
      />
      {type === "death" ? (
        <TextField
          label={t("eventEditor.cause.death")}
          onChange={(cause) => {
            onChange({ ...vital, cause });
          }}
          value={vital.cause}
        />
      ) : null}
    </div>
  );
};

const VitalRow = (props: VitalRowProps) => {
  const { type, vital, stored, onChange } = props;
  const { t } = useTranslation("persons");
  // Open at first where it holds something; read only when the row mounts.
  const defaultOpen = vital.description !== "" || vital.cause !== "";
  const name = t(`domain:eventType.${type}`);
  const empty = isVitalEmpty(vital);
  const removes = empty && !isVitalEmpty(stored);
  return (
    <Collapsible
      aria-label={name}
      className={`${ROW_CLASS} min-w-0`}
      defaultOpen={defaultOpen}
      render={<fieldset />}
    >
      <div className="flex items-baseline gap-2 text-sm font-medium max-md:self-center md:pt-1.5">
        <span
          aria-hidden="true"
          className="text-muted-foreground w-3 text-center font-normal"
        >
          {GLYPH[type]}
        </span>
        {name}
      </div>
      <div
        className={`max-md:col-span-2 max-md:mt-2 ${QUIET_LABELS} ${FLOATING_HINT}`}
      >
        <DateField
          onChange={(date) => {
            onChange({ ...vital, date });
          }}
          value={vital.date}
        />
      </div>
      <div className={`max-md:col-span-2 max-md:mt-2 ${QUIET_LABELS}`}>
        <PlacePicker
          label={t("eventEditor.place")}
          onChange={(placeId) => {
            onChange({ ...vital, placeId });
          }}
          placeholder={t("eventEditor.placePlaceholder")}
          value={vital.placeId}
        />
      </div>
      <div className="flex items-center justify-end max-md:col-start-2 max-md:row-start-1">
        <KeyTip iconOnly label={t("edit.vitals.details", { event: name })}>
          <CollapsibleTrigger
            aria-label={t("edit.vitals.details", { event: name })}
            className="max-md:size-11"
            data-variant="ghost"
            render={<Button />}
          >
            <ChevronRightIcon aria-hidden="true" className="urahn-disclosure" />
          </CollapsibleTrigger>
        </KeyTip>
        <IconButton
          label={t("edit.vitals.clear", { event: name })}
          className="max-md:size-11"
          disabled={empty}
          onClick={() => {
            onChange({
              ...vital,
              cause: "",
              date: null,
              description: "",
              placeId: null,
            });
          }}
        >
          <XIcon aria-hidden="true" />
        </IconButton>
      </div>
      <CollapsiblePanel className="col-span-2 md:col-start-2">
        <VitalDetails {...props} />
      </CollapsiblePanel>
      {removes ? (
        <p className="text-muted-foreground flex flex-wrap items-center gap-x-2 pt-2 text-xs max-md:col-span-2 md:col-span-3 md:col-start-2">
          {t("edit.vitals.removed", { event: name })}
          <button
            className="text-primary font-medium hover:underline"
            onClick={() => {
              onChange(stored);
            }}
            type="button"
          >
            {t("edit.restore")}
          </button>
        </p>
      ) : null}
    </Collapsible>
  );
};

interface VitalsSectionProps extends SectionProps {
  stored: PersonDraft["vitals"];
}

/** Birth and death, the two events every life has: date and place each. */
export const VitalsSection = ({ draft, patch, stored }: VitalsSectionProps) => {
  const { t } = useTranslation("persons");
  return (
    <FormSection hint={t("edit.vitals.hint")} title={t("edit.vitals.title")}>
      <div className="flex flex-col gap-4 md:gap-2">
        <div
          aria-hidden="true"
          className={`${ROW_CLASS} text-muted-foreground text-xs font-medium max-md:hidden`}
        >
          <span />
          <span>{t("domain:date.label")}</span>
          <span>{t("eventEditor.place")}</span>
        </div>
        {VITAL_TYPES.map((type) => (
          <VitalRow
            key={type}
            onChange={(vital) => {
              patch({ vitals: { ...draft.vitals, [type]: vital } });
            }}
            stored={stored[type]}
            type={type}
            vital={draft.vitals[type]}
          />
        ))}
      </div>
      {diesBeforeBirth(draft) ? (
        <p className="text-warning flex items-center gap-2 text-xs">
          <TriangleAlertIcon aria-hidden="true" className="size-3.5 shrink-0" />
          {t("edit.vitals.deathBeforeBirth")}
        </p>
      ) : null}
    </FormSection>
  );
};
