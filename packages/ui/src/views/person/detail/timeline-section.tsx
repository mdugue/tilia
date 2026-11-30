import { useMemo, useState } from "react";

import { EventDialog } from "../../../components/editors/event-dialog";
import { useTranslation } from "../../../i18n";
import { useSnapshot } from "../../../state/app";
import { buildTimeline } from "../timeline";
import type { TimelineRow } from "../timeline";
import { DetailSection, EmptyNote } from "./section";
import { DerivedRowView, EventRowView } from "./timeline-row";

interface TimelineListProps {
  label: string;
  rows: readonly TimelineRow[];
  openId: string | null;
  onToggle: (eventId: string) => void;
  onEdit: (eventId: string) => void;
}

const TimelineList = ({
  label,
  rows,
  openId,
  onToggle,
  onEdit,
}: TimelineListProps) => (
  <ol aria-label={label} className="-mx-2 flex flex-col">
    {rows.map((row) =>
      row.kind === "event" ? (
        <EventRowView
          key={row.key}
          onEdit={onEdit}
          onToggle={onToggle}
          open={openId === row.event.id}
          row={row}
        />
      ) : (
        <DerivedRowView key={row.key} row={row} />
      )
    )}
  </ol>
);

/**
 * The chronological life of one person, for reading. A row unfolds to its
 * people, place and sources; editing an event is an explicit step there.
 */
export const TimelineSection = ({ personId }: { personId: string }) => {
  const { t } = useTranslation("persons");
  const snapshot = useSnapshot();
  const [openId, setOpenId] = useState<string | null>(null);
  const [editId, setEditId] = useState<string | null>(null);
  const timeline = useMemo(
    () => buildTimeline(snapshot, personId),
    [snapshot, personId]
  );
  const toggle = (eventId: string) => {
    setOpenId((current) => (current === eventId ? null : eventId));
  };
  const isEmpty = timeline.dated.length === 0 && timeline.undated.length === 0;

  return (
    <DetailSection title={t("timeline.title")}>
      {isEmpty ? <EmptyNote>{t("timeline.empty")}</EmptyNote> : null}
      {timeline.dated.length > 0 ? (
        <TimelineList
          label={t("timeline.title")}
          onEdit={setEditId}
          onToggle={toggle}
          openId={openId}
          rows={timeline.dated}
        />
      ) : null}
      {timeline.undated.length > 0 ? (
        <div className="flex flex-col gap-1 pt-2">
          <h3 className="text-muted-foreground text-sm font-medium">
            {t("timeline.undated")}
          </h3>
          <TimelineList
            label={t("timeline.undated")}
            onEdit={setEditId}
            onToggle={toggle}
            openId={openId}
            rows={timeline.undated}
          />
        </div>
      ) : null}
      <EventDialog
        eventId={editId ?? undefined}
        onOpenChange={(open) => {
          if (!open) {
            setEditId(null);
          }
        }}
        open={editId !== null}
      />
    </DetailSection>
  );
};
