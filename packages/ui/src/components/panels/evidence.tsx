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
import { BookOpenIcon, BookPlusIcon, LinkIcon, PlusIcon } from "lucide-react";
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

import { useLocale, useTranslation } from "../../i18n";
import { KeyTip } from "../../keys/key-tip";
import { citationFromLink, linkKey } from "../../lib/citation-from-link";
import type { LinkCitation } from "../../lib/citation-from-link";
import { collatorFor } from "../../lib/collator";
import { change } from "../../lib/run";
import { useSnapshot, useStoredSnapshot } from "../../state/app";
import { useSteppedChange } from "../../state/draft-steps";
import { OptionSelect } from "../editors/form-parts";
import { MorphLink } from "../morph";
import {
  EDIT_END,
  EDIT_ROW_LONG,
  GoneRow,
  RemoveButton,
  useGone,
  useRowState,
} from "../record-field";
import { useEditing } from "../record-page";
import { lastUsedCitation } from "./last-citation";
import { linkedMedia, MediaRail, MediaTile } from "./media-gallery";
import type { Target } from "./target";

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

/** How many citations stand at a statement. */
export const citationCountOf = (
  snapshot: TreeSnapshot,
  target: Target
): number =>
  snapshot.citationLinksByTarget.get(targetKey(target.kind, target.id))
    ?.length ?? 0;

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

/**
 * The quiet count of citations beside a statement, which unfolds them.
 * It stands in the same column in both states (D-102); while editing a
 * statement without a citation it is the way to cite it ("book +").
 */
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
  const empty = count === 0;
  const label = empty
    ? t("evidence.addFor", { claim })
    : t("evidence.mark", { claim, count });
  return (
    <KeyTip iconOnly label={label}>
      <Button
        aria-controls={controls}
        aria-expanded={open}
        aria-label={label}
        className="text-muted-foreground shrink-0 gap-1 px-1.5 text-xs tabular-nums"
        data-empty={empty ? "" : undefined}
        data-variant="ghost"
        onClick={onToggle}
      >
        {empty ? (
          <BookPlusIcon aria-hidden="true" className="size-3.5" />
        ) : (
          <>
            <BookOpenIcon aria-hidden="true" className="size-3.5" />
            <span>{count}</span>
          </>
        )}
      </Button>
    </KeyTip>
  );
};

/** The answers given about a citation, in words. */
const useAnswerWords = (): ((row: CitationRow) => string[]) => {
  const { t } = useTranslation("domain");
  return ({ citation, link }) =>
    [
      citation.sourceKind ? t(`sourceKind.${citation.sourceKind}`) : null,
      link.informant ? t(`informant.${link.informant}`) : null,
    ].filter((word) => word !== null);
};

