import { Field, FieldLabel } from "@ui-sdk/react/field";
import { usePreference } from "@ui-sdk/react/preferences";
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
import { MapPinIcon } from "lucide-react";
import { useDeferredValue, useEffect, useMemo, useState } from "react";

import { openContextMenu } from "../../components/context-menu";
import { DataTable } from "../../components/data-table/data-table";
import type { DataTableColumn } from "../../components/data-table/data-table";
import { SearchField } from "../../components/data-table/toolbar";
import { hashLinkOf } from "../../components/edit-guards";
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
import { markRegister, Morph, registerMorph } from "../../components/morph";
import { recordMenuActions } from "../../components/record-actions";
import { RegisterOptions } from "../../components/register-options";
import { BandTicks, bandAxis, YearBand } from "../../components/year-band";
import type { BandAxis } from "../../components/year-band";
import { useLocale, useTranslation } from "../../i18n";
import { yearsText } from "../../lib/event-year";
import { foundRows } from "../../lib/search";
import type { SearchResult } from "../../lib/search";
import { useMediaQuery } from "../../lib/use-media-query";
import { useRegisterSearch } from "../../lib/use-register-search";
import { useSnapshot } from "../../state/app";
import { createListState, rememberOrder } from "../../state/lists";
import { formatRoute, navigate, recordRoute } from "../../state/router";
import { mapsPreference } from "../../state/settings";
import { PLACES_REGISTER, placeFilterFields, placePresets } from "./filters";
import { RegisterMap } from "./register-map";
import { buildPlaceSearchIndex } from "./search";
import { buildPlaceTree, placeOrder, searchPlaceTree } from "./tree";
import type { PlaceNode } from "./tree";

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

/** For what is no link: a place on the map. */
const selectPlace = (id: string): void => {
  markRegister("places", id);
  navigate({ id, view: "places" });
};

/** Wide enough for the map beside the list. */
const WIDE_QUERY = "(min-width: 80rem)";

/** The ids of every place that has places below it. */
const branchIds = (nodes: readonly PlaceNode[], out: string[] = []) => {
  for (const node of nodes) {
    if (node.children.length > 0) {
      out.push(node.id);
      branchIds(node.children, out);
    }
  }
  return out;
};

const countBelow = (node: PlaceNode): number =>
  node.children.reduce((sum, child) => sum + 1 + countBelow(child), 0);

interface PlaceItemsProps {
  nodes: readonly PlaceNode[];
  /** 0 for the places at the top. */
  depth: number;
  axis: BandAxis | null;
  /** The branches that were opened or closed by hand: only they move. */
  pressed: ReadonlySet<string>;
  onHighlight: (id: string | null) => void;
}

/** A country leads its places like a heading: how many, and who was there. */
const TopLabel = ({ node }: { node: PlaceNode }) => {
  const { t } = useTranslation("places");
  return (
    <>
      <Morph at={registerMorph("places", node.id)} part="title">
        <span className="truncate font-semibold">
          <Highlight text={node.name} />
        </span>
      </Morph>
      <span className="text-muted-foreground shrink-0 text-xs">
        {[
          t("count", { count: countBelow(node) }),
          node.persons > 0
            ? t("common:count.persons", { count: node.persons })
            : "",
        ]
          .filter(Boolean)
          .join(" · ")}
      </span>
      <span className="min-w-0 flex-1">
        <FoundText id={node.id} />
      </span>
    </>
  );
};

/** The column that says whether a map can show the place. */
const LOCATED_COLUMN = "flex w-6 shrink-0 justify-center";

/** A pin for a place with coordinates, a quiet dash for one without. */
const LocatedMark = ({ located }: { located: boolean }) => {
  const { t } = useTranslation("places");
  const words = t(located ? "list.locatedYes" : "list.locatedNo");
  return (
    <span className={LOCATED_COLUMN} title={words}>
      {located ? (
        <MapPinIcon
          aria-hidden="true"
          className="text-muted-foreground size-3.5"
        />
      ) : (
        <span aria-hidden="true" className="text-muted-foreground/60 text-xs">
          –
        </span>
      )}
      <span className="sr-only">{words}</span>
    </span>
  );
};

