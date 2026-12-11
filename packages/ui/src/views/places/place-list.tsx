import { Field, FieldLabel } from "@ui-sdk/react/field";
import {
  Popover,
  PopoverContent,
  PopoverTitle,
  PopoverTrigger,
} from "@ui-sdk/react/popover";
import {
  SegmentedControl,
  SegmentedControlIndicator,
  SegmentedControlItem,
} from "@ui-sdk/react/segmented-control";
import {
  Tree,
  TreeGroup,
  TreeItem,
  TreeItemIndicator,
  TreeItemLabel,
} from "@ui-sdk/react/tree";
import type { TreeItemData } from "@ui-sdk/react/tree";
import type { TFunction } from "i18next";
import { MapPinIcon, SlidersHorizontalIcon } from "lucide-react";
import { useDeferredValue, useEffect, useMemo, useState } from "react";

import { openContextMenu } from "../../components/context-menu";
import { DataTable } from "../../components/data-table/data-table";
import type { DataTableColumn } from "../../components/data-table/data-table";
import { SearchField } from "../../components/data-table/toolbar";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "../../components/empty";
import {
  updateRegisterFilter,
  useRegisterFilter,
} from "../../components/filters/store";
import { FoundText } from "../../components/found-text";
import { Highlight, SearchHighlight } from "../../components/highlight";
import { markRegister, Morph, registerMorph } from "../../components/morph";
import { recordMenuActions } from "../../components/record-actions";
import { useLocale, useTranslation } from "../../i18n";
import { foundRows } from "../../lib/search";
import type { SearchResult } from "../../lib/search";
import { useIsMobile } from "../../lib/use-media-query";
import { useRegisterSearch } from "../../lib/use-register-search";
import { useSnapshot } from "../../state/app";
import { createListState, rememberOrder } from "../../state/lists";
import { navigate } from "../../state/router";
import { buildPlaceSearchIndex } from "./search";
import { buildPlaceTree, placeOrder, searchPlaceTree } from "./tree";
import type { PlaceNode } from "./tree";

/** The search text lives in the filter store, like every register's. */
const PLACES_REGISTER = "places";

type Mode = "tree" | "list";
const MODES: readonly Mode[] = ["tree", "list"];

const isMode = (value: unknown): value is Mode =>
  MODES.some((mode) => mode === value);

const toItems = (nodes: readonly PlaceNode[]): TreeItemData[] =>
  nodes.map((node) => ({
    label: node.name,
    value: node.id,
    ...(node.children.length > 0 ? { children: toItems(node.children) } : {}),
  }));

const flatten = (nodes: readonly PlaceNode[], out: PlaceNode[] = []) => {
  for (const node of nodes) {
    out.push(node);
    flatten(node.children, out);
  }
  return out;
};

/** How the list is shown and its open branches outlive it, for the way back. */
const usePlaceList = createListState<{
  mode: Mode;
  expanded: readonly string[] | null;
}>({ expanded: null, mode: "tree" });

const rememberPlaces = (nodes: readonly PlaceNode[]): void => {
  rememberOrder(
    "places",
    nodes.map((node) => node.id)
  );
};

const selectPlace = (id: string): void => {
  markRegister("places", id);
  navigate({ id, view: "places" });
};

const PlaceItems = ({ nodes }: { nodes: readonly PlaceNode[] }) => {
  const { t } = useTranslation("places");
  return nodes.map((node) => {
    const isBranch = node.children.length > 0;
    return (
      <TreeItem key={node.id} label={node.name} value={node.id}>
        <Morph at={registerMorph("places", node.id)} part="surface">
          <TreeItemLabel
            className="h-11 rounded-xl md:h-10"
            onContextMenu={(event) => {
              openContextMenu(recordMenuActions("place", node.id), event);
            }}
          >
            {isBranch ? <TreeItemIndicator /> : null}
            <span className="flex min-w-0 flex-1 flex-col">
              <Morph at={registerMorph("places", node.id)} part="title">
                <span className="truncate">
                  <Highlight text={node.name} />
                </span>
              </Morph>
              <FoundText id={node.id} />
            </span>
            <span className="text-muted-foreground hidden w-40 shrink-0 truncate text-sm sm:inline">
              {t(`domain:placeType.${node.type}`)}
            </span>
            <span
              className="text-muted-foreground w-14 shrink-0 text-end text-sm tabular-nums"
              title={t("tree.eventCount", { count: node.totalEvents })}
            >
              {node.totalEvents > 0 ? node.totalEvents : ""}
            </span>
          </TreeItemLabel>
        </Morph>
        {isBranch ? (
          <TreeGroup>
            <PlaceItems nodes={node.children} />
          </TreeGroup>
        ) : null}
      </TreeItem>
    );
  });
};

