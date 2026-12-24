import { Field, FieldLabel } from "@ui-sdk/react/field";
import { BookOpenIcon } from "lucide-react";
import { useDeferredValue, useEffect, useMemo } from "react";

import { openContextMenu } from "../../components/context-menu";
import { SearchField } from "../../components/data-table/toolbar";
import { VirtualList } from "../../components/data-table/virtual-list";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "../../components/empty";
import { EmptyPicture } from "../../components/empty-picture";
import { FilterBar, PresetBar } from "../../components/filters/filter-bar";
import {
  updateRegisterFilter,
  useFilteredRows,
  useRegisterFilter,
} from "../../components/filters/store";
import { FoundText } from "../../components/found-text";
import { Highlight, SearchHighlight } from "../../components/highlight";
import {
  Morph,
  MorphLink,
  REGISTER_SLOT,
  registerMorph,
} from "../../components/morph";
import {
  mergeMenuAction,
  recordMenuActions,
} from "../../components/record-actions";
import { ChoiceControl } from "../../components/record-field";
import { RegisterOptions } from "../../components/register-options";
import { BandTicks, bandAxis, YearBand } from "../../components/year-band";
import type { BandAxis } from "../../components/year-band";
import { useLocale, useTranslation } from "../../i18n";
import { useLabels } from "../../lib/labels";
import { foundRows } from "../../lib/search";
import { useIsMobile } from "../../lib/use-media-query";
import { useRegisterSearch } from "../../lib/use-register-search";
import { useSnapshot } from "../../state/app";
import { createListState, rememberOrder } from "../../state/lists";
import { SOURCES_REGISTER, sourceFilterFields, sourcePresets } from "./filters";
import {
  archiveOf,
  DEFAULT_SOURCE_VIEW,
  flattenGroups,
  groupSources,
  SOURCE_GROUPINGS,
  SOURCE_SORTS,
  sourceEntries,
  sourceOrder,
} from "./grouping";
import type { SourceGroupHead, SourceListItem, SourceView } from "./grouping";
import { buildSourceSearchIndex } from "./search";
import { ScanCard, SourceFigure } from "./source-figure";

const GROUP_HEIGHT = 48;
/** Two lines beside the figure: the title, and who is in the source. */
const SOURCE_HEIGHT = 56;
/** A row with a scan: its page is to be recognised, not only seen. */
const SCAN_HEIGHT = 72;
/** Room for a title of two lines: archives name their books at length. */
const SOURCE_HEIGHT_MOBILE = 80;
/** So many persons are named under a title; the line has room for no more. */
const PERSONS_NAMED = 6;

/** How the list is shown outlives it, for the way back. */
const useSourceView = createListState<SourceView>(DEFAULT_SOURCE_VIEW);

const itemKey = (item: SourceListItem): string => item.key;

/** The widths of the columns, shared by the rows and their header. */
const CALL_NUMBER_COLUMN = "w-28 shrink-0 truncate max-lg:hidden";
const YEARS_COLUMN = "urahn-band-column max-w-56 max-lg:hidden";
const PERSONS_COLUMN = "w-20 shrink-0 text-end tabular-nums max-md:hidden";
const CITATIONS_COLUMN = "w-24 shrink-0 text-end tabular-nums max-md:hidden";

const useGroupLabel = () => {
  const { t } = useTranslation("sources");
  return (head: SourceGroupHead): string => {
    if (head.by === "repository") {
      return head.repository?.name ?? t("list.withoutRepository");
    }
    return head.by === "type" ? t(`domain:sourceType.${head.type}`) : "";
  };
};

/** The line under a title: what the head of the group does not say, then who. */
const SourceDetails = ({
  item: { entry, typeAtHead, archiveAtHead },
}: {
  item: Extract<SourceListItem, { kind: "source" }>;
}) => {
  const { t } = useTranslation("sources");
  const snapshot = useSnapshot();
  const labels = useLabels();
  const { source, personIds, citationCount } = entry;
  const kind = typeAtHead ? "" : t(`domain:sourceType.${source.type}`);
  const archive = archiveAtHead
    ? ""
    : (archiveOf(snapshot, source)?.name ?? "");
  const names = personIds
    .slice(0, PERSONS_NAMED)
    .map((personId) => labels.person(personId))
    .join(", ");
  return (
    <span className="text-muted-foreground truncate text-xs">
      {/* Where a column has no room, what it says stands here. */}
      {source.callNumber ? (
        <span className="lg:hidden">{`${source.callNumber} · `}</span>
      ) : null}
      {citationCount > 0 ? (
        <span className="md:hidden">
          {`${t("citations.count", { count: citationCount })} · `}
        </span>
      ) : null}
      {[archive, kind, names].filter(Boolean).join(" · ")}
    </span>
  );
};

