import type { VirtualItem } from "@ui-sdk/core";
import { Button } from "@ui-sdk/react/button";
import { ArrowDownIcon, ArrowUpDownIcon, ArrowUpIcon } from "lucide-react";
import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import type { KeyboardEvent, MouseEvent, ReactNode } from "react";

import { useLocale, useTranslation } from "../../i18n";
import { useIsMobile } from "../../lib/use-media-query";
import type { ListSection } from "../../state/router";
import { markRegister, Morph, REGISTER_SLOT } from "../morph";
import type { MorphAt } from "../morph";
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
  /** Leave the column out of the two-line list on phones. */
  hideOnMobile?: boolean;
}

export interface DataTableProps<Row> {
  /** Accessible name of the table. */
  label: string;
  rows: readonly Row[];
  columns: readonly DataTableColumn<Row>[];
  rowId: (row: Row) => string;
  /** Click or Enter on a row. */
  onRowAction?: (row: Row) => void;
  /** Right-click, or the context-menu key, on a row. */
  onRowContextMenu?: (row: Row, event: MouseEvent<HTMLElement>) => void;
  selectedId?: string | null;
  defaultSort?: SortState;
  /** Shown instead of the rows when there are none. */
  empty?: ReactNode;
  /** Replaces the default "n entries" status line. */
  countLabel?: string;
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
   * The rows are the records of this section: a row grows into the page of
   * its record and back (`Morph`).
   */
  morphSection?: ListSection;
}

const ROW_HEIGHT = 52;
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
  onRowContextMenu?: (row: Row, event: MouseEvent<HTMLElement>) => void;
  selectedId?: string | null;
  sort: SortState | null;
  onSort: (columnId: string) => void;
  minWidth?: string;
  morphSection?: ListSection;
  /** How many rows there are, said above the list on a phone. */
  count: string;
}

/** A register row as the place its record's page opens from. */
const rowMorph = (
  section: ListSection | undefined,
  id: string
): MorphAt | undefined =>
  section ? { id, section, slot: REGISTER_SLOT } : undefined;

