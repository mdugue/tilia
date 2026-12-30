import { Button } from "@ui-sdk/react/button";
import {
  Dialog,
  DialogBackdrop,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@ui-sdk/react/dialog";
import { addRepository, deleteRepository, repositories } from "@urahn/core";
import type { Repository } from "@urahn/core";
import { MergeIcon } from "lucide-react";
import { useState } from "react";

import { TextAreaField, TextField } from "../../components/data-table/toolbar";
import { DialogFooter } from "../../components/editors/form-parts";
import { useTranslation } from "../../i18n";
import { confirm } from "../../lib/confirm";
import { run } from "../../lib/run";
import { mutate, useSnapshot } from "../../state/app";
import { openMergeWith } from "../sanity/duplicates/open";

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
  onDeleted: (repositoryId: string) => void;
  onDone: () => void;
}

const RepositoryForm = ({
  repository,
  onSaved,
  onDeleted,
  onDone,
}: RepositoryFormProps) => {
  const { t } = useTranslation("sources");
  const snapshot = useSnapshot();
  const [draft, setDraft] = useState(() => draftOf(repository));
  const patch = (changes: Partial<Draft>) => {
    setDraft((current) => ({ ...current, ...changes }));
  };

  // A second press while the tree is read again would make it twice.
  const [busy, setBusy] = useState(false);

  const store = async () => {
    setBusy(true);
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
    setBusy(false);
    return id;
  };
  const save = async () => {
    const id = await store();
    if (id) {
      onSaved(id);
    }
  };
  /** What was typed is kept; the sources follow the archive that stays. */
  const mergeWithOther = async () => {
    const id = await store();
    if (id) {
      onDone();
      openMergeWith({ id, kind: "repository", onMerged: onSaved });
    }
  };

  const remove = async (target: Repository) => {
    const count = snapshot.sourcesByRepository.get(target.id)?.length ?? 0;
    const agreed = await confirm({
      description:
        count > 0 ? t("repositories.delete.description", { count }) : undefined,
      destructive: true,
      title: t("repositories.delete.title", { name: target.name }),
    });
    if (!agreed) {
      return;
    }
    const done = await run(
      async () => {
        await mutate((tx) => {
          deleteRepository(tx, target.id);
        });
        return true;
      },
      { success: t("common:feedback.deleted") }
    );
    if (done) {
      onDeleted(target.id);
    }
  };

  return (
    <form
      className="flex flex-col gap-4"
      // "www.archiv.de" from a file is kept as it is, and blocks nothing.
      noValidate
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
      {repository && snapshot.repositories.size > 1 ? (
        <Button
          className="self-start"
          data-variant="ghost"
          disabled={draft.name.trim() === ""}
          onClick={() => {
            void mergeWithOther();
          }}
        >
          <MergeIcon aria-hidden="true" />
          {t("duplicates:with.action")}
        </Button>
      ) : null}
      <DialogFooter
        canSubmit={!busy && draft.name.trim() !== ""}
        onDelete={
          repository
            ? () => {
                void remove(repository);
              }
            : undefined
        }
        submitLabel={t("common:actions.apply")}
      />
    </form>
  );
};

interface RepositoryDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Edit this archive; leave out to create one. */
  repository?: Repository | null;
  onSaved?: (repositoryId: string) => void;
  onDeleted?: (repositoryId: string) => void;
}

export const RepositoryDialog = ({
  open,
  onOpenChange,
  repository = null,
  onSaved,
  onDeleted,
}: RepositoryDialogProps) => (
  <Dialog onOpenChange={onOpenChange} open={open}>
    <DialogBackdrop />
    <DialogContent>
      {open ? (
        <RepositoryForm
          key={repository?.id ?? "new"}
          onDeleted={(repositoryId) => {
            onDeleted?.(repositoryId);
            onOpenChange(false);
          }}
          onDone={() => {
            onOpenChange(false);
          }}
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