const PlaceLabel = ({
  node,
  axis,
}: {
  node: PlaceNode;
  axis: BandAxis | null;
}) => {
  const { t } = useTranslation("places");
  const locale = useLocale();
  // A place that only holds others is quiet; where things happened is not.
  const holdsOnly = node.ownEvents === 0;
  return (
    <>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="flex min-w-0 items-baseline gap-2">
          <Morph at={registerMorph("places", node.id)} part="title">
            <span
              className={`truncate ${holdsOnly ? "text-muted-foreground" : ""}`}
            >
              <Highlight text={node.name} />
            </span>
          </Morph>
          <span className="text-muted-foreground hidden shrink-0 text-xs sm:inline">
            {t(`domain:placeType.${node.type}`)}
          </span>
        </span>
        <FoundText id={node.id} />
      </span>
      {axis ? (
        <span className="urahn-band-column max-sm:hidden">
          <YearBand axis={axis} quiet={holdsOnly} years={node.years} />
        </span>
      ) : null}
      <span
        className={`w-20 shrink-0 text-end text-sm tabular-nums ${holdsOnly ? "text-muted-foreground" : ""}`}
      >
        {node.persons > 0 ? (
          <>
            <span aria-hidden="true">
              {node.persons.toLocaleString(locale)}
            </span>
            <span className="sr-only">
              {t("common:count.persons", { count: node.persons })}
            </span>
          </>
        ) : null}
      </span>
      <LocatedMark located={node.located} />
    </>
  );
};

const PlaceItems = ({
  nodes,
  depth,
  axis,
  pressed,
  onHighlight,
}: PlaceItemsProps) =>
  nodes.map((node) => {
    const isBranch = node.children.length > 0;
    return (
      <TreeItem key={node.id} label={node.name} value={node.id}>
        <Morph at={registerMorph("places", node.id)} part="surface">
          <TreeItemLabel
            render={({ children, ...props }) => (
              <a {...props} href={formatRoute(recordRoute("places", node.id))}>
                {children}
              </a>
            )}
            data-top={depth === 0 && isBranch ? "" : undefined}
            onContextMenu={(event) => {
              openContextMenu(recordMenuActions("place", node.id), event);
            }}
            onPointerEnter={() => {
              onHighlight(node.id);
            }}
            onPointerLeave={() => {
              onHighlight(null);
            }}
          >
            {isBranch ? <TreeItemIndicator /> : null}
            {depth === 0 && isBranch ? (
              <TopLabel node={node} />
            ) : (
              <PlaceLabel axis={axis} node={node} />
            )}
          </TreeItemLabel>
        </Morph>
        {isBranch ? (
          <TreeGroup data-unfolds={pressed.has(node.id) ? "" : undefined}>
            <PlaceItems
              axis={axis}
              depth={depth + 1}
              nodes={node.children}
              onHighlight={onHighlight}
              pressed={pressed}
            />
          </TreeGroup>
        ) : null}
      </TreeItem>
    );
  });

/** What the columns of the tree hold, over the tree. */
const PlaceHeader = ({ axis }: { axis: BandAxis | null }) => {
  const { t } = useTranslation("places");
  return (
    <div
      aria-hidden="true"
      className="border-border bg-background text-muted-foreground sticky top-0 z-10 flex h-8 items-center gap-2 border-b px-4 text-xs md:px-5"
    >
      <span className="min-w-0 flex-1">{t("fields.place")}</span>
      {axis ? (
        <span className="urahn-band-column max-sm:hidden">
          <BandTicks axis={axis} />
        </span>
      ) : null}
      <span className="w-20 shrink-0 text-end">{t("fields.persons")}</span>
      <span className={LOCATED_COLUMN} title={t("list.located")}>
        <MapPinIcon className="size-3.5" />
      </span>
    </div>
  );
};

interface PlaceTreeProps {
  nodes: readonly PlaceNode[];
  /** Branches open at first; the tree is mounted anew for every search. */
  expanded: readonly string[];
  /** A search opens the branches of its hits and leaves the user's alone. */
  searching: boolean;
  axis: BandAxis | null;
  onHighlight: (id: string | null) => void;
}

