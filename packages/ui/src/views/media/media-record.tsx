import {
  hasMediaFile,
  KnownProblemError,
  readMedia,
  TRANSCRIPTION_STATUSES,
} from "@urahn/core";
import type { MediaItem } from "@urahn/core";
import { DownloadIcon, ScanTextIcon } from "lucide-react";

import type { PageAction } from "../../components/action-bar";
import { DateField } from "../../components/date-field";
import type { FieldDraft } from "../../components/edit-session";
import { deleteRecord } from "../../components/record-actions";
import {
  ChoiceValue,
  Control,
  Fact,
  Facts,
  TextValue,
  Value,
} from "../../components/record-field";
import {
  RecordBlock,
  RecordPage,
  RecordSection,
  RecordTitle,
  SectionCrumb,
} from "../../components/record-page";
import { useLocale, useTranslation } from "../../i18n";
import { formatDay } from "../../lib/format-day";
import { useLabels } from "../../lib/labels";
import { run } from "../../lib/run";
import {
  useOpenProject,
  usePlatform,
  useSnapshot,
  useTreeStore,
} from "../../state/app";
import { navigate } from "../../state/router";
import {
  effectiveMimeType,
  searchMedia,
  formatBytes,
  isImage,
  kindOfItem,
  shortHash,
} from "./logic";
import { useMediaDraft } from "./media-draft";
import { MediaLinks } from "./media-links";
import { Preview } from "./preview";
import { mediaTitleOf } from "./thumb";

/** What the file is, as it was imported. Nothing here can be changed. */
const FileFacts = ({ item }: { item: MediaItem }) => {
  const { t } = useTranslation("media");
  const locale = useLocale();
  const hasFile = hasMediaFile(item);
  return (
    <RecordSection foreign title={t("sections.file")}>
      <Facts>
        {item.originalName ? (
          <Fact
            label={t(hasFile ? "facts.originalName" : "facts.originalPath")}
          >
            <Value>{item.originalName}</Value>
          </Fact>
        ) : null}
        <Fact label={t("facts.type")}>
          <Value>{effectiveMimeType(item)}</Value>
        </Fact>
        {hasFile ? (
          <Fact label={t("facts.size")}>
            <Value>{formatBytes(item.byteSize, locale)}</Value>
          </Fact>
        ) : null}
        {item.width && item.height ? (
          <Fact label={t("facts.dimensions")}>
            <Value>{`${item.width} × ${item.height} px`}</Value>
          </Fact>
        ) : null}
        {hasFile ? (
          <Fact label={t("facts.sha256")}>
            <Value>{shortHash(item.sha256)}</Value>
          </Fact>
        ) : null}
        <Fact label={t("facts.imported")}>
          <Value>{formatDay(item.createdAt, locale)}</Value>
        </Fact>
      </Facts>
    </RecordSection>
  );
};

interface MediaRecordProps {
  item: MediaItem;
  editing: boolean;
}

/**
 * A media item, for reading and for editing. The picture stands beside the
 * text in both states; while editing, title, description, date and
 * transcription are fields in the places where they are read.
 */