const DesktopTable = <Row,>({
  label,
  rows,
  columns,
  rowId,
  onRowAction,
  onRowContextMenu,
  selectedId,
  sort,
  onSort,
  minWidth,
  morphSection,
}: BodyProps<Row>) => {
  const scrollRef = useRef<HTMLDivElement>(null);
  const focusPending = useRef(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const active = Math.min(activeIndex, rows.length - 1);

  const virtualizer = useListVirtualizer({
    count: rows.length,
    estimateSize: () => ROW_HEIGHT,
    // Keeps the row with the tab stop mounted while it is scrolled away.
    keepIndex: active,
    offset: HEADER_HEIGHT,
    overscan: OVERSCAN,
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
      top + ROW_HEIGHT <= place.offset + place.height - HEADER_HEIGHT;
    if (!inView) {
      virtualizer.scrollToIndex(index, { align: "center" });
    }
  }, [selectedId, rows, rowId, virtualizer]);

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
            return (
              <Fragment key={id}>
                {gap ? (
                  <SpacerRow height={gap.height} span={columns.length} />
                ) : null}
                <Morph at={rowMorph(morphSection, id)} part="surface">
                  <tr
                    aria-current={id === selectedId ? "true" : undefined}
                    aria-rowindex={item.index + 2}
                    className="group cursor-pointer"
                    data-index={item.index}
                    data-ring="inset"
                    onClick={() => {
                      setActiveIndex(item.index);
                      onRowAction?.(row);
                    }}
                    onContextMenu={(event) => {
                      onRowContextMenu?.(row, event);
                    }}
                    onKeyDown={handleKeyDown}
                    style={{ height: ROW_HEIGHT }}
                    tabIndex={item.index === active ? 0 : -1}
                  >
                    {columns.map((column) => (
                      <td
                        className={`group-hover:bg-muted/70 group-active:bg-muted group-aria-[current]:bg-accent-soft truncate px-3 transition-colors first:rounded-s-xl first:ps-4 last:rounded-e-xl last:pe-4 ${ALIGN_CLASS[column.align ?? "start"]}`}
                        key={column.id}
                      >
                        {column.cell(row)}
                      </td>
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
      className="hover:bg-muted/70 active:bg-muted aria-[current]:bg-accent-soft flex h-full w-full flex-col justify-center gap-1 rounded-xl px-4 text-start"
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

interface MobileBarProps<Row> {
  columns: readonly DataTableColumn<Row>[];
  sort: SortState | null;
  onSort: (columnId: string) => void;
  count: string;
}

/**
 * One slim line above the list on a phone: how many rows there are, and
 * what they are sorted by.
 */
const MobileBar = <Row,>({
  columns,
  sort,
  onSort,
  count,
}: MobileBarProps<Row>) => {
  const { t } = useTranslation("registers");
  const options = columns
    .filter((column) => column.sortValue)
    .map((column) => ({ label: column.header, value: column.id }));
  const current = options.find((option) => option.value === sort?.columnId);
  const Icon = sort?.direction === "desc" ? ArrowDownIcon : ArrowUpIcon;
  return (
    <div className="border-border flex h-10 shrink-0 items-center gap-1 border-b ps-4 pe-2">
      <output className="text-muted-foreground min-w-0 flex-1 truncate text-xs tabular-nums">
        {count}
      </output>
      {current ? (
        <>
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
          <Button
            aria-label={t("table.reverse")}
            className="size-8"
            data-variant="ghost"
            onClick={() => {
              onSort(current.value);
            }}
          >
            <Icon aria-hidden="true" />
          </Button>
        </>
      ) : null}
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
  morphSection,
  count,
}: BodyProps<Row>) => {
  const visible = useMemo(
    () => columns.filter((column) => !column.hideOnMobile),
    [columns]
  );
  return (
    <>
      <MobileBar columns={columns} count={count} onSort={onSort} sort={sort} />
      <VirtualList
        className="flex-1"
        itemHeight={MOBILE_ROW_HEIGHT}
        itemKey={rowId}
        items={rows}
        label={label}
        renderItem={(row) => (
          <Morph at={rowMorph(morphSection, rowId(row))} part="surface">
            <MobileRow
              columns={visible}
              onRowAction={onRowAction}
              row={row}
              selected={rowId(row) === selectedId}
            />
          </Morph>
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
  selectedId,
  defaultSort,
  empty,
  countLabel,
  minWidth,
  onOrder,
  rank,
  morphSection,
}: DataTableProps<Row>) => {
  const { t } = useTranslation("registers");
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
  const count = countLabel ?? t("table.count", { count: sorted.length });
  // On a phone the list says its count above itself (`MobileBar`).
  const listed = sorted.length > 0 || !empty;
  const openRow = onRowAction
    ? (row: Row) => {
        if (morphSection) {
          markRegister(morphSection, rowId(row));
        }
        onRowAction(row);
      }
    : undefined;

  return (
    <div className="flex h-full min-h-0 flex-col">
      {sorted.length === 0 && empty ? (
        <div className="urahn-scroll min-h-0 flex-1">{empty}</div>
      ) : (
        <Body
          columns={columns}
          count={count}
          label={label}
          minWidth={minWidth}
          morphSection={morphSection}
          onRowAction={openRow}
          onRowContextMenu={onRowContextMenu}
          onSort={onSort}
          rowId={rowId}
          rows={sorted}
          selectedId={selectedId}
          sort={sort}
        />
      )}
      {listed && isMobile ? null : (
        <output className="border-border text-muted-foreground block shrink-0 border-t px-4 py-1.5 text-xs tabular-nums md:px-6">
          {count}
        </output>
      )}
    </div>
  );
};
