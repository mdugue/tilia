import { deleteCitation, TRANSCRIPTION_STATUSES } from "@tilia/core";
import { Button } from "@ui-sdk/react/button";
import { DialogDescription, DialogTitle } from "@ui-sdk/react/dialog";
import { XIcon } from "lucide-react";
import { useMemo, useState } from "react";

import { useTranslation } from "../../i18n";
import { confirm } from "../../lib/confirm";
import { run } from "../../lib/run";
import { mutate, useSnapshot } from "../../state/app";
import { DateField } from "../date-field";
import { useTargetLabel } from "../panels/target-label";
import {
  canSaveCitation,
  draftFromCitation,
  draftFromCitationDefaults,
  QUALITY_VALUES,
  saveCitation,
} from "./citation-draft";
import type {
  CitationDefaults,
  CitationDraft,
  LinkDraft,
} from "./citation-draft";
import {
  DialogFooter,
  OptionSelect,
  TextAreaField,
  TextField,
} from "./form-parts";
import { SourcePicker } from "./source-picker";

interface LinkedRecordsProps {
  links: readonly LinkDraft[];
  onRemove: (key: string) => void;
}

const LinkedRecords = ({ links, onRemove }: LinkedRecordsProps) => {
  const { t } = useTranslation("persons");
  const describe = useTargetLabel();
  return (
    <section className="flex flex-col gap-1.5">
      <h3 className="text-sm font-medium">{t("citationEditor.links")}</h3>
      {links.length === 0 ? (
        <p className="text-muted-foreground text-xs">
          {t("citationEditor.noLinks")}
        </p>
      ) : (
        <ul className="flex flex-col gap-1">
          {links.map((link) => (
            <li
              className="border-border bg-elevated flex items-center gap-2 rounded-lg border py-0.5 ps-3 pe-1"
              key={link.key}
            >
              <span className="text-muted-foreground shrink-0 text-xs">
                {t(`domain:targetKind.${link.kind}`)}
              </span>
              <span className="min-w-0 flex-1 truncate">{describe(link)}</span>
              <Button
                aria-label={t("citationEditor.removeLink", {
                  name: describe(link),
                })}
                data-variant="ghost"
                onClick={() => {
                  onRemove(link.key);
                }}
                type="button"
              >
                <XIcon aria-hidden="true" />
              </Button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
};

interface CitationFieldsProps {
  draft: CitationDraft;
  patch: (changes: Partial<CitationDraft>) => void;
}

const CitationFields = ({ draft, patch }: CitationFieldsProps) => {
  const { t } = useTranslation("persons");
  const qualities = useMemo(
    () =>
      QUALITY_VALUES.map((value) => ({
        label: t(`domain:quality.${value}`),
        value,
      })),
    [t]
  );
  const statuses = useMemo(
    () =>
      TRANSCRIPTION_STATUSES.map((value) => ({
        label: t(`domain:transcriptionStatus.${value}`),
        value,
      })),
    [t]
  );
  return (
    <>
      <SourcePicker
        newTitle={draft.newSourceTitle}
        onChange={({ sourceId, newTitle }) => {
          patch({ newSourceTitle: newTitle, sourceId });
        }}
        sourceId={draft.sourceId}
      />
      <div className="grid gap-3 sm:grid-cols-2">
        <TextField
          label={t("citationEditor.page")}
          onChange={(page) => {
            patch({ page });
          }}
          placeholder={t("citationEditor.pagePlaceholder")}
          value={draft.page}
        />
        <OptionSelect
          label={t("citationEditor.quality")}
          onChange={(quality) => {
            patch({ quality });
          }}
          options={qualities}
          value={draft.quality}
        />
      </div>
      <DateField
        label={t("citationEditor.date")}
        onChange={(date) => {
          patch({ date });
        }}
        value={draft.date}
      />
      <TextAreaField
        label={t("citationEditor.transcription")}
        onChange={(transcription) => {
          patch({ transcription });
        }}
        placeholder={t("citationEditor.transcriptionPlaceholder")}
        rows={5}
        value={draft.transcription}
      />
      <div className="grid gap-3 sm:grid-cols-2">
        <OptionSelect
          label={t("citationEditor.transcriptionStatus")}
          onChange={(transcriptionStatus) => {
            patch({ transcriptionStatus });
          }}
          options={statuses}
          value={draft.transcriptionStatus}
        />
        <TextField
          label={t("citationEditor.url")}
          onChange={(url) => {
            patch({ url });
          }}
          placeholder="https://"
          type="url"
          value={draft.url}
        />
      </div>
      <TextAreaField
        label={t("citationEditor.note")}
        onChange={(note) => {
          patch({ note });
        }}
        rows={2}
        value={draft.note}
      />
    </>
  );
};

export interface CitationFormProps {
  citationId?: string;
  defaults?: CitationDefaults;
  onDone: () => void;
}

/** Body of the citation dialog; mounted fresh for every opening. */
export const CitationForm = ({
  citationId,
  defaults,
  onDone,
}: CitationFormProps) => {
  const { t } = useTranslation("persons");
  const snapshot = useSnapshot();
  const [draft, setDraft] = useState<CitationDraft>(
    () =>
      (citationId ? draftFromCitation(snapshot, citationId) : null) ??
      draftFromCitationDefaults(defaults ?? {})
  );
  const patch = (changes: Partial<CitationDraft>) => {
    setDraft((current) => ({ ...current, ...changes }));
  };
  const isNew = !citationId;

  const submit = async () => {
    const saved = await run(
      async () =>
        await mutate((tx) => saveCitation(tx, snapshot, draft, citationId))
    );
    if (saved) {
      onDone();
    }
  };

  const remove = async () => {
    const agreed = await confirm({
      confirmLabel: t("common:actions.delete"),
      description: t("citationEditor.deleteDescription"),
      destructive: true,
      title: t("citationEditor.deleteTitle"),
    });
    if (!(agreed && citationId)) {
      return;
    }
    await run(
      async () => {
        await mutate((tx) => {
          deleteCitation(tx, citationId);
        });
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
          {t(isNew ? "citationEditor.newTitle" : "citationEditor.editTitle")}
        </DialogTitle>
        <DialogDescription>{t("citationEditor.description")}</DialogDescription>
      </div>
      <CitationFields draft={draft} patch={patch} />
      <LinkedRecords
        links={draft.links}
        onRemove={(key) => {
          patch({ links: draft.links.filter((link) => link.key !== key) });
        }}
      />
      <DialogFooter
        canSubmit={canSaveCitation(draft)}
        onDelete={
          isNew
            ? undefined
            : () => {
                void remove();
              }
        }
        submitLabel={t(isNew ? "common:actions.create" : "common:actions.save")}
      />
    </form>
  );
};
