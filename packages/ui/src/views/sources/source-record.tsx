import { Button } from "@ui-sdk/react/button";
import { SOURCE_TYPES } from "@urahn/core";
import type { Source } from "@urahn/core";
import { PencilIcon, PlusIcon } from "lucide-react";
import { useMemo, useState } from "react";

import { mergeFields } from "../../components/edit-session";
import type { FieldDraft } from "../../components/edit-session";
import { RecordNotes } from "../../components/panels/record-evidence";
import { deleteRecord } from "../../components/record-actions";
import {
  ChoiceValue,
  Fact,
  Facts,
  TextValue,
  Value,
} from "../../components/record-field";
import {
  RecordBlock,
  RecordPage,
  RecordSection,
  RecordTitle,
  SectionCrumb,
} from "../../components/record-page";
import { useRowEdits } from "../../components/row-edits";
import { useLocale, useTranslation } from "../../i18n";
import { useSnapshot } from "../../state/app";
import {
  flattenGroups,
  groupSources,
  sourceEntries,
  listRepositories,
  sourceOrder,
} from "./grouping";
import { CITATION_ROWS, SourceCitations } from "./source-citations";
import {
  NO_REPOSITORY,
  SourceArchiveDialog,
  useSourceDraft,
} from "./source-form";
import type { ArchiveRequest, SourceTextKey } from "./source-form";
import { SourceScan } from "./source-scan";

interface SourceRecordProps {
  source: Source;
  editing: boolean;
}

/**
 * A source, for reading and for editing. Its scans stand beside the text
 * in both states; while editing, title, facts and citations are fields in
 * the places where they are read.
 */
export const SourceRecord = ({ source, editing }: SourceRecordProps) => {
  const { t } = useTranslation("sources");
  const snapshot = useSnapshot();
  const locale = useLocale();
  const form = useSourceDraft(source, editing);
  const citationEdits = useRowEdits(CITATION_ROWS, editing);
  const [archive, setArchive] = useState<ArchiveRequest>();
  const { draft, patch, saved } = form;
  const repositories = useMemo(
    () => [
      { label: t("fields.noRepository"), value: NO_REPOSITORY },
      ...listRepositories(snapshot, locale).map((entry) => ({
        label: entry.repository.name,
        value: entry.repository.id,
      })),
    ],
    [snapshot, locale, t]
  );
  const repositoryId = snapshot.repositories.has(draft.repositoryId)
    ? draft.repositoryId
    : NO_REPOSITORY;
  const repository = snapshot.repositories.get(repositoryId);
  const address = [repository?.address, repository?.url, repository?.email]
    .filter(Boolean)
    .join("\n");
  const fields: FieldDraft = {
    ...mergeFields(form, citationEdits),
    problem: draft.title.trim() === "" ? t("problems.title") : null,
  };
  const text = (key: SourceTextKey) => ({
    label: t(`fields.${key}`),
    onChange: (value: string) => {
      patch({ [key]: value });
    },
    saved: saved[key],
    value: draft[key],
  });
  const target = { id: source.id, kind: "source" } as const;

  return (
    <RecordPage
      core={<SourceScan source={source} />}
      crumb={<SectionCrumb section="sources" />}
      defaultOrder={() =>
        sourceOrder(
          flattenGroups(
            groupSources(snapshot, sourceEntries(snapshot), null, locale)
          )
        )
      }
      editing={editing}
      fields={fields}
      id={source.id}
      layout="side"
      onDelete={async () => {
        await deleteRecord("source", source.id);
      }}
      section="sources"
      subtitle={t(`domain:sourceType.${source.type}`)}
      title={draft.title.trim() || source.title}
    >
      <RecordBlock>
        <header className="flex flex-col gap-0.5 pb-2">
          <RecordTitle id={source.id} section="sources">
            <TextValue {...text("title")} look="title" required />
          </RecordTitle>
          <TextValue {...text("text")} look="prose" multiline />
        </header>
      </RecordBlock>
      <RecordSection title={t("sections.facts")}>
        <Facts>
          <Fact label={t("fields.type")}>
            <ChoiceValue
              label={t("fields.type")}
              onChange={(type) => {
                patch({ type });
              }}
              options={SOURCE_TYPES.map((type) => ({
                label: t(`domain:sourceType.${type}`),
                value: type,
              }))}
              saved={saved.type}
              value={draft.type}
            />
          </Fact>
          <Fact
            empty={draft.abbreviation.trim() === ""}
            label={t("fields.abbreviation")}
          >
            <TextValue {...text("abbreviation")} />
          </Fact>
          <Fact empty={draft.author.trim() === ""} label={t("fields.author")}>
            <TextValue {...text("author")} />
          </Fact>
          <Fact
            empty={draft.publication.trim() === ""}
            label={t("fields.publication")}
          >
            <TextValue {...text("publication")} />
          </Fact>
          <Fact
            empty={repositoryId === NO_REPOSITORY}
            label={t("fields.repository")}
          >
            <div className="flex min-w-0 items-center gap-1.5">
              <ChoiceValue
                label={t("fields.repository")}
                open
                onChange={(next) => {
                  patch({ repositoryId: next });
                }}
                options={repositories}
                saved={saved.repositoryId}
                silent={NO_REPOSITORY}
                value={repositoryId}
              />
              {editing && repositoryId !== NO_REPOSITORY ? (
                <Button
                  aria-label={t("repositories.edit")}
                  data-variant="ghost"
                  onClick={() => {
                    setArchive(repositoryId);
                  }}
                >
                  <PencilIcon aria-hidden="true" />
                </Button>
              ) : null}
              {editing ? (
                <Button
                  aria-label={t("repositories.new")}
                  data-variant="ghost"
                  onClick={() => {
                    setArchive(null);
                  }}
                >
                  <PlusIcon aria-hidden="true" />
                </Button>
              ) : null}
            </div>
          </Fact>
          {address ? (
            <Fact label={t("repositories.fields.address")}>
              <Value>{address}</Value>
            </Fact>
          ) : null}
          <Fact
            empty={draft.callNumber.trim() === ""}
            label={t("fields.callNumber")}
          >
            <TextValue {...text("callNumber")} className="max-w-64" />
          </Fact>
        </Facts>
      </RecordSection>
      <SourceCitations edits={citationEdits} sourceId={source.id} />
      <RecordNotes
        hasOwn={draft.note.trim() !== ""}
        own={<TextValue {...text("note")} look="prose" multiline />}
        target={target}
      />
      {editing ? (
        <SourceArchiveDialog
          archive={archive}
          draft={draft}
          onClose={() => {
            setArchive(undefined);
          }}
          patch={patch}
        />
      ) : null}
    </RecordPage>
  );
};
