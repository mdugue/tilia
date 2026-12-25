import { Button } from "@ui-sdk/react/button";
import { ChevronsUpDownIcon, XIcon } from "lucide-react";
import { useState } from "react";

import { useLabels } from "../../lib/labels";
import { IconButton } from "../icon-button";
import { PersonAvatar } from "../person-avatar";
import { PersonPickerDialog } from "./dialog";

interface RootPersonButtonProps {
  personId: string;
  /** Dialog title and accessible name, e.g. "Change root person". */
  label: string;
  onChange: (personId: string) => void;
  /** Offers to go on without a person, where the view can. */
  clear?: { label: string; handleClear: () => void };
  className?: string;
}

/** Toolbar control naming the person a view is built around; opens the picker. */
export const RootPersonButton = ({
  personId,
  label,
  onChange,
  clear,
  className = "",
}: RootPersonButtonProps) => {
  const labels = useLabels();
  const [open, setOpen] = useState(false);
  return (
    <>
      <span className="flex min-w-0 items-center">
        <Button
          aria-haspopup="dialog"
          aria-label={`${label}: ${labels.person(personId)}`}
          className={`min-w-0 ${clear ? "rounded-e-none pe-1.5" : ""} ${className}`}
          onClick={() => {
            setOpen(true);
          }}
        >
          <PersonAvatar personId={personId} size="xs" />
          <span className="max-w-32 truncate max-md:max-w-44">
            {labels.person(personId)}
          </span>
          {clear ? null : (
            <ChevronsUpDownIcon
              aria-hidden="true"
              className="text-muted-foreground"
            />
          )}
        </Button>
        {clear ? (
          <IconButton
            className="text-muted-foreground rounded-s-none"
            data-variant={undefined}
            label={clear.label}
            onClick={clear.handleClear}
          >
            <XIcon aria-hidden="true" />
          </IconButton>
        ) : null}
      </span>
      <PersonPickerDialog
        exclude={[personId]}
        onOpenChange={setOpen}
        onPick={onChange}
        open={open}
        title={label}
      />
    </>
  );
};
