import { SANITY_CODES, sanityCodeLabel } from "@urahn/core";
import type { Locale, SanityIssue } from "@urahn/core";
import type { TFunction } from "i18next";

import { labelOf, valueIs } from "../../components/filters/model";
import type { FilterField, FilterPreset } from "../../components/filters/model";
import { DUPLICATE_CODES } from "./duplicates/logic";
import { SEVERITIES } from "./logic";

/** Key of the check's list in the filter store. */
export const SANITY_REGISTER = "sanity";

/** The checks of the hints; duplicates have a list of their own. */
const HINT_CODES = SANITY_CODES.filter((code) => !DUPLICATE_CODES.has(code));

/** What the hints can be filtered by: how weighty, and which check. */
export const sanityFilterFields = (
  t: TFunction<"sanity">,
  locale: Locale
): FilterField<SanityIssue>[] => [
  {
    id: "severity",
    kind: "values",
    label: t("fields.severity"),
    options: SEVERITIES,
    valueLabel: labelOf(SEVERITIES, (severity) =>
      t(`severityTitle.${severity}`)
    ),
    valuesOf: (issue) => issue.severity,
  },
  {
    id: "check",
    kind: "values",
    label: t("fields.check"),
    options: HINT_CODES,
    valueLabel: labelOf(HINT_CODES, (code) => sanityCodeLabel(code, locale)),
    valuesOf: (issue) => issue.code,
  },
];

/** One tap for each weight of hint. */
export const sanityPresets = (t: TFunction<"sanity">): FilterPreset[] => [
  { filters: [], id: "all", label: t("presets.all") },
  ...SEVERITIES.map((severity) => ({
    filters: valueIs("severity", severity),
    id: severity,
    label: t(`severityTitle.${severity}`),
  })),
];