const SourceRow = ({
  item,
  axis,
  wide,
}: {
  item: Extract<SourceListItem, { kind: "source" }>;
  axis: BandAxis | null;
  wide: boolean;
}) => {
  const { t } = useTranslation("sources");
  const locale = useLocale();
  const { source, scan, years, personIds, citationCount } = item.entry;
  return (
    <MorphLink
      className="hover:bg-muted border-border/70 mx-2 flex h-full items-center gap-4 border-b px-3 no-underline transition-colors md:mx-3 md:px-4"
      id={source.id}
      onContextMenu={(event) => {
        openContextMenu(recordMenuActions("source", source.id), event);
      }}
      section="sources"
      slot={REGISTER_SLOT}
    >
      <span className="flex min-w-0 flex-1 items-center gap-3">
        <SourceFigure scan={scan} type={source.type} wide={wide} />
        <span className="flex min-w-0 flex-1 flex-col">
          <Morph at={registerMorph("sources", source.id)} part="title">
            <span className="font-medium max-md:line-clamp-2 max-md:leading-tight md:truncate">
              <Highlight text={source.title} />
            </span>
          </Morph>
          {/* The line under the title is the find's, where the search has one. */}
          <FoundText id={source.id}>
            <SourceDetails item={item} />
          </FoundText>
        </span>
      </span>
      <span className={`text-muted-foreground text-sm ${CALL_NUMBER_COLUMN}`}>
        <Highlight text={source.callNumber ?? ""} />
      </span>
      {axis ? (
        <span className={YEARS_COLUMN}>
          <YearBand axis={axis} years={years} />
        </span>
      ) : null}
      <span className={`text-muted-foreground text-sm ${PERSONS_COLUMN}`}>
        {personIds.length > 0 ? (
          <>
            <span aria-hidden="true">
              {personIds.length.toLocaleString(locale)}
            </span>
            <span className="sr-only">
              {t("common:count.persons", { count: personIds.length })}
            </span>
          </>
        ) : null}
      </span>
      <span
        className={`text-muted-foreground text-sm ${CITATIONS_COLUMN}`}
        title={t("citations.count", { count: citationCount })}
      >
        {citationCount > 0 ? citationCount.toLocaleString(locale) : ""}
      </span>
    </MorphLink>
  );
};

/** What a group shares leads it: in plain words, with its number and kind. */
const GroupHeader = ({
  item,
}: {
  item: Extract<SourceListItem, { kind: "group" }>;
}) => {
  const { t } = useTranslation("sources");
  const label = useGroupLabel()(item.head);
  const archiveId =
    item.head.by === "repository" ? item.head.repository?.id : undefined;
  return (
    <div
      onContextMenu={(event) => {
        if (archiveId) {
          openContextMenu([mergeMenuAction("repository", archiveId)], event);
        }
      }}
      className="border-border/70 mx-2 flex h-full items-end gap-2 border-b px-3 pb-2 md:mx-3 md:px-4"
    >
      <span className="min-w-0 truncate text-sm font-semibold">
        <Highlight text={label} />
      </span>
      <span className="text-muted-foreground shrink-0 text-xs">
        {[
          t("list.count", { count: item.count }),
          item.sharedType ? t(`domain:sourceType.${item.sharedType}`) : "",
        ]
          .filter(Boolean)
          .join(" · ")}
      </span>
    </div>
  );
};

/** What the columns hold, over the list. */
const SourceHeader = ({ axis }: { axis: BandAxis | null }) => {
  const { t } = useTranslation("sources");
  return (
    <div
      aria-hidden="true"
      className="border-border text-muted-foreground flex h-8 shrink-0 items-center gap-4 border-b px-5 text-xs max-md:hidden md:px-7"
    >
      <span className="min-w-0 flex-1">{t("fields.title")}</span>
      <span className={CALL_NUMBER_COLUMN}>{t("fields.callNumber")}</span>
      {axis ? (
        <span className={YEARS_COLUMN} title={t("list.years")}>
          <BandTicks axis={axis} />
        </span>
      ) : null}
      <span className={PERSONS_COLUMN}>{t("list.persons")}</span>
      <span className={CITATIONS_COLUMN}>{t("list.citations")}</span>
    </div>
  );
};

/** How the list is shown: what divides it, and what it is sorted by. */
const SourceOptions = () => {
  const { t } = useTranslation("sources");
  const { grouping, sort } = useSourceView();
  return (
    <RegisterOptions
      label={t("common:actions.options")}
      title={t("common:actions.options")}
    >
      <Field>
        <FieldLabel>{t("list.grouping.label")}</FieldLabel>
        <ChoiceControl
          label={t("list.grouping.label")}
          onChange={(next) => {
            useSourceView.setState({ grouping: next });
          }}
          options={SOURCE_GROUPINGS.map((value) => ({
            label: t(`list.grouping.${value}`),
            value,
          }))}
          value={grouping}
        />
      </Field>
      <Field>
        <FieldLabel>{t("list.sort.label")}</FieldLabel>
        <ChoiceControl
          label={t("list.sort.label")}
          onChange={(next) => {
            useSourceView.setState({ sort: next });
          }}
          options={SOURCE_SORTS.map((value) => ({
            label: t(`list.sort.${value}`),
            value,
          }))}
          value={sort}
        />
      </Field>
    </RegisterOptions>
  );
};

