import { Button } from "@ui-sdk/react/button";
import {
  Dialog,
  DialogBackdrop,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@ui-sdk/react/dialog";
import { StarIcon } from "lucide-react";
import { useState } from "react";

import { DialogFooter } from "../../../components/editors/form-parts";
import { hasNameParts } from "../../../components/editors/name-draft";
import { useTranslation } from "../../../i18n";
import type { NameEntry } from "../edit/draft";
import { NameFields } from "../edit/name-fields";

/** Which name the dialog shows, and what it is to the person. */
export interface NameRequest {
  entry: NameEntry;
  /** Not in the person's list yet. */
  isNew: boolean;
}

interface NameFormProps extends NameRequest {
  onApply: (entry: NameEntry) => void;
  /** Applies what was typed and puts this name first. */
  onPrimary: (entry: NameEntry) => void;
  onRemove: () => void;
}

const NameForm = ({
  entry,
  isNew,
  onApply,
  onPrimary,
  onRemove,
}: NameFormProps) => {
  const { t } = useTranslation("persons");
  const [draft, setDraft] = useState(entry);
  const further = !entry.isPrimary;
  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        event.stopPropagation();
        onApply(draft);
      }}
    >
      <div>
        <DialogTitle>
          {t(further ? "edit.name.furtherOne" : "name.primary")}
        </DialogTitle>
        <DialogDescription>{t("edit.name.hint")}</DialogDescription>
      </div>
      <NameFields
        autoFocus={isNew}
        draft={draft}
        full
        patch={(changes) => {
          setDraft((current) => ({ ...current, ...changes }));
        }}
      />
      <DialogFooter
        canSubmit={!isNew || hasNameParts(draft)}
        deleteLabel={t("common:actions.remove")}
        extra={
          further && !isNew ? (
            <Button
              data-variant="ghost"
              disabled={!hasNameParts(draft)}
              onClick={() => {
                onPrimary(draft);
              }}
              type="button"
            >
              <StarIcon aria-hidden="true" />
              {t("edit.name.usePrimary")}
            </Button>
          ) : null
        }
        onDelete={further && !isNew ? onRemove : undefined}
        submitLabel={t("common:actions.apply")}
      />
    </form>
  );
};

interface NameDialogProps extends Omit<NameFormProps, keyof NameRequest> {
  /** The name to show; `null` keeps the dialog closed. */
  request: NameRequest | null;
  onClose: () => void;
}

/**
 * One name of a person with all its parts. What is applied here becomes
 * part of the page's draft, like the two name fields in the page head.
 */
export const NameDialog = ({
  request,
  onClose,
  ...actions
}: NameDialogProps) => (
  <Dialog
    onOpenChange={(open: boolean) => {
      if (!open) {
        onClose();
      }
    }}
    open={request !== null}
  >
    <DialogBackdrop />
    <DialogContent data-size="wide">
      {request ? (
        <NameForm key={request.entry.key} {...request} {...actions} />
      ) : null}
    </DialogContent>
  </Dialog>
);
