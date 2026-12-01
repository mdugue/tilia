import { defaultRangeExtractor } from "@tanstack/react-virtual";
import type { VirtualItem } from "@tanstack/react-virtual";
import { matchesShortcut } from "@ui-sdk/core";
import { Button } from "@ui-sdk/react/button";
import { ArrowDownIcon, ArrowUpDownIcon, ArrowUpIcon } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import type { KeyboardEvent, MouseEvent, ReactNode } from "react";

import { useLocale, useTranslation } from "../../i18n";
import { useIsMobile, useMediaQuery } from "../../lib/use-media-query";
import {
  EMPTY_SELECTION,
  selectAll,
  selectForMenu,
  selectOnly,
  selectRow,
} from "./selection";
import type { RowSelection } from "./selection";
import { moveRowIndex, nextSort, sortRows, withActiveIndex } from "./sort";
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
  /** Leave the column out of the two-line list on phones. */
  hideOnMobile?: boolean;
}

type RowContextMenu<Row> = (
  row: Row,
  event: MouseEvent<HTMLElement>,
  selected: Row[]
) => void;

export interface DataTableProps<Row> {
  /** Accessible name of the table. */
  label: string;
  rows: readonly Row[];
  columns: readonly DataTableColumn<Row>[];
  rowId: (row: Row) => string;
  /** Click or Enter on a row. */
  onRowAction?: (row: Row) => void;
  /**
   * Right-click, or the context-menu key, on a row. In a selectable table
   * `selected` holds every selected row, the clicked one included.
   */
  onRowContextMenu?: RowContextMenu<Row>;
  /**
   * A list that fills the page, as in a file manager: a press selects
   * (Shift and Cmd/Ctrl select several), a double press or Enter opens.
   * Leave it off for a list next to its detail pane, where a press shows.
   */
  selectable?: boolean;
  /** Delete or Backspace with rows selected. Needs `selectable`. */
  onRowsDelete?: (rows: Row[]) => void;
  selectedId?: string | null;
  defaultSort?: SortState;
  /** Shown instead of the rows when there are none. */
  empty?: ReactNode;
  /** Replaces the default "n entries" status line. */
  countLabel?: string;
  /** CSS min-width of the desktop table before it scrolls sideways. */
  minWidth?: string;
}

const ROW_HEIGHT = 52;
const HEADER_HEIGHT = 44;
const MOBILE_ROW_HEIGHT = 68;
const OVERSCAN = 12;

const ALIGN_CLASS = { end: "text-end", start: "text-start" } as const;

interface Gap {
  key: string;
  height: number;
}

