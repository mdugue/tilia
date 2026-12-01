import { SOURCE_TYPES, sources } from "@tilia/core";
import type { Source, SourceType } from "@tilia/core";
import { Button } from "@ui-sdk/react/button";
import { PencilIcon, PlusIcon } from "lucide-react";
import { useMemo, useState } from "react";

import {
  SelectField,
  TextAreaField,
  TextField,
} from "../../components/data-table/toolbar";
import { useLocale, useTranslation } from "../../i18n";
import { run } from "../../lib/run";
import { mutate, useSnapshot } from "../../state/app";
import { listRepositories } from "./grouping";
import { RepositoryDialog } from "./repository-dialog";

const NO_REPOSITORY = "";

type TextKey =
  | "title"
  | "abbreviation"
  | "author"
  | "publication"
  | "callNumber"
  | "text"
  | "note";

type Draft = Record<TextKey, string> & {
  type: SourceType;
  repositoryId: string;
};

const TEXT_KEYS: readonly TextKey[] = [
  "title",
  "abbreviation",
  "author",
  "publication",
  "callNumber",
  "text",
  "note",
];

const draftOf = (source: Source): Draft => ({
  abbreviation: source.abbreviation ?? "",
  author: source.author ?? "",
  callNumber: source.callNumber ?? "",
  note: source.note ?? "",
  publication: source.publication ?? "",
  repositoryId: source.repositoryId ?? NO_REPOSITORY,
  text: source.text ?? "",
  title: source.title,
  type: source.type,
});

const isSame = (a: Draft, b: Draft): boolean =>
  a.type === b.type &&
  a.repositoryId === b.repositoryId &&
  TEXT_KEYS.every((key) => a[key].trim() === b[key].trim());

const valuesOf = (draft: Draft) => ({
  abbreviation: draft.abbreviation.trim() || null,
  author: draft.author.trim() || null,
  callNumber: draft.callNumber.trim() || null,
  note: draft.note.trim() || null,
  publication: draft.publication.trim() || null,
  repositoryId: draft.repositoryId || null,
  text: draft.text.trim() || null,
  title: draft.title.trim(),
  type: draft.type,
});

interface RepositoryFieldProps {
  value: string;
  onChange: (repositoryId: string) => void;
  /** Opens the archive dialog: for the chosen archive, or for a new one. */
  onEdit: (repositoryId: string | null) => void;
}

const RepositoryField = ({ value, onChange, onEdit }: RepositoryFieldProps) => {
  const { t } = useTranslation("sources");
  const snapshot = useSnapshot();
  const locale = useLocale();
  const options = useMemo(
    () => [
      { label: t("fields.noRepository"), value: NO_REPOSITORY },
      ...listRepositories(snapshot, locale).map((entry) => ({
        label: entry.repository.name,
        value: entry.repository.id,
      })),
    ],
    [snapshot, locale, t]
  );
  const chosen = snapshot.repositories.has(value) ? value : NO_REPOSITORY;
  return (
    <div className="flex items-end gap-2">
      <SelectField
        className="min-w-0 flex-1"
        label={t("fields.repository")}
        onChange={onChange}
        options={options}
        value={chosen}
      />
      {chosen === NO_REPOSITORY ? null : (
        <Button
          aria-label={t("repositories.edit")}
          onClick={() => {
            onEdit(chosen);
          }}
        >
          <PencilIcon aria-hidden="true" />
        </Button>
      )}
      <Button
        aria-label={t("repositories.new")}
        onClick={() => {
          onEdit(null);
        }}
      >
        <PlusIcon aria-hidden="true" />
      </Button>
    </div>
  );
};

export interface SourceDraftState {
  draft: Draft;
  patch: (changes: Partial<Draft>) => void;
  dirty: boolean;
  valid: boolean;
  /** Stores the draft; resolves to true once it is written. */
  save: () => Promise<boolean>;
}

/** The draft behind the edit page of a source. */
export const useSourceDraft = (source: Source): SourceDraftState => {
  const { t } = useTranslation("sources");
  const saved = useMemo(() => draftOf(source), [source]);
  const [draft, setDraft] = useState(saved);
  const save = async (): Promise<boolean> =>
    (await run(
      async () => {
        await mutate((tx) => {
          tx.update(sources, source.id, valuesOf(draft));
        });
        return true;
      },
      { success: t("common:feedback.saved") }
    )) === true;
  return {
    dirty: !isSame(draft, saved),
    draft,
    patch: (changes) => {
      setDraft((current) => ({ ...current, ...changes }));
    },
    save,
    valid: draft.title.trim() !== "",
  };
};

type FieldsProps = Pick<SourceDraftState, "draft" | "patch">;

/** All fields of a source, bound to a draft. */
export const SourceFields = ({ draft, patch }: FieldsProps) => {
  const { t } = useTranslation("sources");
  const snapshot = useSnapshot();
  // `undefined` = closed, `null` = a new archive, otherwise the one to edit.
  const [archive, setArchive] = useState<string | null | undefined>();
  const text = (key: TextKey) => ({
    label: t(`fields.${key}`),
    onChange: (value: string) => {
      patch({ [key]: value });
    },
    value: draft[key],
  });

  return (
    <>
      <div className="flex flex-col gap-3">
        <TextField {...text("title")} autoFocus required />
        <div className="grid gap-3 sm:grid-cols-2">
          <TextField {...text("abbreviation")} />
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
          <TextField {...text("author")} />
          <TextField {...text("publication")} />
        </div>
        <div className="grid gap-3 sm:grid-cols-[2fr_1fr]">
          <RepositoryField
            onChange={(repositoryId) => {
              patch({ repositoryId });
            }}
            onEdit={setArchive}
            value={draft.repositoryId}
          />
          <TextField {...text("callNumber")} />
        </div>
        <TextAreaField {...text("text")} />
        <TextAreaField {...text("note")} />
      </div>
      <RepositoryDialog
        onOpenChange={(open) => {
          if (!open) {
            setArchive(undefined);
          }
        }}
        onDeleted={(repositoryId) => {
          if (draft.repositoryId === repositoryId) {
            patch({ repositoryId: NO_REPOSITORY });
          }
        }}
        onSaved={(repositoryId) => {
          patch({ repositoryId });
        }}
        open={archive !== undefined}
        repository={
          archive ? (snapshot.repositories.get(archive) ?? null) : null
        }
      />
    </>
  );
};
