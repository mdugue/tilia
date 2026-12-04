import { SANITY_CODES, sanityCodeLabel } from "@urahn/core";
import type { Locale, SanityIssue } from "@urahn/core";
import type { TFunction } from "i18next";

import type {
  ActiveFilter,
  FilterField,
  FilterPreset,
} from "../../components/filters/model";
import { SEVERITIES } from "./logic";

/** Key of the check's list in the filter store. */
export const SANITY_REGISTER = "sanity";

const labelOf =
  <Value extends string>(
    values: readonly Value[],
    text: (value: Value) => string
  ) =>
  (value: string): string => {
    const known = values.find((entry) => entry === value);
    return known ? text(known) : value;
  };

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
    options: SANITY_CODES,
    valueLabel: labelOf(SANITY_CODES, (code) => sanityCodeLabel(code, locale)),
    valuesOf: (issue) => issue.code,
  },
];

const severityIs = (severity: string): ActiveFilter[] => [
  { field: "severity", kind: "values", op: "is", values: [severity] },
];

/** One tap for each weight of hint. */
export const sanityPresets = (t: TFunction<"sanity">): FilterPreset[] => [
  { filters: [], id: "all", label: t("presets.all") },
  ...SEVERITIES.map((severity) => ({
    filters: severityIs(severity),
    id: severity,
    label: t(`severityTitle.${severity}`),
  })),
];