/** Spacer heights between (and around) the rendered rows. */
const gapsOf = (
  items: readonly VirtualItem[],
  totalEnd: number,
  offset: number
): { before: Map<number, Gap>; after: Gap | null } => {
  const before = new Map<number, Gap>();
  let cursor = offset;
  for (const item of items) {
    if (item.start > cursor) {
      before.set(item.index, {
        height: item.start - cursor,
        key: `gap-${item.index}`,
      });
    }
    cursor = item.end;
  }
  const rest = totalEnd - cursor;
  return {
    after: rest > 0 ? { height: rest, key: "gap-end" } : null,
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
        className="hover:text-foreground data-[active]:text-foreground inline-flex max-w-full items-center gap-1 rounded-sm"
        data-active={state === "none" ? undefined : ""}
        onClick={() => {
          onSort(column.id);
        }}
        type="button"
      >
        <span className="truncate">{column.header}</span>
        <Icon
          aria-hidden="true"
          className={`size-3 shrink-0 ${state === "none" ? "opacity-40" : ""}`}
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
  onRowAction?: (row: Row) => void;
  onRowContextMenu?: RowContextMenu<Row>;
  selectable?: boolean;
  onRowsDelete?: (rows: Row[]) => void;
  selectedId?: string | null;
  sort: SortState | null;
  onSort: (columnId: string) => void;
  minWidth?: string;
}

const DesktopTable = <Row,>({
  label,
  rows,
  columns,
  rowId,
  onRowAction,
  onRowContextMenu,
  selectable = false,
  onRowsDelete,
  selectedId,
  sort,
  onSort,
  minWidth,
}: BodyProps<Row>) => {
  const scrollRef = useRef<HTMLDivElement>(null);
  const focusPending = useRef(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const active = Math.min(activeIndex, rows.length - 1);
  // A finger has no double press and no modifier keys: there a press opens.
  const precise = useMediaQuery("(pointer: fine)");
  const selects = selectable && precise;
  const [selection, setSelection] = useState(EMPTY_SELECTION);
  // Positions mean nothing once the rows are filtered or sorted anew.
  const [selectionRows, setSelectionRows] = useState(rows);
  if (selectionRows !== rows) {
    setSelectionRows(rows);
    setSelection(EMPTY_SELECTION);
  }
  const selectedRows = (from: RowSelection): Row[] =>
    rows.filter((_row, index) => from.indexes.has(index));

  const virtualizer = useListVirtualizer({
    count: rows.length,
    estimateSize: () => ROW_HEIGHT,
    offset: HEADER_HEIGHT,
    overscan: OVERSCAN,
    // Keeps the row with the tab stop mounted while it is scrolled away.
    rangeExtractor: (range) =>
      withActiveIndex(defaultRangeExtractor(range), active, rows.length),
    restoreKey: label,
    scrollRef,
  });

  // List–detail: the selected record is brought into view. A list that was
  // open before stays where it was left as long as that shows the record.
  const revealed = useRef<string | null>(null);
  const restored = useRef(listPlace(label));
  useEffect(() => {
    if (!selectedId || revealed.current === selectedId) {
      return;
    }
    const index = rows.findIndex((row) => rowId(row) === selectedId);
    if (index === -1) {
      return;
    }
    revealed.current = selectedId;
    const place = restored.current;
    restored.current = undefined;
    const top = index * ROW_HEIGHT;
    const inView =
      place !== undefined &&
      top >= place.offset &&
      top + ROW_HEIGHT <= place.offset + place.rect.height - HEADER_HEIGHT;
    if (!inView) {
      virtualizer.scrollToIndex(index, { align: "center" });
    }
  }, [selectedId, rows, rowId, virtualizer]);

  useEffect(() => {
    if (focusPending.current) {
      focusPending.current = false;
      scrollRef.current
        ?.querySelector<HTMLElement>(`tr[data-index="${active}"]`)
        ?.focus({ preventScroll: true });
    }
  }, [active]);

  /** Select all, and Delete for the selected rows. */
  const handleSelectionKey = (
    event: KeyboardEvent<HTMLTableRowElement>
  ): boolean => {
    if (matchesShortcut(event.nativeEvent, "mod+a")) {
      setSelection(selectAll(rows.length));
      return true;
    }
    const deletes = event.key === "Delete" || event.key === "Backspace";
    if (deletes && onRowsDelete && selection.indexes.size > 0) {
      onRowsDelete(selectedRows(selection));
      return true;
    }
    return false;
  };

  const handleRowPress = (
    event: MouseEvent<HTMLTableRowElement>,
    index: number,
    row: Row
  ): void => {
    setActiveIndex(index);
    if (!selects) {
      onRowAction?.(row);
      return;
    }
    setSelection((current) =>
      selectRow(current, index, {
        range: event.shiftKey,
        toggle: event.metaKey || event.ctrlKey,
      })
    );
  };

  const handleRowMenu = (
    event: MouseEvent<HTMLTableRowElement>,
    index: number,
    row: Row
  ): void => {
    const next = selects ? selectForMenu(selection, index) : selectOnly(index);
    if (selects) {
      setActiveIndex(index);
      setSelection(next);
    }
    onRowContextMenu?.(row, event, selects ? selectedRows(next) : [row]);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLTableRowElement>) => {
    if (event.target !== event.currentTarget) {
      return;
    }
    const index = Number(event.currentTarget.dataset.index);
    const row = rows[index];
    if (event.key === "Enter" && row !== undefined) {
      event.preventDefault();
      onRowAction?.(row);
      return;
    }
    if (selects && handleSelectionKey(event)) {
      event.preventDefault();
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
    if (selects) {
      setSelection((current) =>
        selectRow(current, next, { range: event.shiftKey, toggle: false })
      );
    }
    virtualizer.scrollToIndex(next);
  };

  const items = virtualizer.getVirtualItems();
  const gaps = gapsOf(
    items,
    virtualizer.getTotalSize() + HEADER_HEIGHT,
    HEADER_HEIGHT
  );

  return (
    <div className="tilia-scroll min-h-0 flex-1 px-2 md:px-4" ref={scrollRef}>
      <table
        aria-label={label}
        aria-multiselectable={selects ? true : undefined}
        aria-rowcount={rows.length + 1}
        role={selects ? "grid" : undefined}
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
            return [
              gap ? (
                <SpacerRow
                  height={gap.height}
                  key={gap.key}
                  span={columns.length}
                />
              ) : null,
              <tr
                aria-current={id === selectedId ? "true" : undefined}
                aria-rowindex={item.index + 2}
                aria-selected={
                  selects ? selection.indexes.has(item.index) : undefined
                }
                className={`group focus-visible:-outline-offset-2 ${selects ? "select-none" : "cursor-pointer"}`}
                data-index={item.index}
                key={id}
                onClick={(event) => {
                  handleRowPress(event, item.index, row);
                }}
                onContextMenu={
                  onRowContextMenu
                    ? (event) => {
                        handleRowMenu(event, item.index, row);
                      }
                    : undefined
                }
                onDoubleClick={
                  selects
                    ? () => {
                        onRowAction?.(row);
                      }
                    : undefined
                }
                onKeyDown={handleKeyDown}
                style={{ height: ROW_HEIGHT }}
                tabIndex={item.index === active ? 0 : -1}
              >
                {columns.map((column) => (
                  <td
                    className={`group-hover:bg-muted/70 group-aria-[current]:bg-accent-soft group-aria-selected:bg-accent-soft truncate px-3 transition-colors first:rounded-s-xl first:ps-4 last:rounded-e-xl last:pe-4 ${ALIGN_CLASS[column.align ?? "start"]}`}
                    key={column.id}
                  >
                    {column.cell(row)}
                  </td>
                ))}
              </tr>,
            ];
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
  onRowAction?: (row: Row) => void;
}

const MobileRow = <Row,>({
  row,
  columns,
  selected,
  onRowAction,
}: MobileRowProps<Row>) => {
  const [primary, ...rest] = columns;
  return (
    <button
      aria-current={selected ? "true" : undefined}
      className="hover:bg-muted/70 aria-[current]:bg-accent-soft flex h-full w-full flex-col justify-center gap-1 rounded-xl px-4 text-start"
      onClick={() => {
        onRowAction?.(row);
      }}
      type="button"
    >
      <span className="block w-full truncate font-medium">
        {primary?.cell(row)}
      </span>
      <span className="text-muted-foreground flex w-full items-center gap-x-2 overflow-hidden text-xs whitespace-nowrap">
        {rest.map((column) => (
          <span className="truncate empty:hidden" key={column.id}>
            {column.cell(row)}
          </span>
        ))}
      </span>
    </button>
  );
};

interface MobileSortProps<Row> {
  columns: readonly DataTableColumn<Row>[];
  sort: SortState | null;
  onSort: (columnId: string) => void;
}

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
    <div className="border-border flex shrink-0 items-center gap-2 border-b px-4 py-1.5">
      <FilterSelect
        className="min-w-0 flex-1"
        label={t("table.sortBy")}
        onChange={(columnId) => {
          if (columnId !== current.value) {
            onSort(columnId);
          }
        }}
        options={options}
        value={current.value}
      />
      <Button
        aria-label={t("table.reverse")}
        data-variant="ghost"
        onClick={() => {
          onSort(current.value);
        }}
      >
        <Icon aria-hidden="true" />
      </Button>
    </div>
  );
};

const MobileList = <Row,>({
  label,
  rows,
  columns,
  rowId,
  onRowAction,
  selectedId,
  sort,
  onSort,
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
        itemHeight={MOBILE_ROW_HEIGHT}
        itemKey={rowId}
        items={rows}
        label={label}
        renderItem={(row) => (
          <MobileRow
            columns={visible}
            onRowAction={onRowAction}
            row={row}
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
  onRowAction,
  onRowContextMenu,
  selectable,
  onRowsDelete,
  selectedId,
  defaultSort,
  empty,
  countLabel,
  minWidth,
}: DataTableProps<Row>) => {
  const { t } = useTranslation("registers");
  const locale = useLocale();
  const isMobile = useIsMobile();
  const [sort, setSort] = useState<SortState | null>(defaultSort ?? null);
  const sorted = useMemo(
    () => sortRows(rows, columns, sort, locale),
    [rows, columns, sort, locale]
  );
  const onSort = (columnId: string) => {
    setSort((current) => nextSort(current, columnId));
  };
  const Body = isMobile ? MobileList : DesktopTable;

  return (
    <div className="flex h-full min-h-0 flex-col">
      {sorted.length === 0 && empty ? (
        <div className="tilia-scroll min-h-0 flex-1">{empty}</div>
      ) : (
        <Body
          columns={columns}
          label={label}
          minWidth={minWidth}
          onRowAction={onRowAction}
          onRowContextMenu={onRowContextMenu}
          onRowsDelete={onRowsDelete}
          selectable={selectable}
          onSort={onSort}
          rowId={rowId}
          rows={sorted}
          selectedId={selectedId}
          sort={sort}
        />
      )}
      <output className="border-border text-muted-foreground block shrink-0 border-t px-4 py-1.5 text-xs tabular-nums md:px-6">
        {countLabel ?? t("table.count", { count: sorted.length })}
      </output>
    </div>
  );
};
