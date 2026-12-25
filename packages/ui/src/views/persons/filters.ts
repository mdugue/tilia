import { SEXES } from "@urahn/core";
import type { TFunction } from "i18next";

import { EMPTY_VALUE } from "../../components/filters/model";
import type { FilterField, FilterPreset } from "../../components/filters/model";
import { DAY_MS } from "../../lib/relative-time";
import { KIN_GROUPS } from "./kin-group";
import { LIFE_STATUSES } from "./rows";
import type { PersonRow } from "./rows";

/** Key of the persons register in the filter store. */
export const PERSONS_REGISTER = "persons";

/** The straight line of the person in the centre, who is in both parts. */
export const LINE_SIDES = ["ancestors", "descendants"] as const;
export type LineSide = (typeof LINE_SIDES)[number];

const RECENT_DAYS = 30;

const lineField = (
  t: TFunction<"registers">,
  lineOf: (personId: string) => readonly LineSide[]
): FilterField<PersonRow> => ({
  id: "line",
  kind: "values",
  label: t("persons.fields.line"),
  options: LINE_SIDES,
  valueLabel: (value) => {
    const side = LINE_SIDES.find((entry) => entry === value);
    return side ? t(`persons.line.${side}`) : value;
  },
  valuesOf: (row) => {
    const sides = lineOf(row.id);
    return sides.length > 0 ? sides : EMPTY_VALUE;
  },
});

/**
 * Everything the persons register can be filtered by. `now` anchors
 * "recently changed", so the fields stay pure; `lineOf` says where somebody
 * stands to the chosen person, if there is one.
 */
export const personFilterFields = (
  t: TFunction<"registers">,
  placeLabel: (placeId: string) => string,
  now: number,
  lineOf: ((personId: string) => readonly LineSide[]) | null = null
): FilterField<PersonRow>[] => {
  const recentSince = now - RECENT_DAYS * DAY_MS;
  return [
    {
      id: "surname",
      kind: "values",
      label: t("persons.fields.surname"),
      valuesOf: (row) => row.surname,
    },
    {
      id: "givenName",
      kind: "values",
      label: t("persons.fields.givenName"),
      valuesOf: (row) => row.givenName,
    },
    {
      id: "sex",
      kind: "values",
      label: t("persons.fields.sex"),
      options: SEXES,
      valueLabel: (value) => {
        const sex = SEXES.find((entry) => entry === value);
        return sex ? t(`domain:sex.${sex}`) : value;
      },
      valuesOf: (row) => row.sex,
    },
    {
      id: "status",
      kind: "values",
      label: t("persons.fields.status"),
      options: LIFE_STATUSES,
      valueLabel: (value) => {
        const status = LIFE_STATUSES.find((entry) => entry === value);
        return status ? t(`persons.status.${status}`) : value;
      },
      valuesOf: (row) => row.status,
    },
    {
      id: "kin",
      kind: "values",
      label: t("persons.fields.kin"),
      options: KIN_GROUPS,
      valueLabel: (value) => {
        const group = KIN_GROUPS.find((entry) => entry === value);
        return group ? t(`persons.kin.${group}`) : value;
      },
      valuesOf: (row) => row.kin ?? EMPTY_VALUE,
    },
    ...(lineOf ? [lineField(t, lineOf)] : []),
    {
      id: "birthYear",
      kind: "range",
      label: t("persons.fields.birthYear"),
      numberOf: (row) => row.birthYear,
    },
    {
      id: "deathYear",
      kind: "range",
      label: t("persons.fields.deathYear"),
      numberOf: (row) => row.deathYear,
    },
    {
      id: "birthPlace",
      kind: "values",
      label: t("persons.fields.birthPlace"),
      valueLabel: placeLabel,
      // The whole path, so "born in Saxony" finds every village in it.
      valuesOf: (row) =>
        row.birthPlacePath.length > 0 ? row.birthPlacePath : EMPTY_VALUE,
    },
    {
      id: "hasSources",
      kind: "flag",
      label: t("persons.fields.hasSources"),
      test: (row) => row.citationCount > 0,
    },
    {
      id: "hasParents",
      kind: "flag",
      label: t("persons.fields.hasParents"),
      test: (row) => row.parentIds.length > 0,
    },
    {
      id: "birthDate",
      kind: "flag",
      label: t("persons.fields.birthDate"),
      test: (row) => row.birthDate !== null,
    },
    {
      id: "hasMedia",
      kind: "flag",
      label: t("persons.fields.hasMedia"),
      test: (row) => row.mediaCount > 0,
    },
    {
      id: "hasPortrait",
      kind: "flag",
      label: t("persons.fields.hasPortrait"),
      test: (row) => row.hasPortrait,
    },
    {
      id: "private",
      kind: "flag",
      label: t("persons.fields.private"),
      test: (row) => row.isPrivate,
    },
    {
      id: "recent",
      kind: "flag",
      label: t("persons.fields.recent"),
      test: (row) => row.updatedAt >= recentSince,
    },
  ];
};

/** Ready-made views a genealogist reaches for; plain filter sets. */
export const personPresets = (
  t: TFunction<"registers">,
  /** Whether a person is chosen, whose line can be asked for. */
  hasLine: boolean
): FilterPreset[] => [
  { filters: [], id: "all", label: t("persons.presets.all") },
  {
    filters: [
      { field: "status", kind: "values", op: "is", values: ["living"] },
    ],
    id: "living",
    label: t("persons.presets.living"),
  },
  ...(hasLine
    ? [
        {
          filters: [
            {
              field: "line",
              kind: "values" as const,
              op: "is" as const,
              values: [...LINE_SIDES],
            },
          ],
          id: "line",
          label: t("persons.presets.line"),
        },
      ]
    : []),
  {
    filters: [{ field: "hasSources", kind: "flag", value: false }],
    id: "noSources",
    label: t("persons.presets.noSources"),
  },
  {
    filters: [{ field: "hasParents", kind: "flag", value: false }],
    id: "noParents",
    label: t("persons.presets.noParents"),
  },
  {
    filters: [{ field: "birthDate", kind: "flag", value: false }],
    id: "noBirthDate",
    label: t("persons.presets.noBirthDate"),
  },
  {
    filters: [{ field: "hasMedia", kind: "flag", value: true }],
    id: "withMedia",
    label: t("persons.presets.withMedia"),
  },
  {
    filters: [{ field: "kin", kind: "values", op: "is", values: ["outside"] }],
    id: "circle",
    label: t("persons.presets.circle"),
  },
  {
    filters: [{ field: "recent", kind: "flag", value: true }],
    id: "recent",
    label: t("persons.presets.recent"),
  },
];
