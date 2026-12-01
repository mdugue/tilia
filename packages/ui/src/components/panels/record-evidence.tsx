import { targetKey } from "@tilia/core";

import { useTranslation } from "../../i18n";
import { useSnapshot } from "../../state/app";
import { FormSection } from "../form-section";
import { RecordSection } from "../record-page";
import { CitationList } from "./citation-list";
import { LinkedMedia } from "./media-gallery";
import { MediaStrip } from "./media-strip";
import { NoteList } from "./note-list";
import type { Target } from "./target-label";

interface RecordEvidenceProps {
  target: Target;
  /** Leave out the citations, e.g. on a source, which lists its own. */
  citations?: boolean;
}

/**
 * What is attached to a record, for reading: media, citations and notes.
 * A kind with nothing in it is left out; adding happens on the edit page.
 */
export const RecordEvidence = ({
  target,
  citations = true,
}: RecordEvidenceProps) => {
  const { t } = useTranslation("registers");
  const snapshot = useSnapshot();
  const key = targetKey(target.kind, target.id);
  const has = {
    citations:
      citations && (snapshot.citationLinksByTarget.get(key)?.length ?? 0) > 0,
    media: (snapshot.mediaLinksByTarget.get(key)?.length ?? 0) > 0,
    notes: (snapshot.notesByTarget.get(key)?.length ?? 0) > 0,
  };
  return (
    <>
      {has.media ? (
        <RecordSection title={t("panels.media")}>
          <LinkedMedia target={target} />
        </RecordSection>
      ) : null}
      {has.citations ? (
        <RecordSection title={t("panels.citations")}>
          <CitationList readOnly target={target} />
        </RecordSection>
      ) : null}
      {has.notes ? (
        <RecordSection title={t("panels.notes")}>
          <NoteList readOnly target={target} />
        </RecordSection>
      ) : null}
    </>
  );
};

/** The same three kinds on an edit page, where each stores at once. */
export const EditableEvidence = ({
  target,
  citations = true,
}: RecordEvidenceProps) => {
  const { t } = useTranslation("registers");
  return (
    <>
      <FormSection title={t("panels.media")}>
        <MediaStrip target={target} />
      </FormSection>
      {citations ? (
        <FormSection title={t("panels.citations")}>
          <CitationList target={target} />
        </FormSection>
      ) : null}
      <FormSection title={t("panels.notes")}>
        <NoteList target={target} />
      </FormSection>
    </>
  );
};
