import { Button } from "@ui-sdk/react/button";
import { Collapsible, CollapsiblePanel } from "@ui-sdk/react/collapsible";
import {
  addCitation,
  citationLinks,
  deleteCitation,
  fromCanonical,
  linkMedia,
  TRANSCRIPTION_STATUSES,
  updateCitation,
} from "@urahn/core";
import type {
  Citation,
  CitationLink,
  CitationSourceKind,
  TranscriptionStatus,
} from "@urahn/core";
import { ChevronDownIcon, ImageIcon, PlusIcon, XIcon } from "lucide-react";
import { memo, useDeferredValue, useMemo, useState } from "react";
import type { ReactNode } from "react";

import { SearchField } from "../../components/data-table/toolbar";
import { countChanges } from "../../components/edit-page";
import { Highlight, SearchHighlight } from "../../components/highlight";
import { IconButton } from "../../components/icon-button";
import {
  OPEN_ANSWER,
  useSourceKindOptions,
} from "../../components/panels/evidence";
import { unlinkMedia } from "../../components/panels/link-media";
import { PersonChip } from "../../components/person-chip";
import {
  Add,
  ChoiceControl,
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
import { useDraftDiff, useSnapshot } from "../../state/app";
import { createListState } from "../../state/lists";
import { mediaTitleOf } from "../media/thumb";
import {
  CITATION_ORDERS,
  citationIndex,
  findCitations,
  sortCitations,
} from "./citation-list";
import type { CitationOrder } from "./citation-list";
import { sharedBy } from "./grouping";
import { ProveFromPerson } from "./prove-panel";
import { RecordLink, useRecordWording } from "./record-link";
import { describeRecord, groupProved } from "./record-ref";
import type { ProvedClaim } from "./record-ref";
import type { SourceScans } from "./use-source-scans";
import { webAddressOf } from "./web-address";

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
    <div className="flex min-w-0 flex-col gap-1">
      <ul
        aria-label={t("citations.proves")}
        className="m-0 flex list-none flex-col gap-1 p-0"
      >
        {shown.map(({ head, items }) => {
          const headName = describeRecord(snapshot, head, wording).label;
          // While editing, each of several statements is taken off alone.
          const oneByOne = editing && items.length > 1;
          const words = oneByOne ? "" : wordsOf(items);
          return (
            <li
              className="flex min-w-0 items-start gap-x-1"
              key={`${head.kind}:${head.id}`}
            >
              <span className="flex min-w-0 flex-col">
                {head.kind === "person" && snapshot.persons.has(head.id) ? (
                  <PersonChip
                    className="-ms-1.5 self-start"
                    inline
                    personId={head.id}
                  />
                ) : (
                  <RecordLink className="min-h-6 text-sm" target={head} />
                )}
                {oneByOne ? (
                  // The cross at the end of the row takes off all of them.
                  <span className="flex flex-wrap gap-x-1 ps-5">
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
                  <span className="text-muted-foreground ps-[1.625rem] text-xs leading-5 text-pretty">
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

/** The scans an entry stands on: each turns the pane to it. */
const CitationScans = ({
  citation,
  scans,
}: {
  citation: Citation;
  scans: SourceScans;
}) => {
  const { t } = useTranslation("sources");
  const editing = useEditing();
  const own = scans.ofCitation(citation.id);
  const { shown } = scans;
  const canAssign =
    editing && shown && own.every(({ item }) => item.id !== shown.item.id);
  if (own.length === 0 && !canAssign) {
    return null;
  }
  return (
    <div className="-ms-1.5 flex flex-wrap items-center gap-x-1">
      {own.map(({ item, link, number }) => (
        <span className="inline-flex items-center" key={link.id}>
          <Button
            aria-pressed={shown?.item.id === item.id}
            className={`h-6 gap-1 px-1.5 text-xs ${shown?.item.id === item.id ? "bg-accent-soft! text-accent!" : "text-muted-foreground"}`}
            data-variant="ghost"
            onClick={() => {
              scans.show(item.id);
            }}
            title={mediaTitleOf(item)}
          >
            <ImageIcon aria-hidden="true" className="size-3.5" />
            <span>{t("scan.number", { number })}</span>
          </Button>
          {editing ? (
            <IconButton
              className="size-6 p-0"
              label={t("scan.unassign", { number })}
              onClick={() => {
                void unlinkMedia(link);
              }}
            >
              <XIcon aria-hidden="true" className="size-3" />
            </IconButton>
          ) : null}
        </span>
      ))}
      {canAssign ? (
        <Button
          className="text-muted-foreground h-6 gap-1 px-1.5 text-xs"
          data-variant="ghost"
          onClick={() => {
            void change((tx) =>
              linkMedia(tx, shown.item.id, {
                id: citation.id,
                kind: "citation",
              })
            );
          }}
        >
          <PlusIcon aria-hidden="true" className="size-3.5" />
          <span>{t("scan.assign", { number: scans.index + 1 })}</span>
        </Button>
      ) : null}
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
  /** What was read, unless the whole source shares it. */
  kind: string;
  scans: SourceScans;
}

/**
 * Where an entry is found and when it was written: the first column of a
 * row, by which a list of them is scanned.
 */
const CitationHead = ({
  citation,
  fields,
  stored,
  name,
  fresh,
  patch,
  kind,
  scans,
}: CitationHeadProps) => {
  const { t } = useTranslation("sources");
  const editing = useEditing();
  const labels = useLabels();
  const written = labels.date(citation.dateValue);
  return (
    <div className="flex min-w-0 flex-col">
      {editing ? (
        <>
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
          <DateValue
            label={t("persons:citationEditor.date")}
            onChange={(date) => {
              patch({ date });
            }}
            saved={stored.date}
            value={fields.date}
          />
        </>
      ) : (
        <>
          <span
            className={`text-sm leading-6 break-words ${fields.page ? "font-medium" : "text-muted-foreground"}`}
          >
            <Highlight text={name} />
          </span>
          {written ? (
            <span className="text-muted-foreground text-sm leading-6 tabular-nums">
              {written}
            </span>
          ) : null}
          {kind ? (
            <span className="text-muted-foreground text-xs leading-5">
              {kind}
            </span>
          ) : null}
        </>
      )}
      <CitationScans citation={citation} scans={scans} />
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
  /** What was read is said once for all citations, not on each. */
  kindAtHead: boolean;
  scans: SourceScans;
}

/** The columns of a row: where it is found, what it says, its one button. */
const ROW_READ =
  "@md:grid-cols-[9rem_minmax(0,1fr)] @4xl:grid-cols-[13rem_minmax(0,1fr)]";
const ROW_EDIT =
  "grid-cols-[minmax(0,1fr)_var(--row-end)] @max-md:[&>:nth-child(2)]:order-last @max-md:[&>:nth-child(2)]:col-span-full @md:grid-cols-[10rem_minmax(0,1fr)_var(--row-end)] @4xl:grid-cols-[13rem_minmax(0,1fr)_var(--row-end)]";

/** What the entry says, and how sure its reading is where it is not plain. */
const Words = ({
  fields,
  stored,
  patch,
}: {
  fields: CitationFields;
  stored: CitationFields;
  patch: (changes: Partial<CitationFields>) => void;
}) => {
  const { t } = useTranslation("sources");
  const editing = useEditing();
  if (editing) {
    return (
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
    );
  }
  return (
    <div className="flex min-w-0 flex-col gap-0.5">
      {fields.transcription ? (
        <span className="record-value" data-look="quote">
          <Highlight text={fields.transcription} />
        </span>
      ) : null}
      {fields.transcriptionStatus === "manual" ? null : (
        <span className="text-muted-foreground text-xs">
          {`${t("persons:citationEditor.transcriptionStatus")}: ${t(`domain:transcriptionStatus.${fields.transcriptionStatus}`)}`}
        </span>
      )}
    </div>
  );
};

/** Kept as it is while a search is typed: only the list around it changes. */
const CitationRow = memo(
  ({ citation, edits, fresh, kindAtHead, scans }: CitationRowProps) => {
    const { t } = useTranslation("sources");
    const editing = useEditing();
    const snapshot = useSnapshot();
    const [more, setMore] = useState(false);
    const sourceKindOptions = useSourceKindOptions();
    const stored = citationFieldsOf(citation);
    const readKind = (): string => {
      if (citation.sourceKind) {
        return kindAtHead ? "" : t(`domain:sourceKind.${citation.sourceKind}`);
      }
      return citation.quality === null
        ? ""
        : t("persons:evidence.fromFile", {
            quality: t(`domain:quality.${citation.quality}`),
          });
    };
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
    const address = webAddressOf(fields.url);

    return (
      <li
        aria-label={name}
        className={`grid gap-x-4 gap-y-1 py-3 first:pt-0 ${editing ? ROW_EDIT : ROW_READ}`}
        data-row={state ?? (edited ? "changed" : undefined)}
      >
        <CitationHead
          citation={citation}
          fields={fields}
          fresh={fresh}
          kind={readKind()}
          name={name}
          patch={patch}
          scans={scans}
          stored={stored}
        />
        <div className="flex min-w-0 flex-col gap-1.5">
          {/* Beside each other where there is room: who, and in what words. */}
          <div className="grid min-w-0 gap-x-6 gap-y-1.5 @4xl:grid-cols-2">
            <Proves citation={citation} links={links} />
            <Words fields={fields} patch={patch} stored={stored} />
          </div>
          {editing ? <ProveFromPerson citation={citation} /> : null}
          <div className="flex min-w-0 flex-col gap-0.5">
            {editing ? (
              <Facts>
                <Fact label={t("persons:evidence.sourceKind")}>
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
                </Fact>
              </Facts>
            ) : null}
            <OptionalFact
              label={t("persons:citationEditor.transcriptionStatus")}
              open={editing && shows(fields.transcriptionStatus !== "manual")}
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
                  {address ? (
                    <a
                      className="text-primary hover:underline"
                      href={address}
                      rel="noopener noreferrer"
                      target="_blank"
                    >
                      {fields.url}
                    </a>
                  ) : (
                    fields.url
                  )}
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
          </div>
        </div>
        {editing ? (
          <span className="flex h-(--urahn-control-height) items-center justify-center">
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
      </li>
    );
  }
);
CitationRow.displayName = "CitationRow";

/** From this many citations on, a list is searched and sorted. */
const TOOLS_FROM = 9;
/** So many rows stand at once; the next ones are asked for. */
const ROWS_SHOWN = 60;

/** How the citations of a source are looked through. */
interface CitationView {
  query: string;
  order: CitationOrder;
  limit: number;
}
const DEFAULT_VIEW: CitationView = {
  limit: ROWS_SHOWN,
  order: "page",
  query: "",
};

/**
 * Per source, and it outlives the page: the way back from a person leads to
 * the same rows, at the place they were left at.
 */
const useCitationViews = createListState<{
  views: Readonly<Record<string, CitationView>>;
}>({ views: {} });

interface SourceCitationsProps {
  sourceId: string;
  /** The citations of the source, in page order. */
  citations: readonly Citation[];
  edits: RowEdits<CitationFields>;
  scans: SourceScans;
}

/**
 * The findings recorded from one source. Reading: where each one stands,
 * whom it speaks of and in what words. Editing: the same rows as fields,
 * so an entry is typed up with the scan beside it. A register read for a
 * whole village holds hundreds of them, so a longer list is searched and
 * sorted, and stands in parts.
 */
export const SourceCitations = ({
  sourceId,
  citations,
  edits,
  scans,
}: SourceCitationsProps) => {
  const { t } = useTranslation("sources");
  const editing = useEditing();
  const snapshot = useSnapshot();
  const locale = useLocale();
  const { added } = useDraftDiff();
  // The rows added since the page is open, the newest last.
  const [fresh, setFresh] = useState<readonly string[]>([]);
  const { query, order, limit } = useCitationViews(
    ({ views }) => views[sourceId] ?? DEFAULT_VIEW
  );
  const look = (changes: Partial<CitationView>) => {
    useCitationViews.setState(({ views }) => ({
      views: {
        ...views,
        [sourceId]: { ...(views[sourceId] ?? DEFAULT_VIEW), ...changes },
      },
    }));
  };
  const asked = useDeferredValue(query);
  const hasTools = citations.length >= TOOLS_FROM;
  const searches = hasTools && asked.trim() !== "";
  const sorted = useMemo(
    () =>
      hasTools ? sortCitations(snapshot, citations, order, locale) : citations,
    [hasTools, snapshot, citations, order, locale]
  );
  const index = useMemo(
    () => (searches ? citationIndex(snapshot, citations, locale) : null),
    [searches, snapshot, citations, locale]
  );
  const found = useMemo(
    () => (index ? findCitations(sorted, index, asked) : sorted),
    [index, sorted, asked]
  );
  const shown = found.slice(0, limit);
  // New rows are there whatever is searched, and however long the list is.
  const rows = editing
    ? [
        ...shown,
        ...citations.filter(
          (citation) =>
            (added.has(citation.id) || fresh.includes(citation.id)) &&
            !shown.includes(citation)
        ),
      ]
    : shown;
  const more = Math.max(found.length - limit, 0);
  const sharedKind = sharedBy(citations, (citation) => citation.sourceKind);
  const gone = useGone("citations", (row) => row.sourceId === sourceId);
  const add = async () => {
    const id = await change((tx) => addCitation(tx, { sourceId }));
    if (id) {
      setFresh([...fresh, id]);
    }
  };

  return (
    <RecordSection
      count={citations.length}
      origin={
        sharedKind && !editing
          ? t("citations.allKind", {
              kind: t(`domain:sourceKind.${sharedKind}`),
            })
          : undefined
      }
      term="beleg"
      title={t("citations.title")}
    >
      {hasTools ? (
        <div className="flex flex-wrap items-center gap-2 pb-1">
          <SearchField
            label={t("citations.search")}
            onChange={(next) => {
              look({ limit: ROWS_SHOWN, query: next });
            }}
            value={query}
          />
          <span className="min-w-36 ps-2.5">
            <ChoiceControl
              label={t("citations.order.label")}
              list
              onChange={(next) => {
                look({ order: next });
              }}
              options={CITATION_ORDERS.map((value) => ({
                label: t(`citations.order.${value}`),
                value,
              }))}
              value={order}
            />
          </span>
          {asked.trim() ? (
            <output className="text-muted-foreground text-sm tabular-nums">
              {t("citations.found", {
                shown: found.length,
                total: citations.length,
              })}
            </output>
          ) : null}
        </div>
      ) : null}
      {citations.length === 0 && gone.length === 0 ? (
        <p className="text-muted-foreground m-0 text-sm leading-7">
          {t("citations.empty")}
        </p>
      ) : (
        <SearchHighlight query={hasTools ? asked : ""}>
          <ul className="divide-border m-0 flex list-none flex-col divide-y p-0">
            {rows.map((citation) => (
              <CitationRow
                citation={citation}
                edits={edits}
                fresh={editing && fresh.at(-1) === citation.id}
                key={citation.id}
                kindAtHead={sharedKind !== null}
                scans={scans}
              />
            ))}
            {gone.map(({ row, restore }) => (
              <GoneRow key={row.id} restore={restore}>
                {row.page || t("citations.noPage")}
              </GoneRow>
            ))}
          </ul>
        </SearchHighlight>
      )}
      {more > 0 ? (
        <div>
          <Button
            className="-ms-2"
            data-variant="ghost"
            onClick={() => {
              look({ limit: limit + ROWS_SHOWN * 2 });
            }}
          >
            {t("citations.showMore", { count: more })}
          </Button>
        </div>
      ) : null}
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