export const MediaRecord = ({ item, editing }: MediaRecordProps) => {
  const { t } = useTranslation("media");
  const snapshot = useSnapshot();
  const labels = useLabels();
  const store = useTreeStore();
  const project = useOpenProject();
  const platform = usePlatform();
  const form = useMediaDraft(item, editing);
  const { draft, patch, saved } = form;
  const links = snapshot.mediaLinksByMedia.get(item.id) ?? [];
  const services = { files: project.media, store };
  const title = draft.title.trim() || mediaTitleOf(item);
  const date = labels.date(item.dateValue);
  const fields: FieldDraft = { changes: form.changes, write: form.write };

  const saveCopy = async () => {
    await run(async () => {
      const file = await readMedia(services, item.id);
      if (!file) {
        throw new KnownProblemError("media-missing");
      }
      await platform.files.saveFile({
        ...file,
        mimeType: effectiveMimeType(item),
      });
    });
  };
  const hasTranscription = draft.transcription.trim() !== "";
  const extra: PageAction[] = [];
  if (isImage(effectiveMimeType(item)) && !editing) {
    extra.push({
      icon: ScanTextIcon,
      id: "capture-entry",
      label: t("workbench:capture"),
      priority: "aside",
      run: () => {
        navigate({ edit: true, id: item.id, view: "workbench" });
      },
    });
  }
  // A file that never came along cannot be saved as a copy.
  if (hasMediaFile(item)) {
    extra.push({
      icon: DownloadIcon,
      id: "save-copy",
      label: t("actions.saveCopy"),
      priority: "aside",
      run: () => {
        void saveCopy();
      },
    });
  }

  return (
    <RecordPage
      core={
        <div className="urahn-scroll absolute inset-0 grid place-items-center p-4">
          <Preview
            item={item}
            links={links}
            onSaveCopy={() => {
              void saveCopy();
            }}
          />
        </div>
      }
      crumb={<SectionCrumb section="media" />}
      defaultOrder={() => searchMedia(snapshot).map((entry) => entry.id)}
      editing={editing}
      extra={extra}
      fields={fields}
      id={item.id}
      layout="side"
      onDelete={async () => {
        await deleteRecord("media", item.id);
      }}
      section="media"
      subtitle={date}
      title={title}
    >
      <RecordBlock>
        <header className="flex flex-col gap-0.5 pb-2">
          <RecordTitle id={item.id} section="media">
            {editing ? (
              <TextValue
                label={t("fields.title")}
                look="title"
                onChange={(value) => {
                  patch({ title: value });
                }}
                placeholder={mediaTitleOf(item)}
                saved={saved.title}
                value={draft.title}
              />
            ) : (
              <Value look="title">{title}</Value>
            )}
          </RecordTitle>
          <TextValue
            label={t("fields.description")}
            look="prose"
            multiline
            onChange={(description) => {
              patch({ description });
            }}
            saved={saved.description}
            value={draft.description}
          />
          <Facts>
            <Fact empty={draft.date === null} label={t("fields.date")}>
              {editing ? (
                <span className="block max-w-64" data-quiet-labels="">
                  <Control
                    changed={
                      JSON.stringify(draft.date) !== JSON.stringify(saved.date)
                    }
                  >
                    <DateField
                      className="w-full"
                      label={t("fields.date")}
                      onChange={(next) => {
                        patch({ date: next });
                      }}
                      value={draft.date}
                      variant="inline"
                    />
                  </Control>
                </span>
              ) : (
                <Value>{date}</Value>
              )}
            </Fact>
          </Facts>
        </header>
      </RecordBlock>
      {editing || hasTranscription ? (
        <RecordSection title={t("fields.transcription")}>
          <TextValue
            label={t("fields.transcription")}
            look="quote"
            multiline
            onChange={(transcription) => {
              patch({ transcription });
            }}
            saved={saved.transcription}
            value={draft.transcription}
          />
          <Facts>
            <Fact label={t("fields.transcriptionStatus")}>
              <ChoiceValue
                label={t("fields.transcriptionStatus")}
                onChange={(transcriptionStatus) => {
                  patch({ transcriptionStatus });
                }}
                options={TRANSCRIPTION_STATUSES.map((status) => ({
                  label: t(`domain:transcriptionStatus.${status}`),
                  value: status,
                }))}
                saved={saved.transcriptionStatus}
                value={draft.transcriptionStatus}
              />
            </Fact>
          </Facts>
        </RecordSection>
      ) : null}
      <MediaLinks
        image={
          item.thumbnailDataUrl
            ? { alt: mediaTitleOf(item), source: item.thumbnailDataUrl }
            : null
        }
        links={links}
        mediaId={item.id}
        regions={kindOfItem(item) === "image"}
      />
      <FileFacts item={item} />
    </RecordPage>
  );
};
