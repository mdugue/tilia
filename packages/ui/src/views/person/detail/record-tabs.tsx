import { Tabs, TabsList, TabsPanel, TabsTab } from "@ui-sdk/react/tabs";
import { useMemo } from "react";

import { NoteList } from "../../../components/panels/note-list";
import { TaskList } from "../../../components/panels/task-list";
import { useTranslation } from "../../../i18n";
import { useSnapshot } from "../../../state/app";
import { panelCounts } from "../panel-counts";
import { SourcesSection } from "../sources-section";
import { EmptyNote } from "./section";

/** The records shown as text on the person page; media has its gallery. */
export const RECORD_IDS = ["sources", "notes", "tasks"] as const;
export type RecordId = (typeof RECORD_IDS)[number];

interface RecordPanelProps {
  record: RecordId;
  personId: string;
  count: number;
}

/**
 * One kind of record, for reading. Nothing can be added or changed here
 * except ticking off a task; an empty one points to edit mode.
 */
export const RecordPanel = ({ record, personId, count }: RecordPanelProps) => {
  const { t } = useTranslation("persons");
  const target = { id: personId, kind: "person" } as const;
  if (count === 0) {
    return <EmptyNote>{t(`detail.empty.${record}`)}</EmptyNote>;
  }
  if (record === "sources") {
    return <SourcesSection personId={personId} readOnly />;
  }
  return record === "notes" ? (
    <NoteList readOnly target={target} />
  ) : (
    <TaskList readOnly target={target} />
  );
};

/** Sources, notes and tasks of a person, each with its count. */
export const RecordTabs = ({ personId }: { personId: string }) => {
  const { t } = useTranslation("persons");
  const snapshot = useSnapshot();
  const counts = useMemo(
    () => panelCounts(snapshot, personId),
    [snapshot, personId]
  );
  return (
    <Tabs className="flex flex-col gap-4" defaultValue="sources">
      <TabsList aria-label={t("panels.label")}>
        {RECORD_IDS.map((record) => (
          <TabsTab key={record} value={record}>
            {t(`panels.tab.${record}`)}
            {counts[record] > 0 ? (
              <span className="text-muted-foreground ms-1 text-xs tabular-nums">
                {counts[record]}
              </span>
            ) : null}
          </TabsTab>
        ))}
      </TabsList>
      {RECORD_IDS.map((record) => (
        <TabsPanel key={record} value={record}>
          <RecordPanel
            count={counts[record]}
            personId={personId}
            record={record}
          />
        </TabsPanel>
      ))}
    </Tabs>
  );
};
