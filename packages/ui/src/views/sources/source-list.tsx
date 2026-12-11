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
import { recordMenuActions } from "../../components/record-actions";
import { useLocale, useTranslation } from "../../i18n";
import { foundRows } from "../../lib/search";
import { useIsMobile } from "../../lib/use-media-query";
import { useRegisterSearch } from "../../lib/use-register-search";
import { useSnapshot } from "../../state/app";
import { rememberOrder } from "../../state/lists";
import { SOURCES_REGISTER, sourceFilterFields, sourcePresets } from "./filters";
import {
  flattenGroups,
  groupSources,
  sourceEntries,
  sourceOrder,
} from "./grouping";
import type { SourceEntry, SourceListItem } from "./grouping";
import { buildSourceSearchIndex } from "./search";

const GROUP_HEIGHT = 40;
const SOURCE_HEIGHT = 52;
const SOURCE_HEIGHT_MOBILE = 60;

const itemKey = (item: SourceListItem): string => item.key;
const sourceItemText = (item: SourceListItem): string =>
  item.kind === "group"
    ? (item.repository?.name ?? "")
    : item.entry.source.title;

const SourceRow = ({ entry }: { entry: SourceEntry }) => {
  const { t } = useTranslation("sources");
  const { source } = entry;
  return (
    <MorphLink
      className="hover:bg-muted mx-2 flex h-full items-center gap-4 rounded-xl px-3 no-underline transition-colors md:mx-3 md:px-4"
      id={source.id}
      onContextMenu={(event) => {
        openContextMenu(recordMenuActions("source", source.id), event);
      }}
      section="sources"
      slot={REGISTER_SLOT}
    >
      <span className="flex min-w-0 flex-1 flex-col">
        <Morph at={registerMorph("sources", source.id)} part="title">
          <span className="truncate font-medium">
            <Highlight text={source.title} />
          </span>
        </Morph>
        {/* The line under the title is the find's, where the search has one. */}
        <FoundText id={source.id}>
          <span className="text-muted-foreground truncate text-xs md:hidden">
            {[t(`domain:sourceType.${source.type}`), source.callNumber]
              .filter(Boolean)
              .join(" · ")}
          </span>
        </FoundText>
      </span>
      <span className="text-muted-foreground w-40 shrink-0 truncate text-sm max-md:hidden">
        {t(`domain:sourceType.${source.type}`)}
      </span>
      <span className="text-muted-foreground w-32 shrink-0 truncate text-sm max-md:hidden">
        <Highlight text={source.callNumber ?? ""} />
      </span>
      <span
        className="text-muted-foreground w-10 shrink-0 text-end text-sm tabular-nums"
        title={t("citations.count", { count: entry.citationCount })}
      >
        {entry.citationCount}
      </span>
    </MorphLink>
  );
};

const GroupHeader = ({
  item,
}: {
  item: Extract<SourceListItem, { kind: "group" }>;
}) => {
  const { t } = useTranslation("sources");
  return (
    <div className="text-muted-foreground mx-2 flex h-full items-end gap-2 px-3 pb-1.5 text-xs font-medium tracking-wide uppercase md:mx-3 md:px-4">
      <span className="min-w-0 flex-1 truncate">
        {item.repository ? (
          <Highlight text={item.repository.name} />
        ) : (
          t("list.withoutRepository")
        )}
      </span>
      <span className="tabular-nums">{item.count}</span>
    </div>
  );
};

/** What the register shows: the sources the search and the filters let through. */
export const useVisibleSources = () => {
  const { t } = useTranslation("sources");
  const snapshot = useSnapshot();
  const state = useRegisterFilter(SOURCES_REGISTER);
  const query = useDeferredValue(state.query);
  const search = useRegisterSearch(snapshot, query, buildSourceSearchIndex);
  const entries = useMemo(() => sourceEntries(snapshot), [snapshot]);
  const found = useMemo(() => foundRows(entries, search), [entries, search]);
  const fields = useMemo(
    () => sourceFilterFields(t, snapshot.repositories),
    [t, snapshot.repositories]
  );
  const filtered = useFilteredRows(SOURCES_REGISTER, fields, found);
  return { ...filtered, query: state.query, search };
};

export type VisibleSources = ReturnType<typeof useVisibleSources>;

/** Views, search and filter of the register, for the page's toolbar. */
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
    </>
  );
};

/** The register: the visible sources, grouped by the archive that holds them. */
export const SourceList = ({
  sources: { canReset, glideKey, search, visible },
}: {
  sources: VisibleSources;
}) => {
  const { t } = useTranslation("sources");
  const snapshot = useSnapshot();
  const locale = useLocale();
  const isMobile = useIsMobile();
  const items = useMemo(
    () => flattenGroups(groupSources(snapshot, visible, search, locale)),
    [snapshot, search, visible, locale]
  );
  useEffect(() => {
    rememberOrder("sources", sourceOrder(items));
  }, [items]);
  const sourceHeight = isMobile ? SOURCE_HEIGHT_MOBILE : SOURCE_HEIGHT;

  return (
    <nav aria-label={t("title")} className="min-h-0 flex-1">
      {items.length === 0 ? (
        <Empty>
          <EmptyHeader>
            <EmptyMedia>
              <BookOpenIcon />
            </EmptyMedia>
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
          <VirtualList
            findText={sourceItemText}
            glideKey={glideKey}
            itemHeight={(item) =>
              item.kind === "group" ? GROUP_HEIGHT : sourceHeight
            }
            itemKey={itemKey}
            items={items}
            label={t("title")}
            renderItem={(item) =>
              item.kind === "group" ? (
                <GroupHeader item={item} />
              ) : (
                <SourceRow entry={item.entry} />
              )
            }
          />
        </SearchHighlight>
      )}
    </nav>
  );
};
