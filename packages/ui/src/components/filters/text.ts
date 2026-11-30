import { useMemo } from "react";

import { useTranslation } from "../../i18n";
import { EMPTY_VALUE, isComplete } from "./model";
import type { ActiveFilter, FilterField, RangeFilter } from "./model";

const PENDING = "…";
const MAX_NAMED_VALUES = 2;

export interface FilterText {
  /** Display text of one value of a values field. */
  value: <Row>(field: FilterField<Row>, value: string) => string;
  /** What a chip shows for the filter: "Hartmann, Keller", "vor 1900", "ja". */
  summary: <Row>(field: FilterField<Row>, filter: ActiveFilter) => string;
}

/** Words for filters; the only place where filters meet the translations. */
export const useFilterText = (): FilterText => {
  const { t } = useTranslation("registers");
  return useMemo(() => {
    const value: FilterText["value"] = (field, raw) => {
      if (raw === EMPTY_VALUE) {
        return t("filters.empty");
      }
      if (field.kind === "enum" || field.kind === "facet") {
        return field.valueLabel?.(raw) ?? raw;
      }
      return raw;
    };
    const range = (filter: RangeFilter): string => {
      const { from, op, to } = filter;
      if (op === "between") {
        if (from !== null && to !== null) {
          return from === to
            ? String(from)
            : t("filters.range.between", { from, to });
        }
        return from === null
          ? t("filters.range.until", { to })
          : t("filters.range.from", { from });
      }
      return t(`filters.range.${op}`, { from });
    };
    const summary: FilterText["summary"] = (field, filter) => {
      if (filter.kind === "flag") {
        return t(filter.value ? "filters.flag.yes" : "filters.flag.no");
      }
      if (!isComplete(filter)) {
        return PENDING;
      }
      if (filter.kind === "range") {
        return range(filter);
      }
      return filter.values.length > MAX_NAMED_VALUES
        ? t("filters.selectedCount", { count: filter.values.length })
        : filter.values.map((entry) => value(field, entry)).join(", ");
    };
    return { summary, value };
  }, [t]);
};
