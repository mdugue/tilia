import type { VirtualItem } from "@ui-sdk/core";
import { ArrowDownIcon, ArrowUpDownIcon, ArrowUpIcon } from "lucide-react";
import {
  Fragment,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
} from "react";
import type { KeyboardEvent, MouseEvent, ReactNode } from "react";

import { useLocale, useTranslation } from "../../i18n";
import { useCommandHint } from "../../keys/commands";
import { useListTarget } from "../../keys/targets";
import { useIsMobile } from "../../lib/use-media-query";
import { formatRoute, recordRoute } from "../../state/router";
import type { ListSection } from "../../state/router";
import { IconButton } from "../icon-button";
import {
  markFollowed,
  Morph,
  MorphLink,
  REGISTER_SLOT,
  registerMorph,
} from "../morph";
import { useRowGlide } from "./row-glide";
import { moveRowIndex, nextSort, rankRows, sortRows } from "./sort";
import type { SortState, SortValue } from "./sort";
import { FilterSelect } from "./toolbar";
import { listPlace, useListVirtualizer } from "./use-list-virtualizer";
import { VirtualList } from "./virtual-list";

export interface DataTableColumn<Row> {
  id: string;
  header: string;
  cell: (row: Row) => ReactNode;
  /** Makes the column sortable. Rows without a value sort last. */
  sortValue?: (row: Row) => SortValue;
  /** CSS width such as "8rem"; columns without one share the rest. */
  width?: string;
  align?: "start" | "end";
  /**
   * The value in the two-line list on phones, where no header says what it
   * is: a birth with its star, a number with its word.
   */
  mobileCell?: (row: Row) => ReactNode;
  /**
   * Shown while the pointer rests on the cell: what it cuts short. A
   * `title` inside `cell` lies under the row's link and never shows.
   */
  title?: (row: Row) => string | undefined;
  /** Leave the column out of the two-line list on phones. */
  hideOnMobile?: boolean;
}

export interface DataTableProps<Row> {
  /** Accessible name of the table. */
  label: string;
  rows: readonly Row[];
  columns: readonly DataTableColumn<Row>[];
  rowId: (row: Row) => string;
  /** Right-click, or the context-menu key, on a row. */
  onRowContextMenu?: (row: Row, event: MouseEvent<HTMLElement>) => void;
  selectedId?: string | null;
  /** Whether the list moves to the selected row; it is marked in any case. */
  reveal?: boolean;
  defaultSort?: SortState;
  /** Shown instead of the rows when there are none. */
  empty?: ReactNode;
  /** Height of a row of the phone's list, where its first cell has two lines. */
  mobileRowHeight?: number;
  /** CSS min-width of the desktop table before it scrolls sideways. */
  minWidth?: string;
  /**
   * Told the rows in the order shown, whenever it changes. Pass a function
   * that stays the same between renders.
   */
  onOrder?: (rows: readonly Row[]) => void;
  /**
   * Groups the rows ahead of the column sort, lowest first: the register
   * search passes how good each hit is. Keep it the same between renders.
   */
  rank?: (row: Row) => number;
  /**
   * The rows are the records of this section: each is a link to the page of
   * its record, and grows into it and back (`Morph`).
   */
  section: ListSection;
  /**
   * Where a row leads instead of to the page of its record: to its person
   * in the picture beside it.
   */
  hrefOf?: (row: Row) => string;
  /** The row that is pointed at, or has the focus; `null` once it is left. */
  onPoint?: (row: Row | null) => void;
  /**
   * Changes when somebody narrows the rows by a click (a filter, a view):
   * the rows that stay glide to their new places, as they do when a column
   * is sorted. Never the search text, which stays still while it is typed.
   */
  glideKey?: unknown;
  /**
   * The text of a row that find in page (Cmd/Ctrl+F) should find, like
   * the name it shows: rows that are not rendered are found too.
   */
  findText?: (row: Row) => string;
}

const ROW_HEIGHT = 48;
const HEADER_HEIGHT = 44;
const MOBILE_ROW_HEIGHT = 68;
const OVERSCAN = 12;