const PlaceTree = ({
  nodes,
  expanded,
  searching,
  axis,
  onHighlight,
}: PlaceTreeProps) => {
  const { t } = useTranslation("places");
  const [open, setOpen] = useState(() => [
    // Without a search, the branches are as the user last left them.
    ...((searching ? null : usePlaceList.getState().expanded) ?? expanded),
  ]);
  const [pressed, setPressed] = useState<ReadonlySet<string>>(new Set());
  const items = useMemo(() => toItems(nodes), [nodes]);
  return (
    <Tree
      aria-label={t("tree.label")}
      className="w-full max-w-none px-2 pb-4 md:px-3"
      data-variant="register"
      expandOnPress={false}
      expanded={open}
      items={items}
      mode="none"
      // The links lead on by themselves; this only marks where from.
      onAction={(id, { event }) => {
        if (event instanceof MouseEvent && hashLinkOf(event)) {
          markRegister("places", id);
        }
      }}
      onExpandedChange={(ids: string[]) => {
        const before = new Set(open);
        const after = new Set(ids);
        const turned = [
          ...ids.filter((id) => !before.has(id)),
          ...open.filter((id) => !after.has(id)),
        ];
        setPressed((earlier) => new Set([...earlier, ...turned]));
        setOpen(ids);
        if (!searching) {
          usePlaceList.setState({ expanded: ids });
        }
      }}
    >
      <PlaceItems
        axis={axis}
        depth={0}
        nodes={nodes}
        onHighlight={onHighlight}
        pressed={pressed}
      />
    </Tree>
  );
};

const rowId = (node: PlaceNode): string => node.id;
const placeName = (node: PlaceNode): string => node.name;

const placeColumns = (
  t: TFunction<"places">,
  locale: string
): DataTableColumn<PlaceNode>[] => [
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
    width: "12rem",
  },
  {
    cell: (node) => <LocatedMark located={node.located} />,
    header: t("list.locatedShort"),
    id: "located",
    sortValue: (node) => (node.located ? 0 : 1),
    width: "5rem",
  },
  {
    cell: (node) => (
      <span className="tabular-nums">{yearsText(node.years)}</span>
    ),
    header: t("fields.years"),
    hideOnMobile: true,
    id: "years",
    sortValue: (node) => node.years?.from ?? null,
    width: "9rem",
  },
  {
    align: "end",
    cell: (node) => (
      <span className="tabular-nums">
        {node.persons > 0 ? node.persons.toLocaleString(locale) : ""}
      </span>
    ),
    header: t("fields.persons"),
    id: "persons",
    sortValue: (node) => node.persons,
    width: "6.5rem",
  },
];

interface PlaceTableProps {
  /** The places the filters let through, in the tree's order. */
  nodes: readonly PlaceNode[];
  search: SearchResult | null;
  glideKey: unknown;
}

/** Every place in one list; of a search, the places it found. */
const PlaceTable = ({ nodes, search, glideKey }: PlaceTableProps) => {
  const { t } = useTranslation("places");
  const rows = useMemo(() => foundRows(nodes, search), [nodes, search]);
  const locale = useLocale();
  const columns = useMemo(() => placeColumns(t, locale), [t, locale]);
  return (
    <DataTable
      columns={columns}
      findText={placeName}
      glideKey={glideKey}
      defaultSort={{ columnId: "name", direction: "asc" }}
      label={t("tree.label")}
      section="places"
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
    <RegisterOptions
      label={t("common:actions.options")}
      title={t("common:actions.options")}
    >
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
    </RegisterOptions>
  );
};

/**
 * What the register shows: the tree of all places, pruned to what the
 * search and the filters let through.
 */
