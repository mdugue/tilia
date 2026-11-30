import { SOURCE_TYPES, sources } from "@tilia/core";
import type { Source, SourceType } from "@tilia/core";
import { Button } from "@ui-sdk/react/button";
import { PlusIcon } from "lucide-react";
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
  onCreate: () => void;
}

const RepositoryField = ({
  value,
  onChange,
  onCreate,
}: RepositoryFieldProps) => {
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
  return (
    <div className="flex items-end gap-2">
      <SelectField
        className="min-w-0 flex-1"
        label={t("fields.repository")}
        onChange={onChange}
        options={options}
        value={snapshot.repositories.has(value) ? value : NO_REPOSITORY}
      />
      <Button aria-label={t("repositories.new")} onClick={onCreate}>
        <PlusIcon aria-hidden="true" />
      </Button>
    </div>
  );
};

/** All fields of a source. Mount with a key that changes when the row does. */
export const SourceForm = ({ source }: { source: Source }) => {
  const { t } = useTranslation("sources");
  const saved = useMemo(() => draftOf(source), [source]);
  const [draft, setDraft] = useState(saved);
  const [creatingRepository, setCreatingRepository] = useState(false);
  const patch = (changes: Partial<Draft>) => {
    setDraft((current) => ({ ...current, ...changes }));
  };
  const text = (key: TextKey) => ({
    label: t(`fields.${key}`),
    onChange: (value: string) => {
      patch({ [key]: value });
    },
    value: draft[key],
  });
  const dirty = !isSame(draft, saved);
  const valid = draft.title.trim() !== "";

  const save = async () => {
    await run(
      async () => {
        await mutate((tx) => {
          tx.update(sources, source.id, valuesOf(draft));
        });
      },
      { success: t("common:feedback.saved") }
    );
  };

  return (
    <>
      <form
        className="flex flex-col gap-3"
        onSubmit={(event) => {
          event.preventDefault();
          if (dirty && valid) {
            void save();
          }
        }}
      >
        <TextField {...text("title")} required />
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
            onCreate={() => {
              setCreatingRepository(true);
            }}
            value={draft.repositoryId}
          />
          <TextField {...text("callNumber")} />
        </div>
        <TextAreaField {...text("text")} />
        <TextAreaField {...text("note")} />
        <div className="flex justify-end gap-2">
          <Button
            disabled={!dirty}
            onClick={() => {
              setDraft(saved);
            }}
          >
            {t("registers:form.reset")}
          </Button>
          <Button
            data-variant="solid"
            disabled={!(dirty && valid)}
            type="submit"
          >
            {t("common:actions.save")}
          </Button>
        </div>
      </form>
      <RepositoryDialog
        onOpenChange={setCreatingRepository}
        onSaved={(repositoryId) => {
          patch({ repositoryId });
        }}
        open={creatingRepository}
      />
    </>
  );
};
