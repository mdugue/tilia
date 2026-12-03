import { dateToColumns, fromCanonical, mediaItems } from "@urahn/core";
import type {
  HistoricalDate,
  MediaItem,
  TranscriptionStatus,
  Tx,
} from "@urahn/core";

import { useDraft } from "../../components/edit-page";
import type { DraftState } from "../../components/edit-page";

interface Draft {
  title: string;
  description: string;
  date: HistoricalDate | null;
  transcription: string;
  transcriptionStatus: TranscriptionStatus;
}

const draftOf = (item: MediaItem): Draft => ({
  date: item.dateValue ? fromCanonical(item.dateValue) : null,
  description: item.description ?? "",
  title: item.title ?? "",
  transcription: item.transcription ?? "",
  transcriptionStatus: item.transcriptionStatus,
});

const MEDIA_DRAFT = {
  draftOf,
  write: (tx: Tx, item: MediaItem, draft: Draft) => {
    tx.update(mediaItems, item.id, {
      description: draft.description.trim() || null,
      title: draft.title.trim() || null,
      transcription: draft.transcription.trim() || null,
      transcriptionStatus: draft.transcriptionStatus,
      ...dateToColumns(draft.date),
    });
  },
};

/** The fields of a media item while its page is being edited. */
export const useMediaDraft = (
  item: MediaItem,
  editing: boolean
): DraftState<Draft> => useDraft(item, MEDIA_DRAFT, editing);
