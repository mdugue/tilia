import { ChevronsUpDownIcon, XIcon } from "lucide-react";
import { useId, useState } from "react";

import { useTranslation } from "../../i18n";
import { useLabels } from "../../lib/labels";
import { useSnapshot } from "../../state/app";
import { PersonAvatar } from "../person-avatar";
import { PersonText } from "../person-text";
import { PersonPickerDialog } from "./dialog";

export interface PersonPickerProps {
  label: string;
  value: string | null;
  onChange: (id: string | null) => void;
  placeholder?: string;
  /** Ids that must not be offered (e.g. the person being edited). */
  exclude?: readonly string[];
  /** `false` when the owner never accepts an empty value. */
  clearable?: boolean;
  /** Title of the dialog; defaults to the label. */
  dialogTitle?: string;
}

/** Form field that shows the chosen person and opens the person picker. */
export const PersonPicker = ({
  label,
  value,
  onChange,
  placeholder,
  exclude,
  clearable = true,
  dialogTitle,
}: PersonPickerProps) => {
  const { t } = useTranslation();
  const snapshot = useSnapshot();
  const labels = useLabels();
  const labelId = useId();
  const [open, setOpen] = useState(false);
  const chosen = value && snapshot.persons.has(value) ? value : null;
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <span data-slot="field-label" id={labelId}>
        {label}
      </span>
      <div className="relative">
        <button
          aria-haspopup="dialog"
          aria-labelledby={labelId}
          className="bg-control hover:bg-control-hover flex h-(--urahn-control-height) w-full items-center gap-2 rounded-(--ui-radius) border border-transparent px-2 text-start transition-colors"
          onClick={() => {
            setOpen(true);
          }}
          type="button"
        >
          {chosen ? (
            <>
              <PersonAvatar personId={chosen} size="sm" />
              <PersonText
                className="flex-1"
                nameStyle="surname-first"
                personId={chosen}
              />
            </>
          ) : (
            <span className="text-muted-foreground min-w-0 flex-1 truncate">
              {placeholder ?? t("personPicker.choose")}
            </span>
          )}
          <ChevronsUpDownIcon
            aria-hidden="true"
            className={`text-muted-foreground size-4 shrink-0 ${chosen && clearable ? "me-6" : ""}`}
          />
        </button>
        {chosen && clearable ? (
          <button
            aria-label={`${t("actions.remove")}: ${labels.person(chosen)}`}
            className="text-muted-foreground hover:text-foreground hover:bg-muted absolute inset-y-0 end-1.5 my-auto flex size-7 items-center justify-center rounded-md"
            onClick={() => {
              onChange(null);
            }}
            type="button"
          >
            <XIcon aria-hidden="true" className="size-4" />
          </button>
        ) : null}
      </div>
      <PersonPickerDialog
        exclude={exclude}
        onOpenChange={setOpen}
        onPick={onChange}
        open={open}
        title={dialogTitle ?? label}
      />
    </div>
  );
};
