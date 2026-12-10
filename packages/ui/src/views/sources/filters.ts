import { SOURCE_TYPES } from "@urahn/core";
import type { TFunction } from "i18next";

import { labelOf } from "../../components/filters/model";
import type { FilterField, FilterPreset } from "../../components/filters/model";
import type { SourceEntry } from "./grouping";

/** Key of the sources register in the filter store. */
export const SOURCES_REGISTER = "sources";

/** What the register can be filtered by: kind, archive, and whether anything cites it. */
export const sourceFilterFields = (
  t: TFunction<"sources">
): FilterField<SourceEntry>[] => [
  {
    id: "type",
    kind: "values",
    label: t("fields.type"),
    options: SOURCE_TYPES,
    valueLabel: labelOf(SOURCE_TYPES, (type) => t(`domain:sourceType.${type}`)),
    valuesOf: (entry) => entry.source.type,
  },
  {
    id: "repository",
    kind: "values",
    label: t("fields.repository"),
    valuesOf: (entry) => entry.repository ?? t("list.withoutRepository"),
  },
  {
    id: "cited",
    kind: "flag",
    label: t("list.cited"),
    test: (entry) => entry.citationCount > 0,
  },
];

/** All sources, and those nothing cites yet. */
export const sourcePresets = (t: TFunction<"sources">): FilterPreset[] => [
  { filters: [], id: "all", label: t("list.all") },
  {
    filters: [{ field: "cited", kind: "flag", value: false }],
    id: "uncited",
    label: t("list.uncited"),
  },
];
