import { ChevronsUpDownIcon, XIcon } from "lucide-react";
import { useId, useState } from "react";

import { useTranslation } from "../../i18n";
import { lifespanOf, useLabels } from "../../lib/labels";
import { useSnapshot } from "../../state/app";
import { PersonAvatar } from "../person-avatar";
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
  const lifespan = chosen ? lifespanOf(snapshot, chosen) : "";
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <span className="text-sm font-medium" id={labelId}>
        {label}
      </span>
      <div className="relative">
        <button
          aria-haspopup="dialog"
          aria-labelledby={labelId}
          className="border-input bg-background hover:bg-muted/50 flex h-10 w-full items-center gap-2 rounded-lg border px-2.5 text-start"
          onClick={() => {
            setOpen(true);
          }}
          type="button"
        >
          {chosen ? (
            <>
              <PersonAvatar personId={chosen} size="sm" />
              <span className="min-w-0 flex-1 truncate">
                {labels.person(chosen, "surname-first")}
              </span>
              {lifespan ? (
                <span className="text-muted-foreground shrink-0 text-xs tabular-nums">
                  {lifespan}
                </span>
              ) : null}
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
