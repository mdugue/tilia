import { useMemo } from "react";

import { applyFilters, parseFilters, removeFilter } from "./model";
import type { FilterContext } from "./model";

/**
 * The rows that pass all filters except the one of `fieldId`: what an
 * editor counts its options against. Keyed on the *other* filters by
 * content, so ticking a value or dragging over the histogram does not
 * filter the whole register again.
 */
export const useRowsForField = <Row>(
  context: FilterContext<Row>,
  fieldId: string
): readonly Row[] => {
  const { fields, rows } = context;
  const others = JSON.stringify(removeFilter(context.filters, fieldId));
  return useMemo(
    () => applyFilters(rows, fields, parseFilters(JSON.parse(others))),
    [rows, fields, others]
  );
};
