import { Button } from "@ui-sdk/react/button";
import { Input } from "@ui-sdk/react/input";
import { toRoman } from "@urahn/core";
import { useMemo, useRef, useState } from "react";

import { useTranslation } from "../../i18n";
import { filterOf, removeFilter, upsertFilter } from "./model";
import type { FilterContext, RangeField } from "./model";
import { useFilterText } from "./text";
import { useRowsForField } from "./use-rows-for-field";
import {
  centuryCounts,
  parseYearQuery,
  spanOf,
  yearBounds,
  yearBuckets,
} from "./years";
import type { YearBucket, YearRange } from "./years";

const MAX_BARS = 36;
const MIN_BAR_PERCENT = 6;
const FULL = 100;

interface YearEditorProps<Row> {
  field: RangeField<Row>;
  context: FilterContext<Row>;
  autoFocus?: boolean;
  onDone: () => void;
}

interface HistogramProps {
  buckets: readonly YearBucket[];
  /** The span the filter lets through; `null` without a filter. */
  selected: { low: number; high: number } | null;
  /** Earliest and latest year that occurs, for the axis. */
  range: { min: number; max: number };
  label: string;
  onPick: (from: number, to: number) => void;
}

/**
 * Records per decade (or a coarser step). Click a bar for its span; drag
 * across bars, or shift-click a second one, for everything in between.
 */
const Histogram = ({
  buckets,
  selected,
  range,
  label,
  onPick,
}: HistogramProps) => {
  const anchor = useRef<number | null>(null);
  const dragging = useRef(false);
  const peak = Math.max(1, ...buckets.map((bucket) => bucket.count));
  const pickThrough = (index: number): void => {
    const start = buckets[Math.min(anchor.current ?? index, index)];
    const end = buckets[Math.max(anchor.current ?? index, index)];
    if (start && end) {
      onPick(start.from, end.to);
    }
  };
  return (
    <div className="flex flex-col gap-1">
      <fieldset aria-label={label} className="m-0 min-w-0 border-0 p-0">
        <div
          className="flex h-16 touch-none items-end gap-px select-none"
          onPointerLeave={() => {
            dragging.current = false;
          }}
          onPointerUp={() => {
            dragging.current = false;
          }}
        >
          {buckets.map((bucket, index) => {
            const inside =
              selected !== null &&
              bucket.to >= selected.low &&
              bucket.from <= selected.high;
            const height =
              bucket.count === 0
                ? 0
                : Math.max(MIN_BAR_PERCENT, (bucket.count / peak) * FULL);
            return (
              <button
                aria-label={`${bucket.from}–${bucket.to}: ${bucket.count}`}
                aria-pressed={inside}
                className="group flex h-full min-w-0 flex-1 items-end"
                key={bucket.from}
                onClick={(event) => {
                  // Keyboard and shift-click; pointer presses are handled below.
                  if (event.detail === 0 || event.shiftKey) {
                    if (!event.shiftKey) {
                      anchor.current = index;
                    }
                    pickThrough(index);
                  }
                }}
                onPointerDown={(event) => {
                  if (event.shiftKey) {
                    return;
                  }
                  anchor.current = index;
                  dragging.current = true;
                  pickThrough(index);
                }}
                onPointerEnter={() => {
                  if (dragging.current) {
                    pickThrough(index);
                  }
                }}
                tabIndex={-1}
                title={`${bucket.from}–${bucket.to}: ${bucket.count}`}
                type="button"
              >
                <span
                  className={`w-full rounded-t-[2px] ${inside ? "bg-accent" : "bg-muted-foreground/30 group-hover:bg-muted-foreground/60"}`}
                  style={{ height: `${height}%` }}
                />
              </button>
            );
          })}
        </div>
      </fieldset>
      <div
        aria-hidden="true"
        className="text-muted-foreground border-border flex justify-between border-t pt-1 text-[0.6875rem] tabular-nums"
      >
        <span>{range.min}</span>
        <span>{range.max}</span>
      </div>
    </div>
  );
};

/**
 * A time filter the way a genealogist thinks: type "um 1820", "18. Jh." or
 * "1800–1850", pick a century, or mark a stretch of the histogram. Every
 * way sets the same range filter and applies at once.
 */