interface PlaceTreeProps {
  nodes: readonly PlaceNode[];
  /** Branches open at first; the tree is mounted anew for every search. */
  expanded: readonly string[];
  /** A search opens the branches of its hits and leaves the user's alone. */
  searching: boolean;
}

const PlaceTree = ({ nodes, expanded, searching }: PlaceTreeProps) => {
  const { t } = useTranslation("places");
  const [open, setOpen] = useState(() => [
    // Without a search, the branches are as the user last left them.
    ...((searching ? null : usePlaceList.getState().expanded) ?? expanded),
  ]);
  const items = useMemo(() => toItems(nodes), [nodes]);
  return (
    <Tree
      aria-label={t("tree.label")}
      className="w-full max-w-none px-2 py-2 md:px-3"
      expandOnPress={false}
      expanded={open}
      items={items}
      onExpandedChange={(ids: string[]) => {
        setOpen(ids);
        if (!searching) {
          usePlaceList.setState({ expanded: ids });
        }
      }}
      onValueChange={(next: string | null) => {
        if (next) {
          selectPlace(next);
        }
      }}
      value={null}
    >
      <PlaceItems nodes={nodes} />
    </Tree>
  );
};

const rowId = (node: PlaceNode): string => node.id;
const placeName = (node: PlaceNode): string => node.name;

const placeColumns = (t: TFunction<"places">): DataTableColumn<PlaceNode>[] => [
  {
    cell: (node) => (
      <span className="flex min-w-0 flex-col">
        <Morph at={registerMorph("places", node.id)} part="title">
          <span className="block truncate font-medium">
            <Highlight text={node.name} />
          </span>
        </Morph>
        <FoundText id={node.id} />
      </span>
    ),
    header: t("fields.name"),
    id: "name",
    sortValue: (node) => node.name,
  },
  {
    cell: (node) => t(`domain:placeType.${node.type}`),
    header: t("fields.type"),
    id: "type",
    sortValue: (node) => t(`domain:placeType.${node.type}`),
    width: "32%",
  },
  {
    align: "end",
    cell: (node) => (
      <span className="tabular-nums">
        {node.totalEvents > 0 ? node.totalEvents : ""}
      </span>
    ),
    header: t("fields.events"),
    id: "events",
    sortValue: (node) => node.totalEvents,
    width: "5.5rem",
  },
];

interface PlaceTableProps {
  nodes: readonly PlaceNode[];
  search: SearchResult | null;
}

/** Every place in one list; of a search, the places it found. */
const PlaceTable = ({ nodes, search }: PlaceTableProps) => {
  const { t } = useTranslation("places");
  // The tree keeps what lies above and below a hit; a list has no branches.
  const rows = useMemo(
    () => foundRows(flatten(nodes), search),
    [nodes, search]
  );
  const columns = useMemo(() => placeColumns(t), [t]);
  return (
    <DataTable
      columns={columns}
      countLabel={t("count", { count: rows.length })}
      findText={placeName}
      defaultSort={{ columnId: "name", direction: "asc" }}
      label={t("tree.label")}
      morphSection="places"
      onRowAction={(node) => {
        selectPlace(node.id);
      }}
      onOrder={rememberPlaces}
      onRowContextMenu={(node, event) => {
        openContextMenu(recordMenuActions("place", node.id), event);
      }}
      rank={search?.rank}
      rowId={rowId}
      rows={rows}
    />
  );
};

