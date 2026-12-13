import { Button } from "@ui-sdk/react/button";
import {
  addCitation,
  citationLinks,
  deleteCitation,
  fromCanonical,
  TRANSCRIPTION_STATUSES,
  updateCitation,
} from "@urahn/core";
import type {
  Citation,
  CitationLink,
  CitationSourceKind,
  TranscriptionStatus,
} from "@urahn/core";
import { ChevronDownIcon, XIcon } from "lucide-react";
import { useMemo, useState } from "react";

import { countChanges } from "../../components/edit-page";
import {
  OPEN_ANSWER,
  useSourceKindOptions,
} from "../../components/panels/evidence";
import {
  Add,
  ChoiceValue,
  DateValue,
  Fact,
  Facts,
  GoneRow,
  RemoveButton,
  TextValue,
  useGone,
  useRowState,
  Value,
} from "../../components/record-field";
import { RecordSection, useEditing } from "../../components/record-page";
import type { RowEdits, RowKind } from "../../components/row-edits";
import { useLocale, useTranslation } from "../../i18n";
import { change } from "../../lib/run";
import { useSnapshot } from "../../state/app";
import { citationsInPageOrder } from "./grouping";
import { ProveFromPerson } from "./prove-panel";
import { RecordLink, useRecordWording } from "./record-link";
import { describeRecord } from "./record-ref";

/** What a citation holds itself, as the fields of its row. */
export interface CitationFields {
  page: string;
  /** The date in canonical notation, `""` for none. */
  date: string;
  transcription: string;
  transcriptionStatus: TranscriptionStatus;
  /** What was read: the original, a copy or a compiled work; `none` open. */
  sourceKind: CitationSourceKind | typeof OPEN_ANSWER;
  url: string;
  note: string;
}

const citationFieldsOf = (citation: Citation): CitationFields => ({
  date: citation.dateValue ?? "",
  note: citation.note ?? "",
  page: citation.page ?? "",
  sourceKind: citation.sourceKind ?? OPEN_ANSWER,
  transcription: citation.transcription ?? "",
  transcriptionStatus: citation.transcriptionStatus,
  url: citation.url ?? "",
});

/** The citations of a source as rows that are edited in place. */
export const CITATION_ROWS: RowKind<CitationFields> = {
  storedOf: (snapshot, id) => {
    const citation = snapshot.citations.get(id);
    return citation ? citationFieldsOf(citation) : null;
  },
  write: (tx, _snapshot, id, fields) => {
    updateCitation(tx, id, {
      date: fields.date ? fromCanonical(fields.date) : null,
      note: fields.note.trim() || null,
      page: fields.page.trim() || null,
      // An answer replaces what a file said about the citation (D-98).
      ...(fields.sourceKind === OPEN_ANSWER
        ? { sourceKind: null }
        : { quality: null, sourceKind: fields.sourceKind }),
      transcription: fields.transcription.trim() || null,
      transcriptionStatus: fields.transcriptionStatus,
      url: fields.url.trim() || null,
    });
  },
};

/** How many statements a citation names before the rest is asked for. */
const PROVES_SHOWN = 12;

interface ProvesProps {
  citation: Citation;
  links: readonly CitationLink[];
}

/** What a citation proves: the records it is linked to. */
const Proves = ({ citation, links }: ProvesProps) => {
  const { t } = useTranslation("sources");
  const editing = useEditing();
  const snapshot = useSnapshot();
  const wording = useRecordWording();
  const gone = useGone(
    "citationLinks",
    (row) => row.citationId === citation.id
  );
  const nameOf = (link: Pick<CitationLink, "targetId" | "targetKind">) =>
    describeRecord(
      snapshot,
      { id: link.targetId, kind: link.targetKind },
      wording
    ).label;
  const [all, setAll] = useState(false);
  const adding = editing ? <ProveFromPerson citation={citation} /> : null;
  if (links.length === 0 && gone.length === 0) {
    return (
      <div className="flex flex-col">
        <Value>
          <span className="text-muted-foreground">
            {t("citations.unlinked")}
          </span>
        </Value>
        {adding}
      </div>
    );
  }
  // A chart can prove hundreds of statements: the first stand, the rest
  // follow on request, with their number on the button.
  const shown = all ? links : links.slice(0, PROVES_SHOWN);
  const more = links.length - shown.length;
  return (
    <div className="flex min-h-(--urahn-control-height) flex-col justify-center gap-1 py-1">
      <ul className="m-0 flex list-none flex-wrap items-center gap-x-3 gap-y-1 p-0">
        {shown.map((link) => (
          <li className="flex min-w-0 items-center gap-0.5" key={link.id}>
            <RecordLink
              className="text-sm"
              target={{ id: link.targetId, kind: link.targetKind }}
            />
            {link.informant ? (
              <span className="text-muted-foreground text-xs">
                {t(`domain:informant.${link.informant}`)}
              </span>
            ) : null}
            {editing ? (
              <Button
                aria-label={t("citations.unlink", { name: nameOf(link) })}
                className="size-6 p-0"
                data-variant="ghost"
                onClick={() => {
                  void change((tx) => {
                    tx.remove(citationLinks, link.id);
                  });
                }}
              >
                <XIcon aria-hidden="true" />
              </Button>
            ) : null}
          </li>
        ))}
        {more > 0 ? (
          <li>
            <Button
              className="h-auto px-1 py-0 text-sm"
              data-variant="ghost"
              onClick={() => {
                setAll(true);
              }}
            >
              {t("citations.moreProves", { count: more })}
            </Button>
          </li>
        ) : null}
      </ul>
      {gone.map(({ row, restore }) => (
        <GoneRow as="div" key={row.id} restore={restore}>
          {nameOf(row)}
        </GoneRow>
      ))}
      {adding}
    </div>
  );
};

