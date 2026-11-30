import { Button } from "@ui-sdk/react/button";
import { ChevronsUpDownIcon } from "lucide-react";
import { useState } from "react";

import { useLabels } from "../../lib/labels";
import { PersonAvatar } from "../person-avatar";
import { PersonPickerDialog } from "./dialog";

interface RootPersonButtonProps {
  personId: string;
  /** Dialog title and accessible name, e.g. "Change root person". */
  label: string;
  onChange: (personId: string) => void;
  className?: string;
}

/** Toolbar control naming the person a view is built around; opens the picker. */
export const RootPersonButton = ({
  personId,
  label,
  onChange,
  className = "",
}: RootPersonButtonProps) => {
  const labels = useLabels();
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button
        aria-haspopup="dialog"
        aria-label={`${label}: ${labels.person(personId)}`}
        className={`min-w-0 ${className}`}
        onClick={() => {
          setOpen(true);
        }}
      >
        <PersonAvatar personId={personId} size="xs" />
        <span className="max-w-32 truncate">{labels.person(personId)}</span>
        <ChevronsUpDownIcon
          aria-hidden="true"
          className="text-muted-foreground"
        />
      </Button>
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