/** What was answered about a citation, in words; nothing when nothing was. */
const Assessment = ({ row }: { row: CitationRow }) => {
  const { t } = useTranslation("domain");
  const { citation } = row;
  const words = useAnswerWords()(row);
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

/**
 * The pictures of a citation, such as the photo of the book page its entry
 * stands on, large enough to read the entry where the statement stands.
 */
const CitationPictures = ({ row }: { row: CitationRow }) => {
  const snapshot = useSnapshot();
  const items = linkedMedia(snapshot, {
    id: row.citation.id,
    kind: "citation",
  });
  return items.length === 0 ? null : (
    <MediaRail>
      {items.map((item) => (
        <MediaTile
          item={item}
          key={item.id}
          place={`citation:${row.link.id}:${item.id}`}
        />
      ))}
    </MediaRail>
  );
};

/** A citation for reading: it leads to its source. */
const CitationLine = ({ row }: { row: CitationRow }) => {
  const { t } = useTranslation("persons");
  const { citation, source } = row;
  return (
    <li className="flex flex-col gap-1">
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
      <CitationPictures row={row} />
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

/** The choice for a question not answered yet. */
export const OPEN_ANSWER = "open" as const;
const OPEN = OPEN_ANSWER;
type Answer<T extends string> = T | typeof OPEN;

/** The answers to one of the two questions, "offen" first. */
const answerOptions = <T extends string>(
  open: string,
  values: readonly T[],
  label: (value: T) => string
): { label: string; value: Answer<T> }[] => [
  { label: open, value: OPEN },
  ...values.map((value) => ({ label: label(value), value })),
];

/** What was read: original, copy or index, account; or open. */
export const useSourceKindOptions = () => {
  const { t } = useTranslation("persons");
  return useMemo(
    () =>
      answerOptions(t("evidence.open"), CITATION_SOURCE_KINDS, (kind) =>
        t(`domain:sourceKind.${kind}`)
      ),
    [t]
  );
};

/**
 * The two questions about a citation, each optional: what was read (it
 * holds for everything the citation proves) and who knew it (only for
 * this statement). What was read sets aside the QUAY a file brought.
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
  const kinds = useSourceKindOptions();
  const informants = useMemo(
    () =>
      answerOptions(t("evidence.open"), INFORMANT_KINDS, (informant) =>
        t(`domain:informant.${informant}`)
      ),
    [t]
  );
  const answer = (patch: {
    sourceKind?: CitationSourceKind | null;
    informant?: InformantKind | null;
  }) => {
    write((tx) => {
      if (patch.sourceKind !== undefined) {
        // What was read holds for every use of the citation, so it takes
        // the place of the file's QUAY; who knew it holds for this use
        // only, and the other uses keep the file's QUAY.
        tx.update(citations, citation.id, {
          sourceKind: patch.sourceKind,
          ...(patch.sourceKind === null ? {} : { quality: null }),
        });
      }
      if (patch.informant !== undefined) {
        tx.update(citationLinks, link.id, { informant: patch.informant });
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
  const name = useCitationName()(row.citation);
  const answered = useAnswerWords()(row);
  return (
    <li className="flex min-w-0 flex-col" data-row={state}>
      <div className={EDIT_ROW_LONG}>
        <span className="flex min-h-(--urahn-control-height) min-w-0 items-center gap-2 text-sm">
          <BookOpenIcon
            aria-hidden="true"
            className="text-muted-foreground size-3.5 shrink-0"
          />
          <span className="min-w-0 truncate">{source}</span>
        </span>
        <span className="flex min-w-0 items-center gap-1">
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
        </span>
        <span className={EDIT_END}>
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
/** The citation that already keeps the address of `link`, if any. */
const citationAt = (
  snapshot: TreeSnapshot,
  link: LinkCitation
): Citation | undefined => {
  const key = linkKey(link.url);
  for (const citation of snapshot.citations.values()) {
    if (citation.url && linkKey(citation.url) === key) {
      return citation;
    }
  }
  return undefined;
};

/** The source named like the website of `link`, as the search finds it. */
const sourceOf = (
  snapshot: TreeSnapshot,
  link: LinkCitation
): Source | undefined => {
  const title = normalizeName(link.source.title);
  for (const source of snapshot.sources.values()) {
    if (normalizeName(source.title) === title) {
      return source;
    }
  }
  return undefined;
};

/**
 * Cites `target` with the entry a pasted address stands for (D-104), in
 * the source of that website, which is made where the tree has none.
 */
const citeNewLink = (
  tx: Tx,
  snapshot: TreeSnapshot,
  link: LinkCitation,
  target: Target
): string =>
  addCitation(tx, {
    page: link.page,
    sourceId:
      sourceOf(snapshot, link)?.id ??
      addSource(tx, { title: link.source.title, type: link.source.type }),
    targets: [target],
    url: link.url,
  });

/** How many citations used on the page the search offers at most. */
const MAX_OFFERS = 3;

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
  const locale = useLocale();
  const suggestions = use(SuggestionsContext);
  const citationName = useCitationName();
  const linkWords = {
    image: (number: string) => t("evidence.image", { number }),
  };
  const linked = new Set(
    (
      snapshot.citationLinksByTarget.get(targetKey(target.kind, target.id)) ??
      []
    ).map((link) => link.citationId)
  );
  const { sources } = snapshot;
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
  // The citation used last anywhere, unless the page offers it already:
  // a chart typed up person by person keeps citing the same place.
  const lastId = lastUsedCitation(snapshot, target);
  const last = lastId ? snapshot.citations.get(lastId) : undefined;
  const shownOffers = offers.slice(0, MAX_OFFERS);
  const shownNames = new Set(
    shownOffers.flatMap((offer) => {
      const citation = snapshot.citations.get(offer.citationId);
      return citation ? [citationName(citation)] : [];
    })
  );
  const lastOffer =
    last && !shownNames.has(citationName(last)) ? last : undefined;
  const options = useMemo(
    () =>
      [...sources.values()]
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
        .toSorted((left, right) =>
          collatorFor(locale).compare(left.label, right.label)
        ),
    [sources, t, locale]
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
              const link = citationFromLink(query, linkWords);
              if (link) {
                const existing = citationAt(snapshot, link);
                if (!existing) {
                  await cite(
                    (tx) => citeNewLink(tx, snapshot, link, target),
                    true
                  );
                } else if (linked.has(existing.id)) {
                  // Already cited here: close the search on that citation.
                  onAdded(existing.id, false);
                } else {
                  await cite((tx) => {
                    linkCitation(tx, existing.id, target);
                    return existing.id;
                  }, false);
                }
                return;
              }
              const title = query.trim();
              if (title) {
                await cite((tx) => {
                  const sourceId = addSource(tx, { title });
                  return addCitation(tx, { sourceId, targets: [target] });
                }, true);
              }
            }}
          >
            {(state: { query: string }) => {
              const link = citationFromLink(state.query, linkWords);
              return link ? (
                <>
                  <LinkIcon aria-hidden="true" />
                  {t("evidence.fromLink", { title: link.source.title })}
                </>
              ) : (
                <>
                  <BookPlusIcon aria-hidden="true" />
                  {t("evidence.create", { title: state.query.trim() })}
                </>
              );
            }}
          </ComboboxCreate>
        </ComboboxContent>
      </Combobox>
      {offers.length > 0 || lastOffer ? (
        <ul className="m-0 flex list-none flex-col gap-0.5 p-0">
          {lastOffer ? (
            <li>
              <Button
                className="-ms-2 h-auto min-h-8 max-w-full justify-start text-start text-sm"
                data-variant="ghost"
                onClick={() => {
                  void cite((tx) => {
                    linkCitation(tx, lastOffer.id, target);
                    return lastOffer.id;
                  }, false);
                }}
              >
                <span className="text-muted-foreground shrink-0">
                  {t("evidence.lastUsed")}
                </span>
                <span className="text-primary min-w-0 truncate">
                  {citationName(lastOffer)}
                </span>
              </Button>
            </li>
          ) : null}
          {shownOffers.map((offer) => {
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
  /** The search was left without a citation. */
  onCancel?: () => void;
}

/**
 * The citations of one statement while the page is edited: a row each,
 * removed rows struck through until Save, and the search to add one when
 * `adding`. Nothing at all while there is nothing to show.
 */
const ClaimCitations = ({
  target,
  claim,
  adding,
  onAddingChange,
  onCancel,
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
        <div className="@2xl:pe-(--row-ends)">
          <AddCitation
            claim={claim}
            onAdded={(citationId, isNew) => {
              onAddingChange(false);
              setFocus(isNew ? citationId : null);
            }}
            onCancel={() => {
              onAddingChange(false);
              onCancel?.();
            }}
            target={target}
          />
        </div>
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

/** The way to cite a statement once more, under its citations. */
const AddCitationButton = ({
  claim,
  onAdd,
}: {
  claim: string;
  onAdd: () => void;
}) => {
  const { t } = useTranslation("persons");
  return (
    <Button
      aria-label={t("evidence.addFor", { claim })}
      className="text-muted-foreground shrink-0"
      data-variant="ghost"
      onClick={onAdd}
    >
      <PlusIcon aria-hidden="true" />
      {/* In a span, or the icon alone would make the button a square. */}
      <span>{t("evidence.add")}</span>
    </Button>
  );
};

/**
 * The citations of one statement: read as lines; while editing, as rows
 * of the page's draft with the way to cite it once more.
 */
export const ClaimEvidencePanel = ({
  target,
  claim,
  adding,
  onAddingChange,
  onCancel,
}: ClaimCitationsProps) => {
  const editing = useEditing();
  if (!editing) {
    return <CitationLines target={target} />;
  }
  return (
    <>
      <ClaimCitations
        adding={adding}
        claim={claim}
        onAddingChange={onAddingChange}
        onCancel={onCancel}
        target={target}
      />
      {adding ? null : (
        <div>
          <AddCitationButton
            claim={claim}
            onAdd={() => {
              onAddingChange(true);
            }}
          />
        </div>
      )}
    </>
  );
};

export interface ClaimEvidence {
  /**
   * The count of citations in the statement's citation column, in both
   * states; it unfolds them. While editing it is there without citations
   * too, as the way to cite the statement.
   */
  mark: ReactNode;
  /** What the mark unfolds: the citations, and while editing their rows. */
  panel: ReactNode;
}

/**
 * Everything a statement needs to carry its evidence, in two parts its
 * page places itself: the mark in the citation column and the panel under
 * the statement (D-98, D-102).
 */
export const useClaimEvidence = (
  target: Target | null,
  claim: string,
  /**
   * Makes the statement a record of the draft when it is only typed so
   * far (a new birth): the mark then shows while editing, and a press
   * makes the record and opens the search to cite it.
   */
  makeReal?: () => Promise<void>
): ClaimEvidence => {
  const editing = useEditing();
  const snapshot = useSnapshot();
  const [open, setOpen] = useState(false);
  const [adding, setAdding] = useState(false);
  const id = useId();
  if (!editing && adding) {
    setAdding(false);
  }
  // Only typed so far: nothing to cite until it can be made a record.
  if (target === null && !(editing && makeReal)) {
    return { mark: null, panel: null };
  }
  const count = target ? citationCountOf(snapshot, target) : 0;
  const shown = editing || count > 0;
  const toggle = async () => {
    if (target === null) {
      await makeReal?.();
    }
    if (!open && editing && count === 0) {
      setAdding(true);
    }
    if (open) {
      setAdding(false);
    }
    setOpen(!open);
  };
  const mark = shown ? (
    <EvidenceMark
      claim={claim}
      controls={id}
      count={count}
      onToggle={() => {
        void toggle();
      }}
      open={open}
    />
  ) : null;
  if (target === null) {
    return { mark, panel: null };
  }
  const rows = (
    <div className="flex min-w-0 flex-col gap-1 pt-1 pb-2">
      <ClaimEvidencePanel
        adding={adding}
        claim={claim}
        onAddingChange={setAdding}
        onCancel={() => {
          if (count === 0) {
            setOpen(false);
          }
        }}
        target={target}
      />
    </div>
  );
  return {
    mark,
    panel: shown ? (
      <Collapsible open={open}>
        <CollapsiblePanel hiddenUntilFound id={id}>
          {rows}
        </CollapsiblePanel>
      </Collapsible>
    ) : null,
  };
};