/** How the list is shown: as the tree of places or as one flat list. */
const PlaceOptions = () => {
  const { t } = useTranslation("places");
  const mode = usePlaceList((state) => state.mode);
  return (
    <Popover>
      <PopoverTrigger className="w-auto shrink-0 gap-1.5 px-2.5">
        <SlidersHorizontalIcon aria-hidden="true" />
        <span className="max-md:sr-only">{t("common:actions.options")}</span>
      </PopoverTrigger>
      <PopoverContent className="w-72">
        <PopoverTitle>{t("common:actions.options")}</PopoverTitle>
        <Field>
          <FieldLabel>{t("mode.label")}</FieldLabel>
          <SegmentedControl
            aria-label={t("mode.label")}
            onValueChange={(next: string | null) => {
              if (isMode(next)) {
                usePlaceList.setState({ mode: next });
              }
            }}
            value={mode}
          >
            <SegmentedControlIndicator />
            {MODES.map((option) => (
              <SegmentedControlItem
                className="flex-1"
                key={option}
                value={option}
              >
                {t(`mode.${option}`)}
              </SegmentedControlItem>
            ))}
          </SegmentedControl>
        </Field>
      </PopoverContent>
    </Popover>
  );
};

/** Search, then the list's own options, for the page's toolbar. */
export const PlaceToolbar = () => {
  const { t } = useTranslation("places");
  const { query } = useRegisterFilter(PLACES_REGISTER);
  return (
    <>
      <SearchField
        label={t("search")}
        onChange={(next) => {
          updateRegisterFilter(PLACES_REGISTER, { query: next });
        }}
        value={query}
      />
      <PlaceOptions />
    </>
  );
};

/** The register: the places themselves, as a tree or a list. */
export const PlaceList = () => {
  const { t } = useTranslation("places");
  const snapshot = useSnapshot();
  const locale = useLocale();
  const { query } = useRegisterFilter(PLACES_REGISTER);
  const mode = usePlaceList((state) => state.mode);
  const deferredQuery = useDeferredValue(query);

  const tree = useMemo(
    () => buildPlaceTree(snapshot, locale),
    [snapshot, locale]
  );
  const search = useRegisterSearch(
    snapshot,
    deferredQuery,
    buildPlaceSearchIndex
  );
  const result = useMemo(
    () => searchPlaceTree(tree.roots, search),
    [tree, search]
  );
  const searching = search !== null;
  const isMobile = useIsMobile();
  const expanded = useMemo(() => {
    if (searching) {
      return result.expanded;
    }
    return tree.roots.map((root) => root.id);
  }, [searching, result, tree]);
  useEffect(() => {
    if (mode === "tree") {
      rememberOrder("places", placeOrder(result.roots));
    }
  }, [mode, result]);

  let body = (
    <Empty>
      <EmptyHeader>
        <EmptyMedia>
          <MapPinIcon />
        </EmptyMedia>
        <EmptyTitle>
          {searching ? t("noMatch.title") : t("empty.title")}
        </EmptyTitle>
        <EmptyDescription>
          {searching ? t("noMatch.description") : t("empty.description")}
        </EmptyDescription>
      </EmptyHeader>
    </Empty>
  );
  if (result.roots.length > 0 && mode === "tree") {
    body = (
      <div className="urahn-scroll h-full">
        <PlaceTree
          expanded={expanded}
          nodes={result.roots}
          key={deferredQuery.trim()}
          searching={searching}
        />
      </div>
    );
  } else if (result.roots.length > 0) {
    body = <PlaceTable nodes={result.roots} search={search} />;
  }

  return (
    <>
      <div className="min-h-0 flex-1">
        <SearchHighlight search={search}>{body}</SearchHighlight>
      </div>
      {/* A phone shows no count under the list, so the hits are said here. */}
      {searching && (mode === "tree" || isMobile) ? (
        <output className="border-border text-muted-foreground block shrink-0 border-t px-4 py-1.5 text-xs">
          {t("matches", { count: result.matchCount })}
        </output>
      ) : null}
    </>
  );
};
