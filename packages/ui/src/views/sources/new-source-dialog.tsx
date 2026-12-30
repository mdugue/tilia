import { Button } from "@ui-sdk/react/button";
import {
  Dialog,
  DialogBackdrop,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@ui-sdk/react/dialog";
import { addSource, SOURCE_TYPES } from "@urahn/core";
import type { SourceType } from "@urahn/core";
import { useState } from "react";

import { SelectField, TextField } from "../../components/data-table/toolbar";
import { useTranslation } from "../../i18n";
import { run } from "../../lib/run";
import { mutate } from "../../state/app";
import { navigate } from "../../state/router";
import { NO_REPOSITORY, useRepositoryOptions } from "./source-form";

interface Draft {
  title: string;
  type: SourceType;
  repositoryId: string;
}

const NewSourceForm = ({ onDone }: { onDone: () => void }) => {
  const { t } = useTranslation("sources");
  const [draft, setDraft] = useState<Draft>({
    repositoryId: NO_REPOSITORY,
    title: "",
    type: "church_book",
  });
  const patch = (changes: Partial<Draft>) => {
    setDraft((current) => ({ ...current, ...changes }));
  };
  const repositories = useRepositoryOptions();
  // A second press while the tree is read again would make it twice.
  const [busy, setBusy] = useState(false);

  const create = async () => {
    setBusy(true);
    const id = await run(
      async () =>
        await mutate((tx) =>
          addSource(tx, {
            repositoryId: draft.repositoryId || null,
            title: draft.title.trim(),
            type: draft.type,
          })
        )
    );
    setBusy(false);
    if (id) {
      onDone();
      navigate({ id, view: "sources" });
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
      <TextField
        autoFocus
        label={t("fields.title")}
        onChange={(title) => {
          patch({ title });
        }}
        required
        value={draft.title}
      />
      <div className="grid gap-3 sm:grid-cols-2">
        <SelectField
          label={t("fields.type")}
          onChange={(type) => {
            patch({ type });
          }}
          options={SOURCE_TYPES.map((type) => ({
            label: t(`domain:sourceType.${type}`),
            value: type,
          }))}
          value={draft.type}
        />
        <SelectField
          label={t("fields.repository")}
          onChange={(repositoryId) => {
            patch({ repositoryId });
          }}
          options={repositories}
          value={draft.repositoryId}
        />
      </div>
      <div className="flex justify-end gap-2" data-slot="form-actions">
        <DialogClose>{t("common:actions.cancel")}</DialogClose>
        <Button
          data-variant="solid"
          disabled={busy || draft.title.trim() === ""}
          type="submit"
        >
          {t("common:actions.create")}
        </Button>
      </div>
    </form>
  );
};

interface NewSourceDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const NewSourceDialog = ({
  open,
  onOpenChange,
}: NewSourceDialogProps) => (
  <Dialog onOpenChange={onOpenChange} open={open}>
    <DialogBackdrop />
    <DialogContent>
      {open ? (
        <NewSourceForm
          onDone={() => {
            onOpenChange(false);
          }}
        />
      ) : null}
    </DialogContent>
  </Dialog>
);
