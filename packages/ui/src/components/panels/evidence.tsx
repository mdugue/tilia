import { Button } from "@ui-sdk/react/button";
import { Collapsible, CollapsiblePanel } from "@ui-sdk/react/collapsible";
import {
  Combobox,
  ComboboxContent,
  ComboboxCreate,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxItemText,
  ComboboxList,
} from "@ui-sdk/react/combobox";
import { Input } from "@ui-sdk/react/input";
import {
  addCitation,
  addSource,
  CITATION_SOURCE_KINDS,
  citationLinks,
  citations,
  INFORMANT_KINDS,
  linkCitation,
  normalizeName,
  targetKey,
  updateCitation,
} from "@urahn/core";
import type {
  Citation,
  CitationLink,
  CitationSourceKind,
  InformantKind,
  Source,
  TreeSnapshot,
  Tx,
} from "@urahn/core";
import { BookOpenIcon, BookPlusIcon, PlusIcon } from "lucide-react";
import {
  createContext,
  use,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import type { ReactNode } from "react";

import { useTranslation } from "../../i18n";
import { change } from "../../lib/run";
import { useSnapshot, useStoredSnapshot } from "../../state/app";
import { useSteppedChange } from "../../state/draft-steps";
import { OptionSelect } from "../editors/form-parts";
import { MorphLink } from "../morph";
import { GoneRow, RemoveButton, useGone, useRowState } from "../record-field";
import { useEditing } from "../record-page";
import type { Target } from "./target-label";

/*
 * Evidence where a statement stands (D-98): every statement that can be
 * cited (a name, the parents, a union, an event, a place) carries its
 * citations itself. Reading, a quiet mark counts them and unfolds them;
 * editing, they stand under the statement as rows of the page's draft and
 * are added there, without a dialog.
 */

export interface CitationRow {
  link: CitationLink;
  citation: Citation;
  source: Source | undefined;
}

export const citationRowsOf = (
  snapshot: TreeSnapshot,
  target: Target
): CitationRow[] => {
  const rows: CitationRow[] = [];
  for (const link of snapshot.citationLinksByTarget.get(
    targetKey(target.kind, target.id)
  ) ?? []) {
    const citation = snapshot.citations.get(link.citationId);
    if (citation) {
      rows.push({
        citation,
        link,
        source: snapshot.sources.get(citation.sourceId),
      });
    }
  }
  return rows;
};

/** A citation already used nearby, offered with one press. */
export interface Suggestion {
  citationId: string;
  /** The statement it belongs to: "Taufe", "Eltern". */
  claim: string;
}

const SuggestionsContext = createContext<readonly Suggestion[]>([]);

/** The citations a page offers again wherever something is cited on it. */
export const EvidenceSuggestions = ({
  suggestions,
  children,
}: {
  suggestions: readonly Suggestion[];
  children: ReactNode;
}) => <SuggestionsContext value={suggestions}>{children}</SuggestionsContext>;

/** Where a citation was found: "Kirchenbuch Lindenthal, Taufen, S. 112". */
export const useCitationName = (): ((citation: Citation) => string) => {
  const { t } = useTranslation("persons");
  const snapshot = useSnapshot();
  return (citation) =>
    [
      snapshot.sources.get(citation.sourceId)?.title ??
        t("evidence.unknownSource"),
      citation.page,
    ]
      .filter(Boolean)
      .join(", ");
};

/** The quiet count of citations beside a statement, which unfolds them. */
export const EvidenceMark = ({
  count,
  claim,
  open,
  controls,
  onToggle,
}: {
  count: number;
  /** What is cited, for the name of the button: "Eltern". */
  claim: string;
  open: boolean;
  controls: string;
  onToggle: () => void;
}) => {
  const { t } = useTranslation("persons");
  return (
    <Button
      aria-controls={controls}
      aria-expanded={open}
      aria-label={t("evidence.mark", { claim, count })}
      className="text-muted-foreground shrink-0 gap-1 px-1.5 text-xs tabular-nums"
      data-slot="evidence-mark"
      data-variant="ghost"
      onClick={onToggle}
    >
      <BookOpenIcon aria-hidden="true" className="size-3.5" />
      {count}
    </Button>
  );
};

/** What was answered about a citation, in words; nothing when nothing was. */
const Assessment = ({ row }: { row: CitationRow }) => {
  const { t } = useTranslation("domain");
  const { citation, link } = row;
  const words = [
    citation.sourceKind ? t(`sourceKind.${citation.sourceKind}`) : null,
    link.informant ? t(`informant.${link.informant}`) : null,
  ].filter((word) => word !== null);
  if (words.length === 0 && citation.quality !== null) {
    words.push(
      t("persons:evidence.fromFile", {
        quality: t(`quality.${citation.quality}`),
      })
    );
  }
  return words.length === 0 ? null : (
    <span className="text-muted-foreground text-xs">{words.join(" · ")}</span>
  );
};

/** A citation for reading: it leads to its source. */
const CitationLine = ({ row }: { row: CitationRow }) => {
  const { t } = useTranslation("persons");
  const { citation, source } = row;
  return (
    <li>
      <MorphLink
        className="hover:bg-muted -mx-2 flex flex-col gap-0.5 rounded-lg px-2 py-1.5"
        id={citation.sourceId}
        section="sources"
        slot={`citation:${citation.id}`}
      >
        <span className="flex flex-wrap items-baseline gap-x-2">
          <span className="font-medium">
            {source?.title ?? t("evidence.unknownSource")}
          </span>
          {citation.page ? (
            <span className="text-muted-foreground text-sm">
              {citation.page}
            </span>
          ) : null}
        </span>
        <Assessment row={row} />
        {citation.transcription ? (
          <span className="text-muted-foreground line-clamp-2 text-xs italic">
            {citation.transcription}
          </span>
        ) : null}
      </MorphLink>
    </li>
  );
};

/** Writes one change into the page's draft. */
const write = (build: (tx: Tx) => void): void => {
  void change((tx) => {
    build(tx);
  });
};

/** Page and entry number, handed to the draft when the field is left. */
const PageField = ({
  citation,
  source,
  autoFocus,
}: {
  citation: Citation;
  source: string;
  autoFocus: boolean;
}) => {
  const { t } = useTranslation("persons");
  const stored = citation.page ?? "";
  const [text, setText] = useState(stored);
  // Typing is a step of the page's draft, so Cmd/Ctrl+Z takes it back.
  const type = useSteppedChange(text, setText);
  const [synced, setSynced] = useState(stored);
  if (stored !== synced) {
    setSynced(stored);
    setText(stored);
  }
  const field = useRef<HTMLInputElement>(null);
  useEffect(() => {
    // The search this citation came from hands focus back as it closes;
    // the field takes it once that is done.
    const frame = autoFocus
      ? requestAnimationFrame(() => {
          field.current?.focus();
        })
      : null;
    return () => {
      if (frame !== null) {
        cancelAnimationFrame(frame);
      }
    };
  }, [autoFocus]);
  return (
    <Input
      aria-label={t("evidence.pageOf", { source })}
      autoComplete="off"
      ref={field}
      className="min-w-0 flex-1 basis-32"
      data-changed={text.trim() === stored.trim() ? undefined : ""}
      onBlur={() => {
        if (text.trim() !== stored.trim()) {
          write((tx) => {
            updateCitation(tx, citation.id, { page: text.trim() || null });
          });
        }
      }}
      onValueChange={(next: string) => {
        type("page", () => next);
      }}
      placeholder={t("evidence.pagePlaceholder")}
      value={text}
    />
  );
};

const OPEN = "open" as const;
type Answer<T extends string> = T | typeof OPEN;

/**
 * The two questions about a citation, each optional: what was read (it
 * holds for everything the citation proves) and who knew it (only for
 * this statement). Answering one sets QUAY aside that a file brought.
 */
const AssessmentFields = ({
  row,
  name,
}: {
  row: CitationRow;
  name: string;
}) => {
  const { t } = useTranslation("persons");
  const { citation, link } = row;
  const kinds = useMemo(
    (): { label: string; value: Answer<CitationSourceKind> }[] => [
      { label: t("evidence.open"), value: OPEN },
      ...CITATION_SOURCE_KINDS.map((kind) => ({
        label: t(`domain:sourceKind.${kind}`),
        value: kind,
      })),
    ],
    [t]
  );
  const informants = useMemo(
    (): { label: string; value: Answer<InformantKind> }[] => [
      { label: t("evidence.open"), value: OPEN },
      ...INFORMANT_KINDS.map((informant) => ({
        label: t(`domain:informant.${informant}`),
        value: informant,
      })),
    ],
    [t]
  );
  const answer = (patch: {
    sourceKind?: CitationSourceKind | null;
    informant?: InformantKind | null;
  }) => {
    write((tx) => {
      if (patch.sourceKind !== undefined) {
        tx.update(citations, citation.id, { sourceKind: patch.sourceKind });
      }
      if (patch.informant !== undefined) {
        tx.update(citationLinks, link.id, { informant: patch.informant });
      }
      if (citation.quality !== null) {
        tx.update(citations, citation.id, { quality: null });
      }
    });
  };
  return (
    <div className="grid gap-x-4 gap-y-1 sm:grid-cols-2">
      <label className="flex min-w-0 flex-col gap-0.5">
        <span className="text-muted-foreground text-xs">
          {t("evidence.sourceKind")}
        </span>
        <OptionSelect<Answer<CitationSourceKind>>
          label={t("evidence.sourceKindOf", { name })}
          onChange={(next) => {
            answer({ sourceKind: next === OPEN ? null : next });
          }}
          options={kinds}
          value={citation.sourceKind ?? OPEN}
        />
        <span className="text-muted-foreground text-xs text-pretty">
          {citation.sourceKind
            ? t(`domain:sourceKindHint.${citation.sourceKind}`)
            : t("evidence.sourceKindHint")}
        </span>
      </label>
      <label className="flex min-w-0 flex-col gap-0.5">
        <span className="text-muted-foreground text-xs">
          {t("evidence.informant")}
        </span>
        <OptionSelect<Answer<InformantKind>>
          label={t("evidence.informantOf", { name })}
          onChange={(next) => {
            answer({ informant: next === OPEN ? null : next });
          }}
          options={informants}
          value={link.informant ?? OPEN}
        />
        <span className="text-muted-foreground text-xs text-pretty">
          {link.informant
            ? t(`domain:informantHint.${link.informant}`)
            : t("evidence.informantHint")}
        </span>
      </label>
    </div>
  );
};

/**
 * A citation while editing: where it was found, the page as a field, and
 * the two questions about it, which unfold under a button that names what
 * was answered.
 */
const CitationEditRow = ({
  row,
  autoFocus,
}: {
  row: CitationRow;
  autoFocus: boolean;
}) => {
  const { t } = useTranslation("persons");
  const state = useRowState(row.link.id);
  const [assessing, setAssessing] = useState(false);
  const panel = useId();
  const source = row.source?.title ?? t("evidence.unknownSource");
  const name = [source, row.citation.page].filter(Boolean).join(", ");
  const answered = [
    row.citation.sourceKind
      ? t(`domain:sourceKind.${row.citation.sourceKind}`)
      : null,
    row.link.informant ? t(`domain:informant.${row.link.informant}`) : null,
  ].filter((word) => word !== null);
  return (
    <li className="flex min-w-0 flex-col" data-row={state}>
      <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
        <span className="min-w-0 basis-48 truncate text-sm">{source}</span>
        <span className="flex min-w-0 flex-1 basis-56 items-center gap-1">
          <PageField
            autoFocus={autoFocus}
            citation={row.citation}
            source={source}
          />
          <Button
            aria-controls={panel}
            aria-expanded={assessing}
            className="text-muted-foreground shrink-0 text-xs"
            data-variant="ghost"
            onClick={() => {
              setAssessing((now) => !now);
            }}
          >
            {answered.length > 0 ? answered.join(" · ") : t("evidence.assess")}
          </Button>
          <RemoveButton
            label={t("evidence.remove", { name })}
            onClick={() => {
              write((tx) => {
                tx.remove(citationLinks, row.link.id);
              });
            }}
          />
        </span>
      </div>
      <Collapsible open={assessing}>
        <CollapsiblePanel id={panel}>
          <div className="pt-1 pb-2">
            <AssessmentFields name={name} row={row} />
          </div>
        </CollapsiblePanel>
      </Collapsible>
    </li>
  );
};

const MAX_SOURCES = 60;

/**
 * The way to cite a statement: a search over the sources that also creates
 * one from what was typed, and the citations already used on the page,
 * each one press away.
 */
const AddCitation = ({
  target,
  claim,
  onAdded,
  onCancel,
}: {
  target: Target;
  claim: string;
  onAdded: (citationId: string, isNew: boolean) => void;
  onCancel: () => void;
}) => {
  const { t } = useTranslation("persons");
  const snapshot = useSnapshot();
  const suggestions = use(SuggestionsContext);
  const citationName = useCitationName();
  const linked = useMemo(
    () =>
      new Set(citationRowsOf(snapshot, target).map((row) => row.citation.id)),
    [snapshot, target]
  );
  // One offer per entry as it reads: two citations of the same place in
  // the same source look alike and would only be told apart by the claim.
  const named = new Set<string>();
  const offers = suggestions.filter((suggestion) => {
    const citation = snapshot.citations.get(suggestion.citationId);
    if (!citation || linked.has(citation.id)) {
      return false;
    }
    const name = citationName(citation);
    if (named.has(name)) {
      return false;
    }
    named.add(name);
    return true;
  });
  const options = useMemo(
    () =>
      [...snapshot.sources.values()]
        .map((source) => ({
          detail: source.abbreviation ?? t(`domain:sourceType.${source.type}`),
          keywords: [
            normalizeName(
              [source.title, source.abbreviation, source.author]
                .filter(Boolean)
                .join(" ")
            ),
          ],
          label: source.title,
          value: source.id,
        }))
        .toSorted((left, right) => left.label.localeCompare(right.label)),
    [snapshot, t]
  );
  const cite = async (build: (tx: Tx) => string, isNew: boolean) => {
    const citationId = await change(build);
    if (citationId) {
      onAdded(citationId, isNew);
    }
  };
  return (
    <div className="flex flex-col gap-1">
      <Combobox
        autoHighlight
        filter="contains"
        items={options}
        onOpenChange={(open: boolean, details: { reason?: string }) => {
          if (!open && details.reason === "escape-key") {
            onCancel();
          }
        }}
        onValueChange={(next: string | string[] | null) => {
          if (typeof next === "string") {
            void cite(
              (tx) => addCitation(tx, { sourceId: next, targets: [target] }),
              true
            );
          }
        }}
        value={null}
      >
        <ComboboxInput
          aria-label={t("evidence.searchFor", { claim })}
          autoFocus
          className="w-full"
          placeholder={t("evidence.search")}
        />
        <ComboboxContent>
          <ComboboxEmpty>{t("evidence.noSources")}</ComboboxEmpty>
          <ComboboxList>
            {(state) =>
              state.items.slice(0, MAX_SOURCES).map((entry) =>
                typeof entry === "object" &&
                "value" in entry &&
                typeof entry.value === "string" ? (
                  <ComboboxItem
                    key={entry.value}
                    label={entry.label}
                    value={entry.value}
                  >
                    <ComboboxItemText className="min-w-0 flex-1 truncate" />
                    {"detail" in entry ? (
                      <span className="text-muted-foreground shrink-0 text-xs">
                        {String(entry.detail)}
                      </span>
                    ) : null}
                  </ComboboxItem>
                ) : null
              )
            }
          </ComboboxList>
          <ComboboxCreate
            onCreate={async (query: string) => {
              const title = query.trim();
              if (title) {
                await cite((tx) => {
                  const sourceId = addSource(tx, { title });
                  return addCitation(tx, { sourceId, targets: [target] });
                }, true);
              }
            }}
          >
            {(state: { query: string }) => (
              <>
                <BookPlusIcon aria-hidden="true" />
                {t("evidence.create", { title: state.query.trim() })}
              </>
            )}
          </ComboboxCreate>
        </ComboboxContent>
      </Combobox>
      {offers.length > 0 ? (
        <ul className="m-0 flex list-none flex-col gap-0.5 p-0">
          {offers.slice(0, 3).map((offer) => {
            const citation = snapshot.citations.get(offer.citationId);
            return citation ? (
              <li key={offer.citationId}>
                <Button
                  className="-ms-2 h-auto min-h-8 max-w-full justify-start text-start text-sm"
                  data-variant="ghost"
                  onClick={() => {
                    void cite((tx) => {
                      linkCitation(tx, offer.citationId, target);
                      return offer.citationId;
                    }, false);
                  }}
                >
                  <span className="text-muted-foreground shrink-0">
                    {t("evidence.sameAs", { claim: offer.claim })}
                  </span>
                  <span className="text-primary min-w-0 truncate">
                    {citationName(citation)}
                  </span>
                </Button>
              </li>
            ) : null;
          })}
        </ul>
      ) : null}
    </div>
  );
};

interface ClaimCitationsProps {
  target: Target;
  /** What is cited, in the words of the page: "Taufe", "Eltern". */
  claim: string;
  /** Whether the way to add a citation is open. */
  adding: boolean;
  onAddingChange: (adding: boolean) => void;
}

/**
 * The citations of one statement while the page is edited: a row each,
 * removed rows struck through until Save, and the search to add one when
 * `adding`. Nothing at all while there is nothing to show.
 */
export const ClaimCitations = ({
  target,
  claim,
  adding,
  onAddingChange,
}: ClaimCitationsProps) => {
  const snapshot = useSnapshot();
  const stored = useStoredSnapshot();
  const citationName = useCitationName();
  const [focus, setFocus] = useState<string | null>(null);
  const rows = citationRowsOf(snapshot, target);
  const gone = useGone(
    "citationLinks",
    (row) => row.targetKind === target.kind && row.targetId === target.id
  );
  if (rows.length === 0 && gone.length === 0 && !adding) {
    return null;
  }
  return (
    <div className="flex min-w-0 flex-col gap-1" data-slot="claim-citations">
      {rows.length > 0 || gone.length > 0 ? (
        <ul className="m-0 flex list-none flex-col gap-1 p-0">
          {rows.map((row) => (
            <CitationEditRow
              autoFocus={focus === row.citation.id}
              key={row.link.id}
              row={row}
            />
          ))}
          {gone.map(({ row, restore }) => {
            const citation = stored.citations.get(row.citationId);
            return (
              <GoneRow key={row.id} restore={restore}>
                {citation ? citationName(citation) : ""}
              </GoneRow>
            );
          })}
        </ul>
      ) : null}
      {adding ? (
        <AddCitation
          claim={claim}
          onAdded={(citationId, isNew) => {
            onAddingChange(false);
            setFocus(isNew ? citationId : null);
          }}
          onCancel={() => {
            onAddingChange(false);
          }}
          target={target}
        />
      ) : null}
    </div>
  );
};

/** The citations of one statement for reading. */
export const CitationLines = ({ target }: { target: Target }) => {
  const snapshot = useSnapshot();
  const rows = citationRowsOf(snapshot, target);
  return rows.length === 0 ? null : (
    <ul className="m-0 flex list-none flex-col gap-0.5 p-0">
      {rows.map((row) => (
        <CitationLine key={row.link.id} row={row} />
      ))}
    </ul>
  );
};

/** The way to cite a statement, at the end of its line while editing. */
export const AddCitationButton = ({
  claim,
  onAdd,
  compact = false,
}: {
  claim: string;
  onAdd: () => void;
  /** Only the icon, where the line has no room for the word. */
  compact?: boolean;
}) => {
  const { t } = useTranslation("persons");
  const label = t("evidence.addFor", { claim });
  return compact ? (
    <Button
      aria-label={label}
      className="text-muted-foreground shrink-0"
      data-variant="ghost"
      onClick={onAdd}
    >
      <BookPlusIcon aria-hidden="true" />
    </Button>
  ) : (
    <Button
      aria-label={label}
      className="text-muted-foreground shrink-0"
      data-variant="ghost"
      onClick={onAdd}
    >
      <PlusIcon aria-hidden="true" />
      {t("evidence.add")}
    </Button>
  );
};

/** What a statement without a record yet offers to cite: nothing. */
const nothingToAdd = (): void => undefined;

export interface ClaimEvidence {
  /** Reading: the count that unfolds the citations; else nothing. */
  mark: ReactNode;
  /** Editing: the way to add a citation; else nothing. */
  add: ReactNode;
  /** The citations, unfolded while reading, as rows while editing. */
  panel: ReactNode;
  /** Opens the way to add a citation, for a menu that offers it. */
  startAdding: () => void;
}

/**
 * Everything a statement needs to carry its evidence, in three parts its
 * page places itself: the mark beside the statement, the button to cite
 * it, and the panel under it.
 */
export const useClaimEvidence = (
  target: Target | null,
  claim: string,
  { compact = false }: { compact?: boolean } = {}
): ClaimEvidence => {
  const editing = useEditing();
  const snapshot = useSnapshot();
  const [open, setOpen] = useState(false);
  const [adding, setAdding] = useState(false);
  const id = useId();
  if (!editing && adding) {
    setAdding(false);
  }
  if (target === null) {
    return { add: null, mark: null, panel: null, startAdding: nothingToAdd };
  }
  const count =
    snapshot.citationLinksByTarget.get(targetKey(target.kind, target.id))
      ?.length ?? 0;
  const startAdding = () => {
    setAdding(true);
  };
  if (editing) {
    return {
      add: (
        <AddCitationButton
          claim={claim}
          compact={compact}
          onAdd={startAdding}
        />
      ),
      mark: null,
      panel: (
        <ClaimCitations
          adding={adding}
          claim={claim}
          onAddingChange={setAdding}
          target={target}
        />
      ),
      startAdding,
    };
  }
  return {
    add: null,
    mark:
      count > 0 ? (
        <EvidenceMark
          claim={claim}
          controls={id}
          count={count}
          onToggle={() => {
            setOpen((now) => !now);
          }}
          open={open}
        />
      ) : null,
    panel:
      count > 0 ? (
        <Collapsible open={open}>
          <CollapsiblePanel hiddenUntilFound id={id}>
            <div className="pt-1 pb-2">
              <CitationLines target={target} />
            </div>
          </CollapsiblePanel>
        </Collapsible>
      ) : null,
    startAdding,
  };
};
