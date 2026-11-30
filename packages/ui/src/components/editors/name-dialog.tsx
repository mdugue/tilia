import { NAME_TYPES } from "@tilia/core";
import { confirm } from "@ui-sdk/react/alert-dialog";
import {
  Dialog,
  DialogBackdrop,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@ui-sdk/react/dialog";
import { Switch, SwitchThumb } from "@ui-sdk/react/switch";
import { useMemo, useState } from "react";

import { useTranslation } from "../../i18n";
import { useLabels } from "../../lib/labels";
import { run } from "../../lib/run";
import { mutate, useSnapshot } from "../../state/app";
import { DialogFooter, OptionSelect, TextField } from "./form-parts";
import {
  draftFromName,
  emptyNameDraft,
  givenNamesOf,
  hasNameParts,
  isCallNameConsistent,
  removeName,
  saveName,
} from "./name-draft";
import type { NameDraft } from "./name-draft";

interface CallNameFieldProps {
  draft: NameDraft;
  patch: (changes: Partial<NameDraft>) => void;
}

const CallNameField = ({ draft, patch }: CallNameFieldProps) => {
  const { t } = useTranslation("persons");
  const candidates = givenNamesOf(draft.given);
  const consistent = isCallNameConsistent(draft);
  return (
    <div className="flex flex-col gap-1.5">
      <TextField
        description={
          <span className={consistent ? "" : "text-warning"}>
            {t(
              consistent
                ? "nameEditor.callNameHint"
                : "nameEditor.callNameWarning"
            )}
          </span>
        }
        label={t("name.callName")}
        onChange={(callName) => {
          patch({ callName });
        }}
        value={draft.callName}
      />
      {candidates.length > 1 ? (
        <div className="flex flex-wrap gap-1">
          {candidates.map((candidate) => (
            <button
              aria-pressed={candidate === draft.callName.trim()}
              className="border-border hover:bg-muted aria-pressed:bg-accent-soft aria-pressed:text-primary rounded-full border px-2.5 py-0.5 text-xs"
              key={candidate}
              onClick={() => {
                patch({
                  callName:
                    candidate === draft.callName.trim() ? "" : candidate,
                });
              }}
              type="button"
            >
              {candidate}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
};

interface NameFieldsProps extends CallNameFieldProps {
  /** The only or current primary name cannot be demoted directly. */
  primaryLocked: boolean;
}

const NameFields = ({ draft, patch, primaryLocked }: NameFieldsProps) => {
  const { t } = useTranslation("persons");
  const types = useMemo(
    () =>
      NAME_TYPES.map((type) => ({
        label: t(`domain:nameType.${type}`),
        value: type,
      })),
    [t]
  );
  return (
    <>
      <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
        <TextField
          label={t("name.prefix")}
          onChange={(prefix) => {
            patch({ prefix });
          }}
          placeholder={t("nameEditor.prefixPlaceholder")}
          value={draft.prefix}
        />
        <TextField
          autoFocus
          label={t("name.given")}
          onChange={(given) => {
            patch({ given });
          }}
          value={draft.given}
        />
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <CallNameField draft={draft} patch={patch} />
        <TextField
          label={t("name.nickname")}
          onChange={(nickname) => {
            patch({ nickname });
          }}
          value={draft.nickname}
        />
      </div>
      <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,2fr)_minmax(0,1fr)]">
        <TextField
          label={t("name.surnamePrefix")}
          onChange={(surnamePrefix) => {
            patch({ surnamePrefix });
          }}
          placeholder={t("nameEditor.surnamePrefixPlaceholder")}
          value={draft.surnamePrefix}
        />
        <TextField
          label={t("name.surname")}
          onChange={(surname) => {
            patch({ surname });
          }}
          value={draft.surname}
        />
        <TextField
          label={t("name.suffix")}
          onChange={(suffix) => {
            patch({ suffix });
          }}
          placeholder={t("nameEditor.suffixPlaceholder")}
          value={draft.suffix}
        />
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <OptionSelect
          label={t("name.type")}
          onChange={(type) => {
            patch({ type });
          }}
          options={types}
          value={draft.type}
        />
        <TextField
          description={t("nameEditor.languageHint")}
          label={t("name.language")}
          onChange={(language) => {
            patch({ language });
          }}
          placeholder="de, la, pl …"
          value={draft.language}
        />
      </div>
      <label className="flex items-center gap-3">
        <Switch
          checked={draft.isPrimary}
          disabled={primaryLocked}
          onCheckedChange={(isPrimary: boolean) => {
            patch({ isPrimary });
          }}
        >
          <SwitchThumb />
        </Switch>
        <span className="flex flex-col">
          <span className="text-sm font-medium">{t("name.primary")}</span>
          <span className="text-muted-foreground text-xs">
            {t(
              primaryLocked
                ? "nameEditor.primaryLocked"
                : "nameEditor.primaryHint"
            )}
          </span>
        </span>
      </label>
    </>
  );
};

interface NameFormProps {
  personId: string;
  nameId?: string;
  onDone: () => void;
}

const NameForm = ({ personId, nameId, onDone }: NameFormProps) => {
  const { t } = useTranslation("persons");
  const snapshot = useSnapshot();
  const labels = useLabels();
  const names = snapshot.namesByPerson.get(personId) ?? [];
  const existing = names.find((name) => name.id === nameId);
  const [draft, setDraft] = useState<NameDraft>(() =>
    existing ? draftFromName(existing) : emptyNameDraft(names.length === 0)
  );
  const patch = (changes: Partial<NameDraft>) => {
    setDraft((current) => ({ ...current, ...changes }));
  };
  const primaryLocked = existing?.isPrimary === true || names.length === 0;
  const canDelete = existing !== undefined && names.length > 1;

  const submit = async () => {
    const saved = await run(
      async () =>
        await mutate((tx) =>
          saveName(tx, snapshot, personId, draft, existing?.id)
        )
    );
    if (saved) {
      onDone();
    }
  };

  const remove = async () => {
    const agreed = await confirm({
      confirmLabel: t("common:actions.delete"),
      description: t("nameEditor.deleteDescription"),
      title: t("nameEditor.deleteTitle"),
    });
    if (!(agreed && existing)) {
      return;
    }
    await run(
      async () => {
        await mutate((tx) => removeName(tx, snapshot, personId, existing.id));
      },
      { success: t("common:feedback.deleted") }
    );
    onDone();
  };

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        event.stopPropagation();
        void submit();
      }}
    >
      <div>
        <DialogTitle>
          {t(existing ? "nameEditor.editTitle" : "nameEditor.newTitle")}
        </DialogTitle>
        <DialogDescription>{labels.person(personId)}</DialogDescription>
      </div>
      <NameFields draft={draft} patch={patch} primaryLocked={primaryLocked} />
      <DialogFooter
        canSubmit={hasNameParts(draft)}
        onDelete={
          canDelete
            ? () => {
                void remove();
              }
            : undefined
        }
        submitLabel={t(existing ? "common:actions.save" : "common:actions.add")}
      />
    </form>
  );
};

export interface NameDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  personId: string;
  /** Edit this name; without it a further name is added. */
  nameId?: string;
}

/** Adds or edits one name variant of a person, with all its parts. */
export const NameDialog = ({
  open,
  onOpenChange,
  personId,
  nameId,
}: NameDialogProps) => (
  <Dialog onOpenChange={onOpenChange} open={open}>
    <DialogBackdrop />
    <DialogContent>
      {open ? (
        <NameForm
          key={nameId ?? "new"}
          nameId={nameId}
          onDone={() => {
            onOpenChange(false);
          }}
          personId={personId}
        />
      ) : null}
    </DialogContent>
  </Dialog>
);