export const YearEditor = <Row,>({
  field,
  context,
  autoFocus,
  onDone,
}: YearEditorProps<Row>) => {
  const { t } = useTranslation("registers");
  const text = useFilterText();
  const current = filterOf(context.filters, field.id);
  const active = current?.kind === "range" ? current : null;
  const [query, setQuery] = useState("");
  const rows = useRowsForField(context, field.id);
  const years = useMemo(() => {
    const result: number[] = [];
    for (const row of rows) {
      const year = field.numberOf(row);
      if (year !== null) {
        result.push(year);
      }
    }
    return result;
  }, [rows, field]);
  const bounds = useMemo(() => yearBounds(years), [years]);
  const buckets = useMemo(() => yearBuckets(years, MAX_BARS), [years]);
  const centuries = useMemo(() => centuryCounts(years), [years]);
  const selected = useMemo(() => (active ? spanOf(active) : null), [active]);
  const matched = useMemo(() => {
    if (!selected) {
      return years.length;
    }
    let count = 0;
    for (const year of years) {
      if (year >= selected.low && year <= selected.high) {
        count += 1;
      }
    }
    return count;
  }, [years, selected]);

  const apply = (range: YearRange): void => {
    context.onChange((filters) =>
      upsertFilter(filters, { ...range, field: field.id, kind: "range" })
    );
  };

  return (
    <form
      className="flex flex-col gap-3 p-3"
      onSubmit={(event) => {
        event.preventDefault();
        // Enter also applies what was held back while typing ("vor 950").
        const range = parseYearQuery(query);
        if (range) {
          apply(range);
        }
        onDone();
      }}
    >
      <div className="flex flex-col gap-1">
        <Input
          aria-label={field.label}
          autoComplete="off"
          autoFocus={autoFocus}
          className="w-full"
          onValueChange={(next: string) => {
            setQuery(next);
            const range = parseYearQuery(next, true);
            if (range) {
              apply(range);
            }
          }}
          placeholder={t("filters.years.placeholder")}
          value={query}
        />
        <p className="text-muted-foreground text-[0.6875rem] text-pretty">
          {t("filters.years.hint")}
        </p>
      </div>
      {bounds && buckets.length > 1 ? (
        <Histogram
          buckets={buckets}
          label={t("filters.years.histogram", { label: field.label })}
          onPick={(from, to) => {
            setQuery("");
            apply({ from, op: "between", to });
          }}
          range={bounds}
          selected={selected}
        />
      ) : null}
      {centuries.length > 1 ? (
        <div className="flex flex-wrap gap-1">
          {centuries.map((entry) => {
            const chosen =
              active?.op === "between" &&
              active.from === entry.from &&
              active.to === entry.to;
            return (
              <button
                aria-pressed={chosen}
                className="border-border hover:bg-muted aria-pressed:bg-accent-soft aria-pressed:text-accent flex items-baseline gap-1.5 rounded-full border px-2.5 py-1 text-xs aria-pressed:border-transparent"
                key={entry.century}
                onClick={() => {
                  setQuery("");
                  apply({ from: entry.from, op: "between", to: entry.to });
                }}
                type="button"
              >
                {t("filters.years.century", {
                  count: entry.century,
                  ordinal: true,
                  roman: toRoman(entry.century),
                })}
                <span className="text-muted-foreground tabular-nums">
                  {entry.count}
                </span>
              </button>
            );
          })}
        </div>
      ) : null}
      <div className="flex items-center gap-2">
        <span
          aria-live="polite"
          className="text-muted-foreground min-w-0 flex-1 truncate text-xs"
        >
          {active
            ? `${text.summary(field, active)} · ${matched}`
            : t("filters.years.all", { count: years.length })}
        </span>
        {active ? (
          <Button
            data-variant="ghost"
            onClick={() => {
              setQuery("");
              context.onChange((filters) => removeFilter(filters, field.id));
            }}
          >
            {t("filters.years.clear")}
          </Button>
        ) : null}
        <Button data-variant="solid" type="submit">
          {t("filters.done")}
        </Button>
      </div>
    </form>
  );
};
