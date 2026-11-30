import { deleteMedia, pruneOrphanMedia, readMedia } from "@tilia/core";
import type { MediaItem } from "@tilia/core";
import { confirm } from "@ui-sdk/react/alert-dialog";
import { Button } from "@ui-sdk/react/button";
import { toast } from "@ui-sdk/react/toast";
import { ArrowLeftIcon, DownloadIcon, Trash2Icon } from "lucide-react";

import { Section } from "../../components/page";
import { useLocale, useTranslation } from "../../i18n";
import { run } from "../../lib/run";
import {
  mutate,
  useOpenProject,
  usePlatform,
  useSnapshot,
  useTreeStore,
} from "../../state/app";
import { navigate } from "../../state/router";
import { effectiveMimeType, formatBytes, kindOfItem, shortHash } from "./logic";
import { MediaForm } from "./media-form";
import { MediaLinks } from "./media-links";
import { Preview } from "./preview";
import { mediaTitleOf } from "./thumb";

const Fact = ({ label, value }: { label: string; value: string }) => (
  <div className="flex min-w-0 flex-col">
    <dt className="text-muted-foreground text-xs">{label}</dt>
    <dd className="m-0 truncate text-sm" title={value}>
      {value}
    </dd>
  </div>
);

const Facts = ({ item }: { item: MediaItem }) => {
  const { t } = useTranslation("media");
  const locale = useLocale();
  return (
    <dl className="border-border bg-elevated m-0 grid grid-cols-2 gap-x-4 gap-y-3 rounded-lg border p-4 sm:grid-cols-3">
      <Fact
        label={t("facts.originalName")}
        value={item.originalName ?? t("common:none")}
      />
      <Fact label={t("facts.type")} value={effectiveMimeType(item)} />
      <Fact
        label={t("facts.size")}
        value={formatBytes(item.byteSize, locale)}
      />
      <Fact
        label={t("facts.dimensions")}
        value={
          item.width && item.height
            ? `${item.width} × ${item.height} px`
            : t("common:none")
        }
      />
      <Fact label={t("facts.sha256")} value={shortHash(item.sha256)} />
      <Fact
        label={t("facts.imported")}
        value={new Intl.DateTimeFormat(locale, { dateStyle: "medium" }).format(
          item.createdAt
        )}
      />
    </dl>
  );
};

/** One media item: preview with regions, catalogue data, links, actions. */
export const MediaDetail = ({ item }: { item: MediaItem }) => {
  const { t } = useTranslation("media");
  const snapshot = useSnapshot();
  const store = useTreeStore();
  const project = useOpenProject();
  const platform = usePlatform();
  const links = snapshot.mediaLinksByMedia.get(item.id) ?? [];
  const services = { files: project.media, store };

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

  const remove = async () => {
    const agreed = await confirm({
      cancelLabel: t("common:actions.cancel"),
      confirmLabel: t("common:actions.delete"),
      description: t("delete.description", { count: links.length }),
      title: t("delete.title", { title: mediaTitleOf(item) }),
    });
    if (!agreed) {
      return;
    }
    const pruned = await run(async () => {
      await mutate((tx) => {
        deleteMedia(tx, item.id);
      });
      // Files stay while a (soft-deleted) row still needs them for undo.
      return await pruneOrphanMedia(services);
    });
    if (pruned === undefined) {
      return;
    }
    toast.success(
      t("common:feedback.deleted"),
      pruned > 0
        ? { description: t("delete.pruned", { count: pruned }) }
        : undefined
    );
    navigate({ view: "media" });
  };

  return (
    <article className="mx-auto flex max-w-3xl flex-col gap-6 px-4 py-4 md:px-6 md:py-5">
      <header className="flex flex-wrap items-start gap-2">
        <a
          aria-label={t("common:actions.back")}
          className="hover:bg-muted -ms-2 flex size-11 shrink-0 items-center justify-center rounded-md md:hidden"
          href="#/media"
        >
          <ArrowLeftIcon aria-hidden="true" className="size-5" />
        </a>
        <h2 className="min-w-0 flex-1 basis-40 text-lg font-semibold tracking-tight break-words">
          {mediaTitleOf(item)}
        </h2>
        <Button
          onClick={() => {
            void saveCopy();
          }}
        >
          <DownloadIcon aria-hidden="true" />
          <span className="hidden sm:inline">{t("actions.saveCopy")}</span>
          <span className="sr-only sm:hidden">{t("actions.saveCopy")}</span>
        </Button>
        <Button
          data-variant="destructive"
          onClick={() => {
            void remove();
          }}
        >
          <Trash2Icon aria-hidden="true" />
          <span className="hidden sm:inline">{t("common:actions.delete")}</span>
          <span className="sr-only sm:hidden">
            {t("common:actions.delete")}
          </span>
        </Button>
      </header>
      <Preview
        item={item}
        links={links}
        onSaveCopy={() => {
          void saveCopy();
        }}
      />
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
      <Section title={t("sections.details")}>
        <div className="border-border bg-elevated rounded-lg border p-4">
          <MediaForm item={item} key={`${item.id}:${item.updatedAt}`} />
        </div>
      </Section>
      <Section title={t("sections.file")}>
        <Facts item={item} />
      </Section>
    </article>
  );
};
