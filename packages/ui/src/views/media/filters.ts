import { hasMediaFile } from "@urahn/core";
import type { MediaItem } from "@urahn/core";
import type { TFunction } from "i18next";

import { labelOf, valueIs } from "../../components/filters/model";
import type {
  ActiveFilter,
  FilterField,
  FilterPreset,
} from "../../components/filters/model";
import { updateRegisterFilter } from "../../components/filters/store";
import { navigate } from "../../state/router";
import { KIND_FILTERS, kindFilterOf } from "./logic";

/** Key of the media register in the filter store. */
export const MEDIA_REGISTER = "media";

const KINDS = KIND_FILTERS.filter((kind) => kind !== "all");
const LINKS = ["linked", "unlinked"] as const;

/** What the gallery can be filtered by; `links` are the links per item. */
export const mediaFilterFields = (
  t: TFunction<"media">,
  links: ReadonlyMap<string, readonly unknown[]>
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
    valuesOf: (item) =>
      (links.get(item.id)?.length ?? 0) > 0 ? "linked" : "unlinked",
  },
  {
    id: "file",
    kind: "flag",
    label: t("filter.file"),
    test: hasMediaFile,
  },
];

export const MISSING_PRESET = "missing";

/** The filter of the items whose file is not in the project. */
export const MISSING_FILTERS: readonly ActiveFilter[] = [
  { field: "file", kind: "flag", value: false },
];

/** One tap for each kind, the unlinked items and the missing files. */
export const mediaPresets = (t: TFunction<"media">): FilterPreset[] => [
  { filters: [], id: "all", label: t("filter.kind.all") },
  ...KINDS.map((kind) => ({
    filters: valueIs("kind", kind),
    id: kind,
    label: t(`filter.kind.${kind}`),
  })),
  {
    filters: valueIs("link", "unlinked"),
    id: "unlinked",
    label: t("filter.link.unlinked"),
  },
  {
    filters: MISSING_FILTERS,
    id: MISSING_PRESET,
    label: t("filter.link.missing"),
  },
];

/** Opens the register on the items whose file is not in the project. */
export const showMissingMedia = (): void => {
  updateRegisterFilter(MEDIA_REGISTER, {
    filters: [...MISSING_FILTERS],
    query: "",
  });
  navigate({ view: "media" });
};