interface CitationHeadProps {
  citation: Citation;
  fields: CitationFields;
  stored: CitationFields;
  name: string;
  fresh: boolean;
  patch: (changes: Partial<CitationFields>) => void;
}

/**
 * Page and date of a citation, and while editing its one button at the
 * end of the line (D-102).
 */
const CitationHead = ({
  citation,
  fields,
  stored,
  name,
  fresh,
  patch,
}: CitationHeadProps) => {
  const { t } = useTranslation("sources");
  const editing = useEditing();
  return (
    <div
      className={`grid gap-x-3 ${editing ? "grid-cols-[minmax(0,3fr)_minmax(0,2fr)_var(--row-end)]" : "grid-cols-[minmax(0,3fr)_minmax(0,2fr)]"}`}
    >
      {editing ? (
        <TextValue
          autoFocus={fresh}
          className="font-medium"
          label={t("persons:citationEditor.page")}
          onChange={(page) => {
            patch({ page });
          }}
          placeholder={t("persons:citationEditor.pagePlaceholder")}
          saved={stored.page}
          value={fields.page}
        />
      ) : (
        <Value>
          <span className="font-medium">{name}</span>
        </Value>
      )}
      <DateValue
        label={t("persons:citationEditor.date")}
        onChange={(date) => {
          patch({ date });
        }}
        saved={stored.date}
        value={fields.date}
      />
      {editing ? (
        <span className="flex items-center justify-center">
          <RemoveButton
            label={t("persons:evidence.remove", { name })}
            onClick={() => {
              void change((tx) => {
                deleteCitation(tx, citation.id);
              });
            }}
          />
        </span>
      ) : null}
    </div>
  );
};

interface CitationRowProps {
  citation: Citation;
  edits: RowEdits<CitationFields>;
  /** The row was just added: the cursor starts in its first field. */
  fresh: boolean;
}