/** What the register shows: the sources the search and the filters let through. */
export const useVisibleSources = () => {
  const { t } = useTranslation("sources");
  const snapshot = useSnapshot();
  const state = useRegisterFilter(SOURCES_REGISTER);
  const query = useDeferredValue(state.query);
  const search = useRegisterSearch(snapshot, query, buildSourceSearchIndex);
  const entries = sourceEntries(snapshot);
  const found = useMemo(() => foundRows(entries, search), [entries, search]);
  const fields = useMemo(
    () => sourceFilterFields(t, snapshot.repositories),
    [t, snapshot.repositories]
  );
  const filtered = useFilteredRows(SOURCES_REGISTER, fields, found);
  return { ...filtered, entries, query: state.query, search };
};

export type VisibleSources = ReturnType<typeof useVisibleSources>;

/** Views, search, filter and options of the register, for the page's toolbar. */
export const SourceToolbar = ({
  sources: { canReset, context, query, reset },
}: {
  sources: VisibleSources;
}) => {
  const { t } = useTranslation("sources");
  const presets = useMemo(() => sourcePresets(t), [t]);
  return (
    <>
      <PresetBar context={context} presets={presets} />
      <SearchField
        label={t("list.search")}
        onChange={(next) => {
          updateRegisterFilter(SOURCES_REGISTER, { query: next });
        }}
        value={query}
      />
      <FilterBar canReset={canReset} context={context} onReset={reset} />
      <SourceOptions />
    </>
  );
};

/** The register: the visible sources, by archive unless its options say otherwise. */
export const SourceList = ({
  sources: { canReset, entries, glideKey, search, visible },
}: {
  sources: VisibleSources;
}) => {
  const { t } = useTranslation("sources");
  const snapshot = useSnapshot();
  const locale = useLocale();
  const isMobile = useIsMobile();
  const view = useSourceView();
  const groupLabel = useGroupLabel();
  const items = useMemo(
    () =>
      flattenGroups(
        groupSources(snapshot, visible, {
          locale,
          search,
          typeLabel: (type) => t(`domain:sourceType.${type}`),
          view,
        })
      ),
    [snapshot, search, visible, locale, view, t]
  );
  // Rows glide to a new place when a filter or an option moves them.
  const shownBy = useMemo(() => ({ glideKey, view }), [glideKey, view]);
  // One axis for every source, so a filter does not stretch the bands.
  const axis = useMemo(() => bandAxis(entries), [entries]);
  useEffect(() => {
    rememberOrder("sources", sourceOrder(items));
  }, [items]);
  const hasScans = useMemo(() => entries.some(({ scan }) => scan), [entries]);
  const heightOf = (item: SourceListItem): number => {
    if (item.kind === "group") {
      return GROUP_HEIGHT;
    }
    if (isMobile) {
      return SOURCE_HEIGHT_MOBILE;
    }
    return item.entry.scan ? SCAN_HEIGHT : SOURCE_HEIGHT;
  };

  return (
    <nav aria-label={t("title")} className="flex min-h-0 flex-1 flex-col">
      {items.length === 0 ? (
        <Empty>
          <EmptyHeader>
            {canReset ? (
              <EmptyMedia>
                <BookOpenIcon />
              </EmptyMedia>
            ) : (
              <EmptyPicture motif="sources" />
            )}
            <EmptyTitle>
              {canReset ? t("noMatch.title") : t("empty.title")}
            </EmptyTitle>
            <EmptyDescription>
              {canReset ? t("noMatch.description") : t("empty.description")}
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <SearchHighlight search={search}>
          <SourceHeader axis={axis} />
          <div className="min-h-0 flex-1">
            <VirtualList
              findText={(item) =>
                item.kind === "group"
                  ? groupLabel(item.head)
                  : item.entry.source.title
              }
              glideKey={shownBy}
              itemHeight={heightOf}
              itemKey={itemKey}
              items={items}
              label={t("title")}
              renderItem={(item) =>
                item.kind === "group" ? (
                  <GroupHeader item={item} />
                ) : (
                  <SourceRow axis={axis} item={item} wide={hasScans} />
                )
              }
            />
          </div>
          {hasScans ? <ScanCard /> : null}
        </SearchHighlight>
      )}
    </nav>
  );
};
