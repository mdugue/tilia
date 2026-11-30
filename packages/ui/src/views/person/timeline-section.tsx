import { useMemo, useState } from "react";

import { EventDialog } from "../../components/editors/event-dialog";
import type { EventDefaults } from "../../components/editors/event-draft";
import { Section } from "../../components/page";
import { useTranslation } from "../../i18n";
import { useSnapshot } from "../../state/app";
import { AddEventMenu } from "./add-event-menu";
import { buildTimeline } from "./timeline";
import type { TimelineRow } from "./timeline";
import { DerivedRowView, EventRowView } from "./timeline-row";

interface Editor {
  eventId?: string;
  defaults?: EventDefaults;
}

interface TimelineListProps {
  label: string;
  rows: readonly TimelineRow[];
  onEdit: (eventId: string) => void;
}

const TimelineList = ({ label, rows, onEdit }: TimelineListProps) => (
  <ol aria-label={label} className="flex flex-col">
    {rows.map((row) =>
      row.kind === "event" ? (
        <EventRowView key={row.key} onEdit={onEdit} row={row} />
      ) : (
        <DerivedRowView key={row.key} row={row} />
      )
    )}
  </ol>
);

/** The chronological life of one person, with inline editing. */
export const TimelineSection = ({ personId }: { personId: string }) => {
  const { t } = useTranslation("persons");
  const snapshot = useSnapshot();
  const [editor, setEditor] = useState<Editor | null>(null);
  const timeline = useMemo(
    () => buildTimeline(snapshot, personId),
    [snapshot, personId]
  );
  const edit = (eventId: string) => {
    setEditor({ eventId });
  };
  const isEmpty = timeline.dated.length === 0 && timeline.undated.length === 0;

  return (
    <Section
      actions={
        <AddEventMenu
          onPick={(defaults) => {
            setEditor({ defaults });
          }}
          personId={personId}
        />
      }
      title={t("timeline.title")}
    >
      {isEmpty ? (
        <p className="text-muted-foreground px-2 text-sm">
          {t("timeline.empty")}
        </p>
      ) : null}
      {timeline.dated.length > 0 ? (
        <TimelineList
          label={t("timeline.title")}
          onEdit={edit}
          rows={timeline.dated}
        />
      ) : null}
      {timeline.undated.length > 0 ? (
        <div className="flex flex-col gap-1">
          <h3 className="text-muted-foreground px-2 text-xs font-medium">
            {t("timeline.undated")}
          </h3>
          <TimelineList
            label={t("timeline.undated")}
            onEdit={edit}
            rows={timeline.undated}
          />
        </div>
      ) : null}
      <EventDialog
        defaults={editor?.defaults}
        eventId={editor?.eventId}
        onOpenChange={(open) => {
          if (!open) {
            setEditor(null);
          }
        }}
        open={editor !== null}
      />
    </Section>
  );
};
