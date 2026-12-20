import { PLACE_TYPES } from "@urahn/core";
import type { TFunction } from "i18next";

import { labelOf } from "../../components/filters/model";
import type { FilterField, FilterPreset } from "../../components/filters/model";
import type { PlaceNode } from "./tree";

/** Key of the places register in the filter store. */
export const PLACES_REGISTER = "places";

/**
 * What the register can be filtered by: whether a place has coordinates
 * (a map shows only those), and its kind.
 */
export const placeFilterFields = (
  t: TFunction<"places">
): FilterField<PlaceNode>[] => [
  {
    id: "located",
    kind: "flag",
    label: t("list.located"),
    test: (node) => node.located,
  },
  {
    id: "type",
    kind: "values",
    label: t("fields.type"),
    options: PLACE_TYPES,
    valueLabel: labelOf(PLACE_TYPES, (type) => t(`domain:placeType.${type}`)),
    valuesOf: (node) => node.type,
  },
];

/** All places, and those no map can show yet. */
export const placePresets = (t: TFunction<"places">): FilterPreset[] => [
  { filters: [], id: "all", label: t("list.all") },
  {
    filters: [{ field: "located", kind: "flag", value: false }],
    id: "unlocated",
    label: t("list.unlocated"),
  },
];