const ALIGN_CLASS = { end: "text-end", start: "text-start" } as const;

interface Gap {
  height: number;
}

/** Spacer heights between (and around) the rendered rows. */
const gapsOf = (
  items: readonly VirtualItem[],
  totalEnd: number
): { before: Map<number, Gap>; after: Gap | null } => {
  const before = new Map<number, Gap>();
  let cursor = 0;
  for (const item of items) {
    if (item.start > cursor) {
      before.set(item.index, { height: item.start - cursor });
    }
    cursor = item.start + item.size;
  }
  const rest = totalEnd - cursor;
  return {
    after: rest > 0 ? { height: rest } : null,
    before,
  };
};

const SpacerRow = ({ height, span }: { height: number; span: number }) => (
  <tr aria-hidden="true" style={{ height }}>
    <td aria-hidden="true" colSpan={span} />
  </tr>
);

interface HeaderCellProps<Row> {
  column: DataTableColumn<Row>;
  sort: SortState | null;
  onSort: (columnId: string) => void;
}

const SORT_ICON = {
  asc: ArrowUpIcon,
  desc: ArrowDownIcon,
  none: ArrowUpDownIcon,
} as const;

const ARIA_SORT = {
  asc: "ascending",
  desc: "descending",
  none: "none",
} as const;

const HeaderCell = <Row,>({ column, sort, onSort }: HeaderCellProps<Row>) => {
  const state = sort?.columnId === column.id ? sort.direction : "none";
  const Icon = SORT_ICON[state];
  const className = `border-border/70 bg-background text-muted-foreground sticky top-0 z-10 border-b px-3 text-xs font-medium whitespace-nowrap first:ps-4 last:pe-4 ${ALIGN_CLASS[column.align ?? "start"]}`;
  if (!column.sortValue) {
    return (
      <th className={className} scope="col" style={{ height: HEADER_HEIGHT }}>
        {column.header}
      </th>
    );
  }
  return (
    <th
      aria-sort={ARIA_SORT[state]}
      className={className}
      scope="col"
      style={{ height: HEADER_HEIGHT }}
    >
      <button
        className="hover:text-foreground data-[active]:text-foreground group/sort inline-flex max-w-full items-center gap-1 rounded-sm"
        data-active={state === "none" ? undefined : ""}
        onClick={() => {
          onSort(column.id);
        }}
        type="button"
      >
        <span className="truncate">{column.header}</span>
        <Icon
          aria-hidden="true"
          className={`size-3 shrink-0 ${state === "none" ? "opacity-0 transition-opacity group-hover/sort:opacity-60 group-focus-visible/sort:opacity-60" : ""}`}
        />
      </button>
    </th>
  );
};

interface BodyProps<Row> {
  label: string;
  rows: readonly Row[];
  columns: readonly DataTableColumn<Row>[];
  rowId: (row: Row) => string;
  onRowContextMenu?: (row: Row, event: MouseEvent<HTMLElement>) => void;
  selectedId?: string | null;
  /** Whether the list moves to the selected row; it is marked in any case. */
  reveal?: boolean;
  sort: SortState | null;
  onSort: (columnId: string) => void;
  minWidth?: string;
  mobileRowHeight?: number;
  section: ListSection;
  hrefOf?: (row: Row) => string;
  onPoint?: (row: Row | null) => void;
  glideKey: unknown;
  findText?: (row: Row) => string;
}

interface RowCellProps<Row> {
  row: Row;
  column: DataTableColumn<Row>;
  href: string;
  /** The cell that names the row: its link is the one that is read aloud. */
  leads: boolean;
}

/**
 * A cell is a link over its whole width, so the row can be opened like any
 * link of the browser wherever it is pressed. One link across all cells
 * would need a positioned `<tr>`, which not every browser has
 * reliably (Safari).
 */
