import type { TargetKind } from "@urahn/core";
import {
  BookOpenIcon,
  CalendarIcon,
  ImageIcon,
  LandmarkIcon,
  MapPinIcon,
  QuoteIcon,
  UserIcon,
  UsersIcon,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useMemo } from "react";

import { useTranslation } from "../../i18n";
import { useLabels } from "../../lib/labels";
import { useSnapshot } from "../../state/app";
import { formatRoute } from "../../state/router";
import { describeRecord } from "./record-ref";
import type { RecordRef, RecordWording } from "./record-ref";

const KIND_ICON: Record<TargetKind, LucideIcon> = {
  citation: QuoteIcon,
  event: CalendarIcon,
  family: UsersIcon,
  family_child: UsersIcon,
  media: ImageIcon,
  name: UserIcon,
  person: UserIcon,
  place: MapPinIcon,
  repository: LandmarkIcon,
  source: BookOpenIcon,
};

/** Wording for `describeRecord` in the current language. */
export const useRecordWording = (): RecordWording => {
  const { t } = useTranslation("registers");
  const labels = useLabels();
  return useMemo(
    () => ({
      eventOf: (title, who) => t("record.eventOf", { event: title, who }),
      eventTitle: labels.event,
      kind: (kind) => t(`domain:targetKind.${kind}`),
      parentsOf: (who) => t("record.parentsOf", { who }),
      person: (personId) => labels.person(personId),
    }),
    [t, labels]
  );
};

interface RecordLinkProps {
  target: RecordRef;
  className?: string;
}

/** Link to the record a citation or media link points at. */
export const RecordLink = ({ target, className = "" }: RecordLinkProps) => {
  const { t } = useTranslation("registers");
  const snapshot = useSnapshot();
  const wording = useRecordWording();
  const info = describeRecord(snapshot, target, wording);
  const Icon = KIND_ICON[target.kind];
  const content = (
    <>
      <Icon aria-hidden="true" className="size-3.5 shrink-0" />
      <span className="truncate">{info.label}</span>
    </>
  );
  const base = `inline-flex max-w-full min-w-0 items-center gap-1 text-xs ${className}`;
  if (!info.route) {
    return (
      <span
        className={`text-muted-foreground ${base}`}
        title={info.exists ? undefined : t("record.missing")}
      >
        {content}
      </span>
    );
  }
  return (
    <a
      className={`text-primary no-underline hover:underline ${base}`}
      href={formatRoute(info.route)}
      title={t(`domain:targetKind.${target.kind}`)}
    >
      {content}
    </a>
  );
};
