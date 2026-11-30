import { FAMILY_TYPES } from "@tilia/core";
import type { TFunction } from "i18next";

import { EMPTY_VALUE } from "../../components/filters/model";
import type { FilterField, FilterPreset } from "../../components/filters/model";
import type { FamilyRow } from "./register";

/** Key of the families register in the filter store. */
export const FAMILIES_REGISTER = "families";

const YEAR_DIGITS = 4;

/** Everything the families register can be filtered by. */
export const familyFilterFields = (
  t: TFunction<"registers">,
  placeLabel: (placeId: string) => string
): FilterField<FamilyRow>[] => [
  {
    id: "type",
    kind: "enum",
    label: t("families.fields.type"),
    options: FAMILY_TYPES,
    valueLabel: (value) => {
      const type = FAMILY_TYPES.find((entry) => entry === value);
      return type ? t(`domain:familyType.${type}`) : value;
    },
    valuesOf: (row) => row.type,
  },
  {
    digits: YEAR_DIGITS,
    id: "marriageYear",
    kind: "range",
    scale: "year",
    label: t("families.fields.marriageYear"),
    numberOf: (row) => row.marriageYear,
  },
  {
    id: "marriagePlace",
    kind: "facet",
    label: t("families.fields.marriagePlace"),
    valueLabel: placeLabel,
    valuesOf: (row) => (row.placePath.length > 0 ? row.placePath : EMPTY_VALUE),
  },
  {
    id: "hasChildren",
    kind: "flag",
    label: t("families.fields.hasChildren"),
    test: (row) => row.childCount > 0,
  },
  {
    id: "marriageDate",
    kind: "flag",
    label: t("families.fields.marriageDate"),
    test: (row) => row.marriageYear !== null,
  },
  {
    id: "bothPartners",
    kind: "flag",
    label: t("families.fields.bothPartners"),
    test: (row) => row.partnerIds[0] !== null && row.partnerIds[1] !== null,
  },
];

/** Ready-made views: the gaps a genealogist works through. */
export const familyPresets = (t: TFunction<"registers">): FilterPreset[] => [
  { filters: [], id: "all", label: t("families.presets.all") },
  {
    filters: [{ field: "marriageDate", kind: "flag", value: false }],
    id: "noMarriageDate",
    label: t("families.presets.noMarriageDate"),
  },
  {
    filters: [{ field: "bothPartners", kind: "flag", value: false }],
    id: "onePartner",
    label: t("families.presets.onePartner"),
  },
  {
    filters: [{ field: "hasChildren", kind: "flag", value: false }],
    id: "noChildren",
    label: t("families.presets.noChildren"),
  },
];
