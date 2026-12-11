import { targetKey } from "@urahn/core";
import { useState } from "react";
import type { ReactNode } from "react";

import { useTranslation } from "../../i18n";
import { useSnapshot } from "../../state/app";
import { RecordSection, useEditing } from "../record-page";
import { AddCitationButton, CitationLines, ClaimCitations } from "./evidence";
import { linkedMedia, MediaTiles } from "./media-gallery";
import { MediaStrip } from "./media-strip";
import { NoteList } from "./note-list";
import type { Target } from "./target-label";

interface RecordNotesProps {
  target: Target;
  /**
   * A note the record holds itself (one text among its columns). It reads
   * as the first note and is a field of the page while editing.
   */
  own?: ReactNode;
  /** Whether `own` has any text. */
  hasOwn?: boolean;
}

/**
 * The notes on a record. Reading: left out when there are none. Editing:
 * each note is a field, and an empty one waits at the end for a new note.
 */
export const RecordNotes = ({
  target,
  own,
  hasOwn = false,
}: RecordNotesProps) => {
  const { t } = useTranslation("registers");
  const editing = useEditing();
  const snapshot = useSnapshot();
  const count =
    snapshot.notesByTarget.get(targetKey(target.kind, target.id))?.length ?? 0;
  if (!editing && count === 0 && !hasOwn) {
    return null;
  }
  return (
    <RecordSection title={t("panels.notes")}>
      {own}
      <NoteList readOnly={!editing} target={target} />
    </RecordSection>
  );
};

/** The media linked to a record; while editing, files are added here. */
export const RecordMedia = ({ target }: { target: Target }) => {
  const { t } = useTranslation("registers");
  const editing = useEditing();
  const snapshot = useSnapshot();
  const media = linkedMedia(snapshot, target);
  if (!editing && media.length === 0) {
    return null;
  }
  return (
    <RecordSection count={media.length || undefined} title={t("panels.media")}>
      {editing ? <MediaStrip target={target} /> : <MediaTiles items={media} />}
    </RecordSection>
  );
};

/**
 * The citations of a record that is itself one statement (a family, a
 * place): read as lines, edited as rows of the page's draft (D-98).
 */
export const RecordCitations = ({ target }: { target: Target }) => {
  const { t } = useTranslation("registers");
  const editing = useEditing();
  const snapshot = useSnapshot();
  const [adding, setAdding] = useState(false);
  if (!editing && adding) {
    setAdding(false);
  }
  const count =
    snapshot.citationLinksByTarget.get(targetKey(target.kind, target.id))
      ?.length ?? 0;
  if (!editing && count === 0) {
    return null;
  }
  const claim = t(`domain:targetKind.${target.kind}`);
  return (
    <RecordSection count={count || undefined} title={t("panels.citations")}>
      {editing ? (
        <>
          <ClaimCitations
            adding={adding}
            claim={claim}
            onAddingChange={setAdding}
            target={target}
          />
          {adding ? null : (
            <div>
              <AddCitationButton
                claim={claim}
                onAdd={() => {
                  setAdding(true);
                }}
              />
            </div>
          )}
        </>
      ) : (
        <CitationLines target={target} />
      )}
    </RecordSection>
  );
};
