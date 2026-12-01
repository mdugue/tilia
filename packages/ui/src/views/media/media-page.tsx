import { readMedia } from "@tilia/core";
import type { MediaItem } from "@tilia/core";
import { DownloadIcon } from "lucide-react";

import { ActionBar } from "../../components/action-bar";
import { Page } from "../../components/page";
import { deleteRecord } from "../../components/record-actions";
import {
  Fact,
  RecordHero,
  RecordLayout,
  RecordSection,
  SectionCrumb,
  useRecordActions,
} from "../../components/record-page";
import { useLocale, useTranslation } from "../../i18n";
import { useLabels } from "../../lib/labels";
import { run } from "../../lib/run";
import {
  useOpenProject,
  usePlatform,
  useSnapshot,
  useTreeStore,
} from "../../state/app";
import { RecordLink } from "../sources/record-link";
import {
  effectiveMimeType,
  EMPTY_MEDIA_FILTER,
  filterMedia,
  formatBytes,
  shortHash,
} from "./logic";
import { Preview } from "./preview";
import { mediaTitleOf } from "./thumb";

const Facts = ({ item }: { item: MediaItem }) => {
  const { t } = useTranslation("media");
  const locale = useLocale();
  return (
    <dl className="m-0 grid grid-cols-2 gap-x-4 gap-y-3">
      <Fact label={t("facts.originalName")} truncate>
        {item.originalName ?? t("common:none")}
      </Fact>
      <Fact label={t("facts.type")} truncate>
        {effectiveMimeType(item)}
      </Fact>
      <Fact label={t("facts.size")} truncate>
        {formatBytes(item.byteSize, locale)}
      </Fact>
      <Fact label={t("facts.dimensions")} truncate>
        {item.width && item.height
          ? `${item.width} × ${item.height} px`
          : t("common:none")}
      </Fact>
      <Fact label={t("facts.sha256")} truncate>
        {shortHash(item.sha256)}
      </Fact>
      <Fact label={t("facts.imported")} truncate>
        {new Intl.DateTimeFormat(locale, { dateStyle: "medium" }).format(
          item.createdAt
        )}
      </Fact>
    </dl>
  );
};

/** A media item for reading: the picture itself, and what it shows. */
export const MediaPage = ({ item }: { item: MediaItem }) => {
  const { t } = useTranslation("media");
  const snapshot = useSnapshot();
  const labels = useLabels();
  const store = useTreeStore();
  const project = useOpenProject();
  const platform = usePlatform();
  const links = snapshot.mediaLinksByMedia.get(item.id) ?? [];
  const services = { files: project.media, store };
  const title = mediaTitleOf(item);

  const saveCopy = async () => {
    await run(async () => {
      const file = await readMedia(services, item.id);
      if (!file) {
        throw new Error(t("preview.missing"));
      }
      await platform.files.saveFile({
        ...file,
        mimeType: effectiveMimeType(item),
      });
    });
  };
  const actions = useRecordActions({
    defaultOrder: () =>
      filterMedia(snapshot, EMPTY_MEDIA_FILTER).map((entry) => entry.id),
    extra: [
      {
        icon: DownloadIcon,
        id: "save-copy",
        label: t("actions.saveCopy"),
        priority: "secondary",
        run: () => {
          void saveCopy();
        },
      },
    ],
    id: item.id,
    onDelete: async () => {
      await deleteRecord("media", item.id);
    },
    section: "media",
  });
  const date = labels.date(item.dateValue);

  return (
    <Page
      actions={<ActionBar actions={actions} label={title} />}
      breadcrumb={<SectionCrumb section="media" />}
      subtitle={date}
      title={title}
      variant="flush"
    >
      <RecordLayout
        aside={
          <>
            {links.length > 0 ? (
              <RecordSection title={t("links.title")}>
                <ul className="-mx-2 flex flex-col">
                  {links.map((link) => (
                    <li key={link.id}>
                      <RecordLink
                        className="text-sm"
                        target={{ id: link.targetId, kind: link.targetKind }}
                      />
                    </li>
                  ))}
                </ul>
              </RecordSection>
            ) : null}
            <RecordSection title={t("sections.file")}>
              <Facts item={item} />
            </RecordSection>
          </>
        }
      >
        <RecordHero subtitle={date} title={title} />
        <Preview
          item={item}
          links={links}
          onSaveCopy={() => {
            void saveCopy();
          }}
        />
        {item.description || item.transcription ? (
          <dl className="m-0 flex max-w-prose flex-col gap-5">
            <Fact label={t("fields.description")}>{item.description}</Fact>
            <Fact
              label={`${t("fields.transcription")} · ${t(`domain:transcriptionStatus.${item.transcriptionStatus}`)}`}
            >
              {item.transcription}
            </Fact>
          </dl>
        ) : null}
      </RecordLayout>
    </Page>
  );
};
