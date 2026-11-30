import type { ReactNode } from "react";

import { MediaStrip } from "../../components/panels/media-strip";
import { NoteList } from "../../components/panels/note-list";
import { TaskList } from "../../components/panels/task-list";
import type { PanelId } from "./panel-counts";
import { SourcesSection } from "./sources-section";

export const renderPanel = (panel: PanelId, personId: string): ReactNode => {
  const target = { id: personId, kind: "person" } as const;
  if (panel === "media") {
    return <MediaStrip target={target} />;
  }
  if (panel === "sources") {
    return <SourcesSection personId={personId} />;
  }
  return panel === "notes" ? (
    <NoteList target={target} />
  ) : (
    <TaskList target={target} />
  );
};
