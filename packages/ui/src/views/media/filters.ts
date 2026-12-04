import { hasMediaFile } from "@urahn/core";
import type { MediaItem } from "@urahn/core";
import type { TFunction } from "i18next";

import type {
  ActiveFilter,
  FilterField,
  FilterPreset,
} from "../../components/filters/model";
import { KIND_FILTERS, kindFilterOf } from "./logic";

/** Key of the media register in the filter store. */
export const MEDIA_REGISTER = "media";

const KINDS = KIND_FILTERS.filter((kind) => kind !== "all");
const LINKS = ["linked", "unlinked"] as const;

const labelOf =
  <Value extends string>(
    values: readonly Value[],
    text: (value: Value) => string
  ) =>
  (value: string): string => {
    const known = values.find((entry) => entry === value);
    return known ? text(known) : value;
  };

/** What the gallery can be filtered by; `linked` holds the linked items. */
export const mediaFilterFields = (
  t: TFunction<"media">,
  linked: ReadonlySet<string>
): FilterField<MediaItem>[] => [
  {
    id: "kind",
    kind: "values",
    label: t("filter.kind.label"),
    options: KINDS,
    valueLabel: labelOf(KINDS, (kind) => t(`filter.kind.${kind}`)),
    valuesOf: kindFilterOf,
  },
  {
    id: "link",
    kind: "values",
    label: t("filter.link.label"),
    options: LINKS,
    valueLabel: labelOf(LINKS, (link) => t(`filter.link.${link}`)),
    valuesOf: (item) => (linked.has(item.id) ? "linked" : "unlinked"),
  },
  {
    id: "file",
    kind: "flag",
    label: t("filter.file"),
    test: hasMediaFile,
  },
];

/** The filter of the items whose file is not in the project. */
export const MISSING_FILTERS: readonly ActiveFilter[] = [
  { field: "file", kind: "flag", value: false },
];

const valueIs = (field: string, value: string): ActiveFilter[] => [
  { field, kind: "values", op: "is", values: [value] },
];

/** One tap for each kind, the unlinked items and the missing files. */
export const mediaPresets = (t: TFunction<"media">): FilterPreset[] => [
  { filters: [], id: "all", label: t("filter.kind.all") },
  ...KINDS.map((kind) => ({
    filters: valueIs("kind", kind),
    id: kind,
    label: t(`filter.kind.${kind}`),
    quiet: kind !== "images",
  })),
  {
    filters: valueIs("link", "unlinked"),
    id: "unlinked",
    label: t("filter.link.unlinked"),
  },
  {
    filters: MISSING_FILTERS,
    id: "missing",
    label: t("filter.link.missing"),
    quiet: true,
  },
];
