import { Button } from "@ui-sdk/react/button";
import {
  Dialog,
  DialogBackdrop,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@ui-sdk/react/dialog";
import { useState } from "react";

import { useTranslation } from "../../i18n";
import { PersonPicker } from "../pickers";
import { PickerField } from "./form-parts";

interface LinkPersonFormProps {
  title: string;
  description?: string;
  exclude: readonly string[];
  onPick: (personId: string) => void;
}

const LinkPersonForm = ({
  title,
  description,
  exclude,
  onPick,
}: LinkPersonFormProps) => {
  const { t } = useTranslation("families");
  const [personId, setPersonId] = useState<string | null>(null);
  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        event.stopPropagation();
        if (personId) {
          onPick(personId);
        }
      }}
    >
      <div>
        <DialogTitle>{title}</DialogTitle>
        <DialogDescription>
          {description ?? t("link.description")}
        </DialogDescription>
      </div>
      <PickerField>
        <PersonPicker
          exclude={exclude}
          label={t("link.person")}
          onChange={setPersonId}
          placeholder={t("link.placeholder")}
          required
          value={personId}
        />
      </PickerField>
      <div className="flex justify-end gap-2">
        <DialogClose>{t("common:actions.cancel")}</DialogClose>
        <Button data-variant="solid" disabled={!personId} type="submit">
          {t("link.submit")}
        </Button>
      </div>
    </form>
  );
};

export interface LinkPersonDialogProps extends LinkPersonFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/** Picks an existing person to connect as a parent, partner or child. */
export const LinkPersonDialog = ({
  open,
  onOpenChange,
  ...form
}: LinkPersonDialogProps) => (
  <Dialog onOpenChange={onOpenChange} open={open}>
    <DialogBackdrop />
    <DialogContent>{open ? <LinkPersonForm {...form} /> : null}</DialogContent>
  </Dialog>
);
