import { Button } from "@ui-sdk/react/button";
import { Collapsible, CollapsiblePanel } from "@ui-sdk/react/collapsible";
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
import type { ReactNode } from "react";

import { countChanges } from "../../components/edit-page";
import { IconButton } from "../../components/icon-button";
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
import { useLabels } from "../../lib/labels";
import { change } from "../../lib/run";
import { useSnapshot } from "../../state/app";
import { citationsInPageOrder } from "./grouping";
import { ProveFromPerson } from "./prove-panel";
import { RecordLink, useRecordWording } from "./record-link";
import { describeRecord, groupProved } from "./record-ref";
import type { ProvedClaim } from "./record-ref";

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

/** How many records a citation names before the rest is asked for. */
const PROVES_SHOWN = 8;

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
  const labels = useLabels();
  const claimWord = (claim: ProvedClaim): string => {
    if (claim.kind === "event") {
      return labels.event(claim.event);
    }
    if (claim.kind === "name") {
      return claim.primary || !claim.label
        ? t("persons:evidence.claim.name")
        : claim.label;
    }
    if (claim.kind === "parents") {
      return t("persons:evidence.claim.parents");
    }
    return t("citations.general");
  };
  const [all, setAll] = useState(false);
  if (links.length === 0 && gone.length === 0) {
    return (
      <Value>
        <span className="text-muted-foreground">{t("citations.unlinked")}</span>
      </Value>
    );
  }
  // A chart can prove hundreds of statements: they stand by person, the
  // first persons at once, the rest on request with their number.
  const groups = groupProved(snapshot, links);
  const shown = all ? groups : groups.slice(0, PROVES_SHOWN);
  const more = groups.length - shown.length;
  // What the draft takes off, by record too, each brought back as a whole.
  const goneGroups = groupProved(
    snapshot,
    gone.map(({ row, restore }) => ({
      restore,
      targetId: row.targetId,
      targetKind: row.targetKind,
    }))
  );
  const wordsOf = (items: (typeof groups)[number]["items"]) =>
    items
      .map(({ claim, link }) => {
        const who = link.informant
          ? t(`domain:informant.${link.informant}`)
          : null;
        // A record cited as a whole needs no word of its own when it is
        // all that is cited of it; who knew it still shows.
        if (claim.kind === "self" && items.length === 1) {
          return who;
        }
        return who ? `${claimWord(claim)} (${who})` : claimWord(claim);
      })
      .filter(Boolean)
      .join(" · ");
  return (
    <div className="flex min-h-(--urahn-control-height) flex-col justify-center gap-1 py-1">
      <ul className="m-0 flex list-none flex-col gap-1.5 p-0">
        {shown.map(({ head, items }) => {
          const headName = describeRecord(snapshot, head, wording).label;
          // While editing, each of several statements is taken off alone.
          const oneByOne = editing && items.length > 1;
          const words = oneByOne ? "" : wordsOf(items);
          return (
            <li
              className={`grid min-w-0 items-start gap-x-2 ${editing ? "grid-cols-[minmax(0,1fr)_auto]" : ""}`}
              key={`${head.kind}:${head.id}`}
            >
              <span className="flex min-w-0 flex-col">
                <RecordLink className="text-sm" target={head} />
                {oneByOne ? (
                  // The cross at the end of the row takes off all of them.
                  <span className="flex flex-wrap gap-x-1 ps-[1.125rem]">
                    {items.map(({ claim, link }) => (
                      <Button
                        aria-label={t("citations.unlinkOne", {
                          claim: claimWord(claim),
                          name: headName,
                        })}
                        className="text-muted-foreground hover:text-foreground h-5 gap-0.5 px-1 text-xs"
                        data-variant="ghost"
                        key={link.id}
                        onClick={() => {
                          void change((tx) => {
                            tx.remove(citationLinks, link.id);
                          });
                        }}
                      >
                        <span>{wordsOf([{ claim, link }])}</span>
                        <XIcon aria-hidden="true" className="size-3" />
                      </Button>
                    ))}
                  </span>
                ) : null}
                {words ? (
                  <span className="text-muted-foreground ps-[1.125rem] text-xs leading-5 text-pretty">
                    {words}
                  </span>
                ) : null}
              </span>
              {editing ? (
                <IconButton
                  label={t("citations.unlink", { name: headName })}
                  className="size-6 shrink-0 p-0"
                  onClick={() => {
                    void change((tx) => {
                      for (const { link } of items) {
                        tx.remove(citationLinks, link.id);
                      }
                    });
                  }}
                >
                  <XIcon aria-hidden="true" />
                </IconButton>
              ) : null}
            </li>
          );
        })}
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
      {goneGroups.map(({ head, items }) => (
        <GoneRow
          as="div"
          key={`${head.kind}:${head.id}`}
          restore={() => {
            for (const { link } of items) {
              link.restore();
            }
          }}
        >
          {[
            describeRecord(snapshot, head, wording).label,
            items.map(({ claim }) => claimWord(claim)).join(" · "),
          ]
            .filter(Boolean)
            .join(" · ")}
        </GoneRow>
      ))}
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
      className={`grid gap-x-3 gap-y-1 ${editing ? "grid-cols-[minmax(0,3fr)_minmax(0,2fr)_var(--row-end)] @max-md:grid-cols-[minmax(0,1fr)_var(--row-end)] @max-md:[&>:nth-child(2)]:order-last" : "grid-cols-[minmax(0,3fr)_minmax(0,2fr)]"}`}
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

/**
 * A fact that takes no room until it has a value or is asked for. It is a
 * list of its own, because a panel cannot stand between the rows of one.
 */
const OptionalFact = ({
  open,
  label,
  children,
}: {
  open: boolean;
  label: string;
  children: ReactNode;
}) => (
  <Collapsible className="-mt-0.5" open={open}>
    <CollapsiblePanel>
      <div className="pt-0.5">
        <Facts>
          <Fact label={label}>{children}</Fact>
        </Facts>
      </div>
    </CollapsiblePanel>
  </Collapsible>
);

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
      </Facts>
      <OptionalFact
        label={t("persons:citationEditor.transcriptionStatus")}
        open={shows(fields.transcriptionStatus !== "manual")}
      >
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
      </OptionalFact>
      <OptionalFact
        label={t("persons:citationEditor.url")}
        open={shows(fields.url.trim() !== "")}
      >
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
      </OptionalFact>
      <OptionalFact
        label={t("persons:citationEditor.note")}
        open={shows(fields.note.trim() !== "")}
      >
        <TextValue
          label={t("persons:citationEditor.note")}
          multiline
          onChange={(note) => {
            patch({ note });
          }}
          saved={stored.note}
          value={fields.note}
        />
      </OptionalFact>
      {editing ? <ProveFromPerson citation={citation} /> : null}
      {editing && hidden ? (
        // Its room closes while the fields it asked for open above it. They
        // are measured first, so it waits for them, or the page would dip.
        <Collapsible open={!more}>
          <CollapsiblePanel className="delay-50">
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
          </CollapsiblePanel>
        </Collapsible>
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