const CitationRow = ({ citation, edits, fresh }: CitationRowProps) => {
  const { t } = useTranslation("sources");
  const editing = useEditing();
  const snapshot = useSnapshot();
  const [more, setMore] = useState(false);
  const sourceKindOptions = useSourceKindOptions();
  const stored = citationFieldsOf(citation);
  const fields = edits.of(citation.id, stored);
  const links = snapshot.citationLinksByCitation.get(citation.id) ?? [];
  const state = useRowState(
    citation.id,
    links.map((link) => link.id)
  );
  const patch = (changes: Partial<CitationFields>) => {
    edits.patch(citation.id, stored, changes);
  };
  const edited = editing && countChanges(fields, stored) > 0;
  const name = fields.page.trim() || t("citations.noPage");
  // A fact without a value takes no room, in either state, until it is
  // asked for: so the row is the same before and after "Edit".
  const shows = (filled: boolean) => filled || (editing && more);
  const hidden =
    fields.transcriptionStatus === "manual" ||
    fields.url.trim() === "" ||
    fields.note.trim() === "";

  return (
    <li
      aria-label={name}
      className="flex flex-col gap-0.5 py-3 first:pt-0"
      data-row={state ?? (edited ? "changed" : undefined)}
    >
      <CitationHead
        citation={citation}
        fields={fields}
        fresh={fresh}
        name={name}
        patch={patch}
        stored={stored}
      />
      <TextValue
        label={t("persons:citationEditor.transcription")}
        look="quote"
        multiline
        onChange={(transcription) => {
          patch({ transcription });
        }}
        placeholder={t("persons:citationEditor.transcriptionPlaceholder")}
        saved={stored.transcription}
        value={fields.transcription}
      />
      <Facts>
        <Fact
          empty={fields.sourceKind === OPEN_ANSWER && citation.quality === null}
          label={t("persons:evidence.sourceKind")}
        >
          {!editing &&
          fields.sourceKind === OPEN_ANSWER &&
          citation.quality !== null ? (
            <Value>
              {t("persons:evidence.fromFile", {
                quality: t(`domain:quality.${citation.quality}`),
              })}
            </Value>
          ) : (
            <ChoiceValue
              label={t("persons:evidence.sourceKind")}
              onChange={(sourceKind) => {
                patch({ sourceKind });
              }}
              options={sourceKindOptions}
              saved={stored.sourceKind}
              silent={OPEN_ANSWER}
              value={fields.sourceKind}
            />
          )}
        </Fact>
        <Fact label={t("citations.proves")}>
          <Proves citation={citation} links={links} />
        </Fact>
        {shows(fields.transcriptionStatus !== "manual") ? (
          <Fact label={t("persons:citationEditor.transcriptionStatus")}>
            <ChoiceValue
              label={t("persons:citationEditor.transcriptionStatus")}
              onChange={(transcriptionStatus) => {
                patch({ transcriptionStatus });
              }}
              options={TRANSCRIPTION_STATUSES.map((value) => ({
                label: t(`domain:transcriptionStatus.${value}`),
                value,
              }))}
              saved={stored.transcriptionStatus}
              value={fields.transcriptionStatus}
            />
          </Fact>
        ) : null}
        {shows(fields.url.trim() !== "") ? (
          <Fact label={t("persons:citationEditor.url")}>
            {editing ? (
              <TextValue
                label={t("persons:citationEditor.url")}
                onChange={(url) => {
                  patch({ url });
                }}
                placeholder="https://"
                saved={stored.url}
                value={fields.url}
              />
            ) : (
              <Value>
                <a
                  className="text-primary hover:underline"
                  href={fields.url}
                  rel="noopener noreferrer"
                  target="_blank"
                >
                  {fields.url}
                </a>
              </Value>
            )}
          </Fact>
        ) : null}
        {shows(fields.note.trim() !== "") ? (
          <Fact label={t("persons:citationEditor.note")}>
            <TextValue
              label={t("persons:citationEditor.note")}
              multiline
              onChange={(note) => {
                patch({ note });
              }}
              saved={stored.note}
              value={fields.note}
            />
          </Fact>
        ) : null}
      </Facts>
      {editing && hidden && !more ? (
        <div>
          <Button
            className="-ms-2"
            data-variant="ghost"
            onClick={() => {
              setMore(true);
            }}
          >
            <ChevronDownIcon aria-hidden="true" />
            {t("citations.more")}
          </Button>
        </div>
      ) : null}
    </li>
  );
};

interface SourceCitationsProps {
  sourceId: string;
  edits: RowEdits<CitationFields>;
}

/**
 * The findings recorded from one source, in page order. Reading: each one
 * with its wording and what it proves. Editing: the same rows as fields,
 * so an entry is typed up with the scan beside it.
 */
export const SourceCitations = ({ sourceId, edits }: SourceCitationsProps) => {
  const { t } = useTranslation("sources");
  const editing = useEditing();
  const snapshot = useSnapshot();
  const locale = useLocale();
  const [fresh, setFresh] = useState<string | null>(null);
  const citations = useMemo(
    () => citationsInPageOrder(snapshot, sourceId, locale),
    [snapshot, sourceId, locale]
  );
  const gone = useGone("citations", (row) => row.sourceId === sourceId);
  const add = async () => {
    const id = await change((tx) => addCitation(tx, { sourceId }));
    if (id) {
      setFresh(id);
    }
  };

  return (
    <RecordSection
      count={citations.length}
      term="beleg"
      title={t("citations.title")}
    >
      {citations.length === 0 && gone.length === 0 ? (
        <p className="text-muted-foreground m-0 text-sm leading-7">
          {t("citations.empty")}
        </p>
      ) : (
        <ul className="divide-border m-0 flex list-none flex-col divide-y p-0">
          {citations.map((citation) => (
            <CitationRow
              citation={citation}
              edits={edits}
              fresh={editing && fresh === citation.id}
              key={citation.id}
            />
          ))}
          {gone.map(({ row, restore }) => (
            <GoneRow key={row.id} restore={restore}>
              {row.page || t("citations.noPage")}
            </GoneRow>
          ))}
        </ul>
      )}
      {editing ? (
        <Add
          label={t("citations.add")}
          onAdd={() => {
            void add();
          }}
        />
      ) : null}
    </RecordSection>
  );
};
