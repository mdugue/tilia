import {
  dateToColumns,
  fromCanonical,
  mediaItems,
  toCanonical,
  TRANSCRIPTION_STATUSES,
} from "@tilia/core";
import type {
  HistoricalDate,
  MediaItem,
  TranscriptionStatus,
  Tx,
} from "@tilia/core";

import {
  SelectField,
  TextAreaField,
  TextField,
} from "../../components/data-table/toolbar";
import { DateField } from "../../components/date-field";
import { useDraft } from "../../components/edit-page";
import type { DraftState } from "../../components/edit-page";
import { useTranslation } from "../../i18n";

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

const dateKey = (date: HistoricalDate | null): string =>
  date ? toCanonical(date) : "";

const isSame = (a: Draft, b: Draft): boolean =>
  a.title.trim() === b.title.trim() &&
  a.description.trim() === b.description.trim() &&
  a.transcription.trim() === b.transcription.trim() &&
  a.transcriptionStatus === b.transcriptionStatus &&
  dateKey(a.date) === dateKey(b.date);

const MEDIA_DRAFT = {
  draftOf,
  isSame,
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

/** The draft behind the edit page of a media item. */
export const useMediaDraft = (item: MediaItem) => useDraft(item, MEDIA_DRAFT);

type FieldsProps = Pick<DraftState<Draft>, "draft" | "patch">;

/** Catalogue data and transcription of a media item, bound to a draft. */
export const MediaFields = ({ draft, patch }: FieldsProps) => {
  const { t } = useTranslation("media");
  return (
    <div className="flex flex-col gap-3">
      <TextField
        autoFocus
        label={t("fields.title")}
        onChange={(title) => {
          patch({ title });
        }}
        value={draft.title}
      />
      <TextAreaField
        label={t("fields.description")}
        onChange={(description) => {
          patch({ description });
        }}
        value={draft.description}
      />
      <DateField
        label={t("fields.date")}
        onChange={(date) => {
          patch({ date });
        }}
        value={draft.date}
      />
      <TextAreaField
        label={t("fields.transcription")}
        onChange={(transcription) => {
          patch({ transcription });
        }}
        value={draft.transcription}
      />
      <SelectField
        label={t("fields.transcriptionStatus")}
        onChange={(transcriptionStatus) => {
          patch({ transcriptionStatus });
        }}
        options={TRANSCRIPTION_STATUSES.map((status) => ({
          label: t(`domain:transcriptionStatus.${status}`),
          value: status,
        }))}
        value={draft.transcriptionStatus}
      />
    </div>
  );
};
