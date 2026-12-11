import { formatName } from "@urahn/core";
import type { TargetKind, TreeSnapshot } from "@urahn/core";
import { useCallback } from "react";

import { useTranslation } from "../../i18n";
import { useLabels } from "../../lib/labels";
import { useSnapshot } from "../../state/app";
import { useFamilyLabel } from "../editors/family-label";

export interface Target {
  kind: TargetKind;
  id: string;
}

interface Describers {
  snapshot: TreeSnapshot;
  labels: ReturnType<typeof useLabels>;
  family: (familyId: string) => string;
}

const eventLabel = (context: Describers, eventId: string): string => {
  const { snapshot, labels, family } = context;
  const event = snapshot.events.get(eventId);
  if (!event) {
    return "";
  }
  const principals = (snapshot.participantsByEvent.get(eventId) ?? [])
    .filter((row) => row.role === "principal" && row.personId)
    .map((row) => labels.person(row.personId));
  const subject = event.familyId
    ? family(event.familyId)
    : principals.join(", ");
  return [labels.event(event), subject, labels.date(event.dateValue, "short")]
    .filter(Boolean)
    .join(" · ");
};

const citationLabel = (context: Describers, citationId: string): string => {
  const citation = context.snapshot.citations.get(citationId);
  const source = citation
    ? context.snapshot.sources.get(citation.sourceId)
    : undefined;
  return [source?.title, citation?.page].filter(Boolean).join(", ");
};

const DESCRIBE: Record<
  TargetKind,
  (context: Describers, id: string) => string
> = {
  citation: citationLabel,
  event: eventLabel,
  family: (context, id) =>
    context.snapshot.families.has(id) ? context.family(id) : "",
  family_child: (context, id) => {
    for (const links of context.snapshot.childrenByFamily.values()) {
      const link = links.find((entry) => entry.id === id);
      if (link) {
        return context.labels.person(link.childId);
      }
    }
    return "";
  },
  media: (context, id) => {
    const item = context.snapshot.media.get(id);
    return item?.title ?? item?.originalName ?? "";
  },
  name: (context, id) => formatName(context.snapshot.names.get(id)),
  person: (context, id) =>
    context.snapshot.persons.has(id) ? context.labels.person(id) : "",
  place: (context, id) => context.labels.place(id),
  repository: (context, id) =>
    context.snapshot.repositories.get(id)?.name ?? "",
  source: (context, id) => context.snapshot.sources.get(id)?.title ?? "",
};

/** Human-readable name of any record a citation or note points at. */
export const useTargetLabel = (): ((target: Target) => string) => {
  const snapshot = useSnapshot();
  const labels = useLabels();
  const family = useFamilyLabel();
  const { t } = useTranslation();
  return useCallback(
    (target: Target) =>
      DESCRIBE[target.kind]({ family, labels, snapshot }, target.id) ||
      t("errors.notFound"),
    [snapshot, labels, family, t]
  );
};
