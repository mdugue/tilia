import { SOURCE_TYPES } from "@tilia/core";
import type { SourceType } from "@tilia/core";
import {
  SegmentedControl,
  SegmentedControlIndicator,
  SegmentedControlItem,
} from "@ui-sdk/react/segmented-control";
import { BookOpenIcon } from "lucide-react";
import { useDeferredValue, useMemo, useState } from "react";

import { FilterSelect, SearchField } from "../../components/data-table/toolbar";
import { VirtualList } from "../../components/data-table/virtual-list";
import { EmptyState } from "../../components/page";
import { useLocale, useTranslation } from "../../i18n";
import { useIsMobile } from "../../lib/use-media-query";
import { useSnapshot } from "../../state/app";
import { flattenGroups, groupSources } from "./grouping";
import type { SourceEntry, SourceListItem } from "./grouping";
import { RepositoryList } from "./repository-list";

type Pane = "sources" | "repositories";
const PANES: readonly Pane[] = ["sources", "repositories"];
const ALL = "all";
const TYPE_FILTERS: readonly (SourceType | typeof ALL)[] = [
  ALL,
  ...SOURCE_TYPES,
];
const GROUP_HEIGHT = 32;
const SOURCE_HEIGHT = 52;
const SOURCE_HEIGHT_MOBILE = 60;

const isPane = (value: unknown): value is Pane =>
  PANES.some((pane) => pane === value);

const itemKey = (item: SourceListItem): string => item.key;

const SourceRow = ({
  entry,
  selected,
}: {
  entry: SourceEntry;
  selected: boolean;
}) => {
  const { t } = useTranslation("sources");
  const { source } = entry;
  return (
    <a
      aria-current={selected ? "page" : undefined}
      className="hover:bg-muted aria-[current]:bg-accent-soft flex h-full items-center gap-3 px-4 no-underline"
      href={`#/sources/${encodeURIComponent(source.id)}`}
    >
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="truncate font-medium">{source.title}</span>
        <span className="text-muted-foreground truncate text-xs">
          {[t(`domain:sourceType.${source.type}`), source.callNumber]
            .filter(Boolean)
            .join(" · ")}
        </span>
      </span>
      <span
        className="text-muted-foreground shrink-0 text-xs tabular-nums"
        title={t("citations.count", { count: entry.citationCount })}
      >
        {entry.citationCount}
      </span>
    </a>
  );
};

const GroupHeader = ({
  item,
}: {
  item: Extract<SourceListItem, { kind: "group" }>;
}) => {
  const { t } = useTranslation("sources");
  return (
    <div className="bg-surface border-border text-muted-foreground flex h-full items-center gap-2 border-y px-4 text-xs font-semibold">
      <span className="min-w-0 flex-1 truncate">
        {item.repository?.name ?? t("list.withoutRepository")}
      </span>
      <span className="tabular-nums">{item.count}</span>
    </div>
  );
};

const SourceList = ({ selectedId }: { selectedId: string | null }) => {
  const { t } = useTranslation("sources");
  const snapshot = useSnapshot();
  const locale = useLocale();
  const isMobile = useIsMobile();
  const [query, setQuery] = useState("");
  const [type, setType] = useState<SourceType | typeof ALL>(ALL);
  const deferredQuery = useDeferredValue(query);
  const items = useMemo(
    () =>
      flattenGroups(
        groupSources(snapshot, { query: deferredQuery, type }, locale)
      ),
    [snapshot, deferredQuery, type, locale]
  );
  const sourceHeight = isMobile ? SOURCE_HEIGHT_MOBILE : SOURCE_HEIGHT;
  const filtered = deferredQuery.trim() !== "" || type !== ALL;

  return (
    <>
      <div className="border-border flex shrink-0 flex-wrap items-center gap-2 border-b px-3 py-2">
        <SearchField
          className="min-w-32 flex-1"
          label={t("list.search")}
          onChange={setQuery}
          value={query}
        />
        <FilterSelect
          label={t("fields.type")}
          onChange={setType}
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
                <SourceRow
                  entry={item.entry}
                  selected={item.entry.source.id === selectedId}
                />
              )
            }
          />
        )}
      </nav>
    </>
  );
};

/** Left pane: the sources by archive, or the archives themselves. */
export const SourceBrowser = ({
  selectedId,
}: {
  selectedId: string | null;
}) => {
  const { t } = useTranslation("sources");
  const [pane, setPane] = useState<Pane>("sources");
  return (
    <>
      <div className="border-border shrink-0 border-b px-3 py-2">
        <SegmentedControl
          aria-label={t("pane.label")}
          className="w-full"
          onValueChange={(next: string | null) => {
            if (isPane(next)) {
              setPane(next);
            }
          }}
          value={pane}
        >
          <SegmentedControlIndicator />
          {PANES.map((option) => (
            <SegmentedControlItem
              className="flex-1"
              key={option}
              value={option}
            >
              {t(`pane.${option}`)}
            </SegmentedControlItem>
          ))}
        </SegmentedControl>
      </div>
      {pane === "sources" ? (
        <SourceList selectedId={selectedId} />
      ) : (
        <RepositoryList />
      )}
    </>
  );
};
