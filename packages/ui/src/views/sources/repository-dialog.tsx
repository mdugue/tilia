import { addRepository, repositories } from "@tilia/core";
import type { Repository } from "@tilia/core";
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

import { TextAreaField, TextField } from "../../components/data-table/toolbar";
import { useTranslation } from "../../i18n";
import { run } from "../../lib/run";
import { mutate } from "../../state/app";

interface Draft {
  name: string;
  address: string;
  url: string;
  email: string;
  phone: string;
  note: string;
}

const draftOf = (repository: Repository | null): Draft => ({
  address: repository?.address ?? "",
  email: repository?.email ?? "",
  name: repository?.name ?? "",
  note: repository?.note ?? "",
  phone: repository?.phone ?? "",
  url: repository?.url ?? "",
});

const valuesOf = (draft: Draft) => ({
  address: draft.address.trim() || null,
  email: draft.email.trim() || null,
  name: draft.name.trim(),
  note: draft.note.trim() || null,
  phone: draft.phone.trim() || null,
  url: draft.url.trim() || null,
});

interface RepositoryFormProps {
  repository: Repository | null;
  onSaved: (repositoryId: string) => void;
}

const RepositoryForm = ({ repository, onSaved }: RepositoryFormProps) => {
  const { t } = useTranslation("sources");
  const [draft, setDraft] = useState(() => draftOf(repository));
  const patch = (changes: Partial<Draft>) => {
    setDraft((current) => ({ ...current, ...changes }));
  };

  const save = async () => {
    const id = await run(
      async () =>
        await mutate((tx) => {
          if (repository) {
            tx.update(repositories, repository.id, valuesOf(draft));
            return repository.id;
          }
          return addRepository(tx, valuesOf(draft));
        })
    );
    if (id) {
      onSaved(id);
    }
  };

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        void save();
      }}
    >
      <div>
        <DialogTitle>
          {repository ? t("repositories.edit") : t("repositories.new")}
        </DialogTitle>
        <DialogDescription>{t("repositories.description")}</DialogDescription>
      </div>
      <TextField
        autoFocus
        label={t("repositories.fields.name")}
        onChange={(name) => {
          patch({ name });
        }}
        required
        value={draft.name}
      />
      <TextAreaField
        label={t("repositories.fields.address")}
        onChange={(address) => {
          patch({ address });
        }}
        value={draft.address}
      />
      <div className="grid gap-3 sm:grid-cols-2">
        <TextField
          label={t("repositories.fields.url")}
          onChange={(url) => {
            patch({ url });
          }}
          type="url"
          value={draft.url}
        />
        <TextField
          label={t("repositories.fields.email")}
          onChange={(email) => {
            patch({ email });
          }}
          type="email"
          value={draft.email}
        />
        <TextField
          label={t("repositories.fields.phone")}
          onChange={(phone) => {
            patch({ phone });
          }}
          type="tel"
          value={draft.phone}
        />
      </div>
      <TextAreaField
        label={t("repositories.fields.note")}
        onChange={(note) => {
          patch({ note });
        }}
        value={draft.note}
      />
      <div className="flex justify-end gap-2">
        <DialogClose>{t("common:actions.cancel")}</DialogClose>
        <Button
          data-variant="solid"
          disabled={draft.name.trim() === ""}
          type="submit"
        >
          {repository ? t("common:actions.save") : t("common:actions.create")}
        </Button>
      </div>
    </form>
  );
};

interface RepositoryDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Edit this archive; leave out to create one. */
  repository?: Repository | null;
  onSaved?: (repositoryId: string) => void;
}

export const RepositoryDialog = ({
  open,
  onOpenChange,
  repository = null,
  onSaved,
}: RepositoryDialogProps) => (
  <Dialog onOpenChange={onOpenChange} open={open}>
    <DialogBackdrop />
    <DialogContent>
      {open ? (
        <RepositoryForm
          key={repository?.id ?? "new"}
          onSaved={(repositoryId) => {
            onSaved?.(repositoryId);
            onOpenChange(false);
          }}
          repository={repository}
        />
      ) : null}
    </DialogContent>
  </Dialog>
);
