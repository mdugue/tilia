import { Button } from "@ui-sdk/react/button";
import {
  Dialog,
  DialogBackdrop,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@ui-sdk/react/dialog";
import { addPlace, PLACE_TYPES } from "@urahn/core";
import type { PlaceType } from "@urahn/core";
import { useState } from "react";

import { SelectField, TextField } from "../../components/data-table/toolbar";
import { PlacePicker } from "../../components/pickers";
import { useTranslation } from "../../i18n";
import { run } from "../../lib/run";
import { mutate } from "../../state/app";
import { navigate } from "../../state/router";

interface NewPlaceDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Pre-selected parent, usually the place being viewed. */
  parentId: string | null;
}

interface Draft {
  name: string;
  type: PlaceType;
  parentId: string | null;
}

const NewPlaceForm = ({
  parentId,
  onDone,
}: {
  parentId: string | null;
  onDone: () => void;
}) => {
  const { t } = useTranslation("places");
  const [draft, setDraft] = useState<Draft>({
    name: "",
    parentId,
    type: "village",
  });
  const patch = (changes: Partial<Draft>) => {
    setDraft((current) => ({ ...current, ...changes }));
  };

  const create = async () => {
    const id = await run(
      async () =>
        await mutate((tx) =>
          addPlace(tx, {
            name: draft.name.trim(),
            parentId: draft.parentId,
            type: draft.type,
          })
        )
    );
    if (id) {
      onDone();
      navigate({ id, view: "places" });
    }
  };

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        void create();
      }}
    >
      <div>
        <DialogTitle>{t("new.title")}</DialogTitle>
        <DialogDescription>{t("new.description")}</DialogDescription>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <TextField
          autoFocus
          label={t("fields.name")}
          onChange={(name) => {
            patch({ name });
          }}
          required
          value={draft.name}
        />
        <SelectField
          label={t("fields.type")}
          onChange={(type) => {
            patch({ type });
          }}
          options={PLACE_TYPES.map((type) => ({
            label: t(`domain:placeType.${type}`),
            value: type,
          }))}
          value={draft.type}
        />
      </div>
      <PlacePicker
        canCreate={false}
        label={t("fields.parent")}
        onChange={(next) => {
          patch({ parentId: next });
        }}
        placeholder={t("fields.parentNone")}
        value={draft.parentId}
      />
      <div className="flex justify-end gap-2" data-slot="form-actions">
        <DialogClose>{t("common:actions.cancel")}</DialogClose>
        <Button
          data-variant="solid"
          disabled={draft.name.trim() === ""}
          type="submit"
        >
          {t("common:actions.create")}
        </Button>
      </div>
    </form>
  );
};

export const NewPlaceDialog = ({
  open,
  onOpenChange,
  parentId,
}: NewPlaceDialogProps) => (
  <Dialog onOpenChange={onOpenChange} open={open}>
    <DialogBackdrop />
    <DialogContent>
      {open ? (
        <NewPlaceForm
          onDone={() => {
            onOpenChange(false);
          }}
          parentId={parentId}
        />
      ) : null}
    </DialogContent>
  </Dialog>
);