export const useVisiblePlaces = () => {
  const { t } = useTranslation("places");
  const snapshot = useSnapshot();
  const locale = useLocale();
  const state = useRegisterFilter(PLACES_REGISTER);
  const query = useDeferredValue(state.query);
  const tree = useMemo(
    () => buildPlaceTree(snapshot, locale),
    [snapshot, locale]
  );
  const all = useMemo(() => flatten(tree.roots), [tree]);
  const fields = useMemo(() => placeFilterFields(t), [t]);
  const filtered = useFilteredRows(PLACES_REGISTER, fields, all);
  const search = useRegisterSearch(snapshot, query, buildPlaceSearchIndex);
  const allowed = useMemo(
    () =>
      filtered.visible.length === all.length
        ? null
        : new Set(filtered.visible.map((node) => node.id)),
    [filtered.visible, all]
  );
  const result = useMemo(
    () => searchPlaceTree(tree.roots, search, allowed),
    [tree, search, allowed]
  );
  return {
    ...filtered,
    allowed,
    /** How many places the filters let through, of how many. */
    passed: filtered.visible.length,
    query: state.query,
    result,
    search,
    shownQuery: query,
    total: all.length,
    tree,
  };
};

export type VisiblePlaces = ReturnType<typeof useVisiblePlaces>;

/** Views, search, filter and the list's own options, for the page's toolbar. */
export const PlaceToolbar = ({
  places: { canReset, context, query, reset },
}: {
  places: VisiblePlaces;
}) => {
  const { t } = useTranslation("places");
  const presets = useMemo(() => placePresets(t), [t]);
  return (
    <>
      <PresetBar context={context} presets={presets} />
      <SearchField
        label={t("search")}
        onChange={(next) => {
          updateRegisterFilter(PLACES_REGISTER, { query: next });
        }}
        value={query}
      />
      <FilterBar canReset={canReset} context={context} onReset={reset} />
      <PlaceOptions />
    </>
  );
};

/** The register: the places themselves, as a tree or a list. */
export const PlaceList = ({
  places: { allowed, glideKey, result, search, shownQuery, tree, visible },
}: {
  places: VisiblePlaces;
}) => {
  const { t } = useTranslation("places");
  const mode = usePlaceList((state) => state.mode);
  const searching = search !== null;
  const narrowed = searching || allowed !== null;
  const axis = useMemo(() => bandAxis(tree.roots), [tree]);
  const [highlighted, setHighlighted] = useState<string | null>(null);
  const { value: maps } = usePreference(mapsPreference);
  const wide = useMediaQuery(WIDE_QUERY);
  const withMap = wide && maps === "on" && result.roots.length > 0;
  const expanded = useMemo(
    // A search opens the way to its hits; a filter leaves only what passes, all open.
    () => (searching ? result.expanded : branchIds(result.roots)),
    [searching, result]
  );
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
          {narrowed ? t("noMatch.title") : t("empty.title")}
        </EmptyTitle>
        <EmptyDescription>
          {narrowed ? t("noMatch.description") : t("empty.description")}
        </EmptyDescription>
      </EmptyHeader>
    </Empty>
  );
  if (result.roots.length > 0 && mode === "tree") {
    body = (
      <div className="urahn-scroll h-full" data-ring="inset">
        <PlaceHeader axis={axis} />
        <PlaceTree
          axis={axis}
          expanded={expanded}
          nodes={result.roots}
          key={JSON.stringify([shownQuery.trim(), glideKey])}
          onHighlight={setHighlighted}
          searching={narrowed}
        />
      </div>
    );
  } else if (result.roots.length > 0) {
    body = <PlaceTable glideKey={glideKey} nodes={visible} search={search} />;
  }

  return (
    <div className="flex min-h-0 flex-1">
      <div
        className={`flex min-h-0 flex-col ${withMap ? "border-border w-[36rem] shrink-0 border-e" : "flex-1"}`}
      >
        <div className="min-h-0 flex-1">
          <SearchHighlight search={search}>{body}</SearchHighlight>
        </div>
        {searching ? (
          <output className="border-border text-muted-foreground block shrink-0 border-t px-4 py-1.5 text-xs">
            {t("matches", { count: result.matchCount })}
          </output>
        ) : null}
      </div>
      {withMap ? (
        <div className="min-w-0 flex-1">
          <RegisterMap
            highlighted={highlighted}
            onSelect={selectPlace}
            roots={result.roots}
          />
        </div>
      ) : null}
    </div>
  );
};
