import { placeLabel, referencesTo } from "@urahn/core";
import type {
  MergeField,
  MergeKind,
  MergeWords,
  TreeSnapshot,
} from "@urahn/core";
import { useMemo } from "react";

import { useLocale, useTranslation } from "../../../i18n";
import { useLabels } from "../../../lib/labels";

/** Where the name of a field already stands: on the page of its record. */
const FIELD_LABELS: Record<MergeKind, Partial<Record<MergeField, string>>> = {
  citation: {
    date: "duplicates:fields.date",
    evidence: "duplicates:fields.evidence",
    page: "duplicates:fields.page",
    transcription: "duplicates:fields.transcription",
    url: "duplicates:fields.url",
  },
  place: {
    govId: "places:fields.govId",
    name: "places:fields.name",
    parent: "places:fields.parent",
    position: "duplicates:fields.position",
    type: "places:fields.type",
  },
  repository: {
    address: "sources:repositories.fields.address",
    email: "sources:repositories.fields.email",
    name: "sources:repositories.fields.name",
    phone: "sources:repositories.fields.phone",
    url: "sources:repositories.fields.url",
  },
  source: {
    abbreviation: "sources:fields.abbreviation",
    author: "sources:fields.author",
    callNumber: "sources:fields.callNumber",
    publication: "sources:fields.publication",
    repository: "sources:fields.repository",
    title: "sources:fields.title",
    type: "sources:fields.type",
  },
};

/** How the records of a comparison and what they say are put into words. */
export interface RecordWords {
  /** "Dresden, Deutschland"; a citation with its source. */
  name: (snapshot: TreeSnapshot, kind: MergeKind, id: string) => string;
  /** How much hangs on the record: "37 Ereignisse". */
  uses: (snapshot: TreeSnapshot, kind: MergeKind, id: string) => string;
  field: (kind: MergeKind, field: MergeField) => string;
  value: (
    snapshot: TreeSnapshot,
    kind: MergeKind,
    id: string,
    field: MergeField
  ) => string;
  /** For `mergeRecords`: the note that keeps what was not chosen. */
  notes: (snapshot: TreeSnapshot) => MergeWords;
}

export const nameOfRecord = (
  snapshot: TreeSnapshot,
  kind: MergeKind,
  id: string
): string => {
  if (kind === "place") {
    return placeLabel(snapshot, id);
  }
  if (kind === "source") {
    return snapshot.sources.get(id)?.title ?? "";
  }
  if (kind === "repository") {
    return snapshot.repositories.get(id)?.name ?? "";
  }
  const citation = snapshot.citations.get(id);
  return [
    citation && snapshot.sources.get(citation.sourceId)?.title,
    citation?.page,
  ]
    .filter(Boolean)
    .join(", ");
};

/** The columns of every kind that hold plain text, by field. */
const textOf = (
  snapshot: TreeSnapshot,
  kind: MergeKind,
  id: string,
  field: MergeField
): string => {
  const rows: Record<MergeKind, ReadonlyMap<string, object>> = {
    citation: snapshot.citations,
    place: snapshot.places,
    repository: snapshot.repositories,
    source: snapshot.sources,
  };
  const row = rows[kind].get(id);
  const value: unknown = row && Reflect.get(row, field);
  return typeof value === "string" ? value.trim() : "";
};

export const useRecordWords = (): RecordWords => {
  const { t } = useTranslation("duplicates");
  const labels = useLabels();
  const locale = useLocale();
  return useMemo(() => {
    const evidence = (snapshot: TreeSnapshot, id: string): string => {
      const citation = snapshot.citations.get(id);
      if (citation?.sourceKind) {
        return t(`domain:sourceKind.${citation.sourceKind}`);
      }
      return citation && citation.quality !== null
        ? t(`domain:quality.${citation.quality}`)
        : "";
    };
    const position = (snapshot: TreeSnapshot, id: string): string => {
      const place = snapshot.places.get(id);
      return place && place.lat !== null && place.lng !== null
        ? [place.lat, place.lng]
            .map((degrees) =>
              degrees.toLocaleString(locale, { maximumFractionDigits: 4 })
            )
            .join(" / ")
        : "";
    };
    /** The fields that are more than their text. */
    const special: Partial<
      Record<
        MergeField,
        (snapshot: TreeSnapshot, kind: MergeKind, id: string) => string
      >
    > = {
      date: (snapshot, _kind, id) =>
        labels.date(snapshot.citations.get(id)?.dateValue),
      evidence: (snapshot, _kind, id) => evidence(snapshot, id),
      parent: (snapshot, _kind, id) =>
        placeLabel(snapshot, snapshot.places.get(id)?.parentId),
      position: (snapshot, _kind, id) => position(snapshot, id),
      repository: (snapshot, _kind, id) => {
        const repositoryId = snapshot.sources.get(id)?.repositoryId;
        return repositoryId
          ? nameOfRecord(snapshot, "repository", repositoryId)
          : "";
      },
      type: (snapshot, kind, id) => {
        const type = textOf(snapshot, kind, id, "type");
        return type
          ? t(`domain:${kind === "place" ? "placeType" : "sourceType"}.${type}`)
          : "";
      },
    };
    const words: RecordWords = {
      field: (kind, field) => t(FIELD_LABELS[kind][field] ?? field),
      name: nameOfRecord,
      notes: (snapshot) => ({
        note: (kind, values) =>
          t("note", {
            values: values
              .map(
                ({ field, id }) =>
                  `${words.field(kind, field)}: ${words.value(snapshot, kind, id, field)}`
              )
              .join("; "),
          }),
      }),
      uses: (snapshot, kind, id) => {
        const count =
          kind === "place"
            ? (snapshot.eventsByPlace.get(id)?.length ?? 0)
            : referencesTo(snapshot, kind, id);
        return count === 0 ? t("uses.none") : t(`uses.${kind}`, { count });
      },
      value: (snapshot, kind, id, field) =>
        special[field]?.(snapshot, kind, id) ??
        textOf(snapshot, kind, id, field),
    };
    return words;
  }, [t, labels, locale]);
};