const RowCell = <Row,>({ row, column, href, leads }: RowCellProps<Row>) => (
  <td
    className={`border-border/70 group-hover:bg-muted/70 group-active:bg-muted group-aria-[current]:bg-accent-soft relative truncate border-b px-3 transition-colors first:ps-4 last:pe-4 ${ALIGN_CLASS[column.align ?? "start"]}`}
    title={column.title?.(row)}
  >
    {leads ? (
      <a
        className="block truncate after:absolute after:inset-0"
        href={href}
        tabIndex={-1}
      >
        {column.cell(row)}
      </a>
    ) : (
      <>
        {column.cell(row)}
        <a
          aria-hidden="true"
          className="absolute inset-0"
          href={href}
          tabIndex={-1}
        />
      </>
    )}
  </td>
);

const DesktopTable = <Row,>({
  label,
  rows,
  columns,
  rowId,
  onRowContextMenu,
  selectedId,
  reveal = true,
  sort,
  onSort,
  minWidth,
  section,
  hrefOf,
  onPoint,
  glideKey,
  findText,
}: BodyProps<Row>) => {
  const scrollRef = useRef<HTMLDivElement>(null);
  useRowGlide(scrollRef, glideKey);
  const focusPending = useRef(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const active = Math.min(activeIndex, rows.length - 1);

  const virtualizer = useListVirtualizer({
    estimateSize: () => ROW_HEIGHT,
    findText,
    items: rows,
    // Keeps the row with the tab stop mounted while it is scrolled away.
    keepIndex: active,
    offset: HEADER_HEIGHT,
    overscan: OVERSCAN,
    restoreKey: label,
    scrollRef,
  });

  // List–detail: the selected record is brought into view. The list stays
  // where it is, or was left, as long as that shows the record.
  const revealed = useRef<string | null>(null);
  /** Where the list was left; `null` once it has moved by itself. */
  const restored = useRef<ReturnType<typeof listPlace> | null>(
    listPlace(label)
  );
  useEffect(() => {
    if (!reveal || !selectedId || revealed.current === selectedId) {
      return;
    }
    const index = rows.findIndex((row) => rowId(row) === selectedId);
    if (index === -1) {
      return;
    }
    revealed.current = selectedId;
    const view = scrollRef.current;
    const isFirst = restored.current !== null;
    const place =
      restored.current ??
      (view && !isFirst
        ? { height: view.clientHeight, offset: view.scrollTop }
        : undefined);
    restored.current = null;
    const top = index * ROW_HEIGHT;
    const inView =
      place !== undefined &&
      top >= place.offset &&
      top + ROW_HEIGHT <= place.offset + place.height - HEADER_HEIGHT;
    if (!inView) {
      virtualizer.scrollToIndex(index, { align: "center" });
    }
  }, [reveal, selectedId, rows, rowId, virtualizer]);

  // Arrow Down from the search, Escape on an empty one: on to the rows.
  const [, refocus] = useReducer((count: number) => count + 1, 0);
  useListTarget(() => {
    if (rows.length === 0) {
      return;
    }
    focusPending.current = true;
    virtualizer.scrollToIndex(active);
    refocus();
  });
  useCommandHint("list.move");
  useCommandHint("list.open");

  // After every render: the row may mount a render after it became the active one.
  useEffect(() => {
    if (!focusPending.current) {
      return;
    }
    const row = scrollRef.current?.querySelector<HTMLElement>(
      `tr[data-index="${active}"]`
    );
    if (row) {
      focusPending.current = false;
      row.focus({ preventScroll: true });
    }
  });

  const handleKeyDown = (event: KeyboardEvent<HTMLTableRowElement>) => {
    // The focus is on the row, or on its link after a click with the mouse.
    const index = Number(event.currentTarget.dataset.index);
    if (event.key === "Enter") {
      event.preventDefault();
      event.currentTarget.querySelector("a")?.click();
      return;
    }
    const page = Math.max(
      1,
      Math.floor((scrollRef.current?.clientHeight ?? 0) / ROW_HEIGHT) - 1
    );
    const next = moveRowIndex(event.key, index, rows.length, page);
    if (next === null) {
      return;
    }
    event.preventDefault();
    focusPending.current = true;
    setActiveIndex(next);
    virtualizer.scrollToIndex(next);
  };

  const { items } = virtualizer;
  const gaps = gapsOf(items, virtualizer.size);

  return (
    <div className="urahn-scroll min-h-0 flex-1 px-2 md:px-4" ref={scrollRef}>
      <table
        aria-label={label}
        aria-rowcount={rows.length + 1}
        className="w-full table-fixed border-separate border-spacing-0 text-sm"
        style={{ minWidth }}
      >
        <colgroup>
          {columns.map((column) => (
            <col key={column.id} style={{ width: column.width }} />
          ))}
        </colgroup>
        <thead>
          <tr aria-rowindex={1}>
            {columns.map((column) => (
              <HeaderCell
                column={column}
                key={column.id}
                onSort={onSort}
                sort={sort}
              />
            ))}
          </tr>
        </thead>
        <tbody>
          {items.map((item) => {
            const row = rows[item.index];
            const gap = gaps.before.get(item.index);
            if (row === undefined) {
              return null;
            }
            const id = rowId(row);
            const at = registerMorph(section, id);
            const href = hrefOf?.(row) ?? formatRoute(recordRoute(section, id));
            return (
              <Fragment key={id}>
                {gap ? (
                  <SpacerRow height={gap.height} span={columns.length} />
                ) : null}
                <Morph at={hrefOf ? undefined : at} part="surface">
                  <tr
                    aria-current={id === selectedId ? "true" : undefined}
                    aria-rowindex={item.index + 2}
                    className="group"
                    data-found={item.found ? "" : undefined}
                    data-index={item.index}
                    data-ring="inset"
                    data-glide={id}
                    onClick={(event) => {
                      setActiveIndex(item.index);
                      if (!hrefOf) {
                        markFollowed(event, at);
                      }
                    }}
                    onBlur={() => {
                      onPoint?.(null);
                    }}
                    onFocus={() => {
                      onPoint?.(row);
                    }}
                    onPointerEnter={() => {
                      onPoint?.(row);
                    }}
                    onPointerLeave={() => {
                      onPoint?.(null);
                    }}
                    onContextMenu={(event) => {
                      onRowContextMenu?.(row, event);
                    }}
                    onKeyDown={handleKeyDown}
                    style={{ height: ROW_HEIGHT }}
                    tabIndex={item.index === active ? 0 : -1}
                  >
                    {columns.map((column, position) => (
                      <RowCell
                        column={column}
                        href={href}
                        key={column.id}
                        leads={position === 0}
                        row={row}
                      />
                    ))}
                  </tr>
                </Morph>
              </Fragment>
            );
          })}
          {gaps.after ? (
            <SpacerRow height={gaps.after.height} span={columns.length} />
          ) : null}
        </tbody>
      </table>
    </div>
  );
};

interface MobileRowProps<Row> {
  row: Row;
  columns: readonly DataTableColumn<Row>[];
  selected: boolean;
  section: ListSection;
  id: string;
}

const MobileRow = <Row,>({
  row,
  columns,
  selected,
  section,
  id,
}: MobileRowProps<Row>) => {
  const [primary, ...rest] = columns;
  return (
    <MorphLink
      aria-current={selected ? "true" : undefined}
      className="border-border/70 hover:bg-muted/70 active:bg-muted aria-[current]:bg-accent-soft flex h-full w-full flex-col justify-center gap-1 border-b px-4 text-start"
      id={id}
      section={section}
      slot={REGISTER_SLOT}
    >
      <span className="block w-full truncate font-medium">
        {(primary?.mobileCell ?? primary?.cell)?.(row)}
      </span>
      <span className="text-muted-foreground flex w-full items-center gap-x-2 overflow-hidden text-xs whitespace-nowrap">
        {rest.map((column) => (
          <span className="truncate empty:hidden" key={column.id}>
            {(column.mobileCell ?? column.cell)(row)}
          </span>
        ))}
      </span>
    </MorphLink>
  );
};

interface MobileSortProps<Row> {
  columns: readonly DataTableColumn<Row>[];
  sort: SortState | null;
  onSort: (columnId: string) => void;
}

/** One slim line above the list on a phone: what it is sorted by. */
const MobileSort = <Row,>({ columns, sort, onSort }: MobileSortProps<Row>) => {
  const { t } = useTranslation("registers");
  const options = columns
    .filter((column) => column.sortValue)
    .map((column) => ({ label: column.header, value: column.id }));
  const current = options.find((option) => option.value === sort?.columnId);
  if (!current) {
    return null;
  }
  const Icon = sort?.direction === "desc" ? ArrowDownIcon : ArrowUpIcon;
  return (
    <div className="border-border flex h-10 shrink-0 items-center justify-end gap-1 border-b px-2">
      <FilterSelect
        className="h-8 w-auto max-w-[60%] min-w-0 border-transparent bg-transparent text-sm"
        label={t("table.sortBy")}
        onChange={(columnId) => {
          if (columnId !== current.value) {
            onSort(columnId);
          }
        }}
        options={options}
        value={current.value}
      />
      <IconButton
        label={t("table.reverse")}
        className="size-8"
        onClick={() => {
          onSort(current.value);
        }}
      >
        <Icon aria-hidden="true" />
      </IconButton>
    </div>
  );
};

const MobileList = <Row,>({
  label,
  rows,
  columns,
  rowId,
  selectedId,
  sort,
  onSort,
  section,
  glideKey,
  findText,
  mobileRowHeight = MOBILE_ROW_HEIGHT,
}: BodyProps<Row>) => {
  const visible = useMemo(
    () => columns.filter((column) => !column.hideOnMobile),
    [columns]
  );
  return (
    <>
      <MobileSort columns={columns} onSort={onSort} sort={sort} />
      <VirtualList
        className="flex-1"
        findText={findText}
        glideKey={glideKey}
        itemHeight={mobileRowHeight}
        itemKey={rowId}
        items={rows}
        label={label}
        renderItem={(row) => (
          <MobileRow
            columns={visible}
            id={rowId(row)}
            row={row}
            section={section}
            selected={rowId(row) === selectedId}
          />
        )}
      />
    </>
  );
};

/**
 * Virtualised register table: sticky sortable header, roving row focus
 * (arrows, Home/End, Page keys, Enter), and a two-line list on phones.
 */
export const DataTable = <Row,>({
  label,
  rows,
  columns,
  rowId,
  onRowContextMenu,
  selectedId,
  reveal,
  defaultSort,
  empty,
  minWidth,
  onOrder,
  rank,
  section,
  glideKey,
  findText,
  hrefOf,
  mobileRowHeight,
  onPoint,
}: DataTableProps<Row>) => {
  const locale = useLocale();
  const isMobile = useIsMobile();
  const [sort, setSort] = useState<SortState | null>(defaultSort ?? null);
  const sorted = useMemo(
    () => rankRows(sortRows(rows, columns, sort, locale), rank),
    [rows, columns, sort, locale, rank]
  );
  useEffect(() => {
    onOrder?.(sorted);
  }, [sorted, onOrder]);
  const onSort = (columnId: string) => {
    setSort((current) => nextSort(current, columnId));
  };
  const Body = isMobile ? MobileList : DesktopTable;

  return (
    <div className="flex h-full min-h-0 flex-col">
      {sorted.length === 0 && empty ? (
        <div className="urahn-scroll min-h-0 flex-1">{empty}</div>
      ) : (
        <Body
          columns={columns}
          findText={findText}
          // A new sort glides as a new filter does.
          glideKey={[glideKey, sort]}
          label={label}
          mobileRowHeight={mobileRowHeight}
          minWidth={minWidth}
          hrefOf={hrefOf}
          onPoint={onPoint}
          section={section}
          onRowContextMenu={onRowContextMenu}
          onSort={onSort}
          rowId={rowId}
          rows={sorted}
          reveal={reveal}
          selectedId={selectedId}
          sort={sort}
        />
      )}
    </div>
  );
};
