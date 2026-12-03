import { SOURCE_TYPES } from "@urahn/core";
import type { SourceType } from "@urahn/core";
import { BookOpenIcon } from "lucide-react";
import { useDeferredValue, useEffect, useMemo } from "react";

import { openContextMenu } from "../../components/context-menu";
import { FilterSelect, SearchField } from "../../components/data-table/toolbar";
import { VirtualList } from "../../components/data-table/virtual-list";
import { FoundText } from "../../components/found-text";
import {
  Highlight,
  SearchHighlight,
  useFind,
} from "../../components/highlight";
import {
  Morph,
  MorphLink,
  REGISTER_SLOT,
  registerMorph,
} from "../../components/morph";
import { EmptyState } from "../../components/page";
import { recordMenuActions } from "../../components/record-actions";
import { useLocale, useTranslation } from "../../i18n";
import { useIsMobile } from "../../lib/use-media-query";
import { useRegisterSearch } from "../../lib/use-register-search";
import { useSnapshot } from "../../state/app";
import { createListState, rememberOrder } from "../../state/lists";
import { flattenGroups, groupSources, sourceOrder } from "./grouping";
import type { SourceEntry, SourceListItem } from "./grouping";
import { buildSourceSearchIndex } from "./search";

const ALL = "all";
const TYPE_FILTERS: readonly (SourceType | typeof ALL)[] = [
  ALL,
  ...SOURCE_TYPES,
];
const GROUP_HEIGHT = 32;
const SOURCE_HEIGHT = 52;
const SOURCE_HEIGHT_MOBILE = 60;

const itemKey = (item: SourceListItem): string => item.key;

/** Search and filter outlive the list, so they are still set on return. */
const useSourceList = createListState<{
  query: string;
  type: SourceType | typeof ALL;
}>({ query: "", type: ALL });

const SourceRow = ({ entry }: { entry: SourceEntry }) => {
  const { t } = useTranslation("sources");
  const { source } = entry;
  // The line under the title is the find's, where the search has one to show.
  const found = Boolean(useFind(source.id)?.text);
  return (
    <MorphLink
      className="hover:bg-muted flex h-full items-center gap-4 px-4 no-underline md:px-6"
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
        {found ? (
          <FoundText id={source.id} />
        ) : (
          <span className="text-muted-foreground truncate text-xs md:hidden">
            {[t(`domain:sourceType.${source.type}`), source.callNumber]
              .filter(Boolean)
              .join(" · ")}
          </span>
        )}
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
    <div className="bg-surface border-border text-muted-foreground flex h-full items-center gap-2 border-y px-4 text-xs font-semibold md:px-6">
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

/** The register: all sources, grouped by the archive that holds them. */
export const SourceList = () => {
  const { t } = useTranslation("sources");
  const snapshot = useSnapshot();
  const locale = useLocale();
  const isMobile = useIsMobile();
  const { query, type } = useSourceList();
  const deferredQuery = useDeferredValue(query);
  const search = useRegisterSearch(
    snapshot,
    deferredQuery,
    buildSourceSearchIndex
  );
  const items = useMemo(
    () => flattenGroups(groupSources(snapshot, { search, type }, locale)),
    [snapshot, search, type, locale]
  );
  useEffect(() => {
    rememberOrder("sources", sourceOrder(items));
  }, [items]);
  const sourceHeight = isMobile ? SOURCE_HEIGHT_MOBILE : SOURCE_HEIGHT;
  const filtered = deferredQuery.trim() !== "" || type !== ALL;

  return (
    <>
      <div className="border-border flex shrink-0 flex-wrap items-center gap-2 border-b px-3 py-2">
        <SearchField
          className="min-w-32 flex-1 md:max-w-md"
          label={t("list.search")}
          onChange={(next) => {
            useSourceList.setState({ query: next });
          }}
          value={query}
        />
        <FilterSelect
          label={t("fields.type")}
          onChange={(next) => {
            useSourceList.setState({ type: next });
          }}
          options={TYPE_FILTERS.map((option) => ({
            label:
              option === ALL
                ? t("list.anyType")
                : t(`domain:sourceType.${option}`),
            value: option,
          }))}
          value={type}
        />
      </div>
      <nav aria-label={t("title")} className="min-h-0 flex-1">
        {items.length === 0 ? (
          <EmptyState
            description={
              filtered ? t("noMatch.description") : t("empty.description")
            }
            icon={<BookOpenIcon />}
            title={filtered ? t("noMatch.title") : t("empty.title")}
          />
        ) : (
          <SearchHighlight finds={search?.finds} query={deferredQuery}>
            <VirtualList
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
    </>
  );
};
