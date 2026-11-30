import {
  importMedia,
  linkMedia,
  mediaLinks,
  mimeTypeOf,
  targetKey,
  updatePerson,
} from "@tilia/core";
import type { MediaItem, MediaLink, PickedFile } from "@tilia/core";
import { Button } from "@ui-sdk/react/button";
import {
  Menu,
  MenuContent,
  MenuItem,
  MenuSeparator,
  MenuTrigger,
} from "@ui-sdk/react/menu";
import {
  EllipsisIcon,
  ExternalLinkIcon,
  FileTextIcon,
  ImagePlusIcon,
  StarIcon,
  StarOffIcon,
  UnlinkIcon,
} from "lucide-react";
import { useState } from "react";

import { useTranslation } from "../../i18n";
import { run } from "../../lib/run";
import {
  mutate,
  useOpenProject,
  usePlatform,
  useSnapshot,
  useTreeStore,
} from "../../state/app";
import { navigate } from "../../state/router";
import type { Target } from "./target-label";

const MEDIA_EXTENSIONS = [
  "jpg",
  "jpeg",
  "png",
  "webp",
  "gif",
  "avif",
  "heic",
  "tif",
  "tiff",
  "bmp",
  "svg",
  "pdf",
  "txt",
  "mp3",
  "m4a",
  "wav",
  "mp4",
  "mov",
] as const;

const isImage = (mimeType: string): boolean => mimeType.startsWith("image/");

interface ThumbProps {
  item: MediaItem;
  link: MediaLink;
  /** `undefined` when the target cannot have a portrait. */
  isPortrait: boolean | undefined;
  onPortrait: (mediaId: string | null) => void;
  onUnlink: (link: MediaLink) => void;
}

const Thumb = ({
  item,
  link,
  isPortrait,
  onPortrait,
  onUnlink,
}: ThumbProps) => {
  const { t } = useTranslation("persons");
  const title = item.title ?? item.originalName ?? t("panels.media.untitled");
  const open = () => {
    navigate({ id: item.id, view: "media" });
  };
  const canBePortrait = isPortrait !== undefined && isImage(item.mimeType);
  return (
    <li className="border-border bg-elevated relative aspect-square overflow-hidden rounded-lg border">
      <button
        aria-label={t("panels.media.open", { title })}
        className="hover:bg-muted flex size-full flex-col items-center justify-center gap-1"
        onClick={open}
        title={title}
        type="button"
      >
        {item.thumbnailDataUrl ? (
          <img
            alt=""
            className="size-full object-cover"
            height={item.height ?? undefined}
            src={item.thumbnailDataUrl}
            width={item.width ?? undefined}
          />
        ) : (
          <>
            <FileTextIcon
              aria-hidden="true"
              className="text-muted-foreground size-6"
            />
            <span className="text-muted-foreground line-clamp-2 px-1 text-center text-[0.6875rem] break-all">
              {title}
            </span>
          </>
        )}
      </button>
      {isPortrait ? (
        <span className="bg-background/85 text-primary absolute start-1 top-1 rounded-full p-1">
          <StarIcon aria-hidden="true" className="size-3 fill-current" />
          <span className="sr-only">{t("panels.media.isPortrait")}</span>
        </span>
      ) : null}
      <Menu>
        <MenuTrigger
          aria-label={t("panels.media.actions", { title })}
          className="bg-background/85 absolute end-1 top-1 size-7 p-0"
          data-variant="ghost"
        >
          <EllipsisIcon aria-hidden="true" />
        </MenuTrigger>
        <MenuContent>
          <MenuItem onSelect={open} value="open">
            <ExternalLinkIcon aria-hidden="true" />
            {t("common:actions.open")}
          </MenuItem>
          {canBePortrait ? (
            <MenuItem
              onSelect={() => {
                onPortrait(isPortrait ? null : item.id);
              }}
              value="portrait"
            >
              {isPortrait ? (
                <StarOffIcon aria-hidden="true" />
              ) : (
                <StarIcon aria-hidden="true" />
              )}
              {t(
                isPortrait
                  ? "panels.media.unsetPortrait"
                  : "panels.media.setPortrait"
              )}
            </MenuItem>
          ) : null}
          <MenuSeparator />
          <MenuItem
            onSelect={() => {
              onUnlink(link);
            }}
            value="unlink"
          >
            <UnlinkIcon aria-hidden="true" />
            {t("panels.media.unlink")}
          </MenuItem>
        </MenuContent>
      </Menu>
    </li>
  );
};

interface MediaStripProps {
  target: Target;
}

/**
 * Thumbnails of the media linked to one record. Files are imported into
 * the project and linked; for persons one image can be the portrait.
 */
export const MediaStrip = ({ target }: MediaStripProps) => {
  const { t } = useTranslation("persons");
  const snapshot = useSnapshot();
  const platform = usePlatform();
  const project = useOpenProject();
  const store = useTreeStore();
  const [busy, setBusy] = useState(false);
  const links =
    snapshot.mediaLinksByTarget.get(targetKey(target.kind, target.id)) ?? [];
  const person =
    target.kind === "person" ? snapshot.persons.get(target.id) : undefined;

  const importFiles = async (files: readonly PickedFile[]) => {
    const services = {
      derivatives: platform.derivatives,
      files: project.media,
      store,
    };
    const linked = new Set(links.map((link) => link.mediaId));
    const added: { mediaId: string; image: boolean }[] = [];
    for (const file of files) {
      const { mediaId } = await importMedia(services, file);
      if (!linked.has(mediaId)) {
        linked.add(mediaId);
        added.push({ image: isImage(mimeTypeOf(file.name)), mediaId });
      }
    }
    await mutate((tx) => {
      for (const [index, entry] of added.entries()) {
        linkMedia(
          tx,
          entry.mediaId,
          { id: target.id, kind: target.kind },
          { sortOrder: links.length + index }
        );
      }
      const portrait = added.find((entry) => entry.image);
      if (person && !person.primaryMediaId && portrait) {
        updatePerson(tx, person.id, { primaryMediaId: portrait.mediaId });
      }
    });
  };

  const add = async () => {
    const files = await platform.files.pickFile({
      extensions: MEDIA_EXTENSIONS,
      multiple: true,
    });
    if (files.length === 0) {
      return;
    }
    setBusy(true);
    await run(async () => {
      await importFiles(files);
    });
    setBusy(false);
  };

  const setPortrait = async (mediaId: string | null) => {
    if (person) {
      await run(async () => {
        await mutate((tx) => {
          updatePerson(tx, person.id, { primaryMediaId: mediaId });
        });
      });
    }
  };

  const unlink = async (link: MediaLink) => {
    await run(async () => {
      await mutate((tx) => {
        tx.remove(mediaLinks, link.id);
        if (person?.primaryMediaId === link.mediaId) {
          updatePerson(tx, person.id, { primaryMediaId: null });
        }
      });
    });
  };

  return (
    <div className="flex flex-col gap-1.5">
      {links.length === 0 ? (
        <p className="text-muted-foreground text-xs">
          {t("panels.media.empty")}
        </p>
      ) : (
        <ul className="grid grid-cols-[repeat(auto-fill,minmax(5.5rem,1fr))] gap-1.5">
          {links.map((link) => {
            const item = snapshot.media.get(link.mediaId);
            return item ? (
              <Thumb
                isPortrait={
                  person ? person.primaryMediaId === item.id : undefined
                }
                item={item}
                key={link.id}
                link={link}
                onPortrait={(mediaId) => {
                  void setPortrait(mediaId);
                }}
                onUnlink={(entry) => {
                  void unlink(entry);
                }}
              />
            ) : null;
          })}
        </ul>
      )}
      <div>
        <Button
          data-variant="ghost"
          disabled={busy}
          onClick={() => {
            void add();
          }}
        >
          <ImagePlusIcon aria-hidden="true" />
          {t(busy ? "panels.media.importing" : "panels.media.add")}
        </Button>
      </div>
    </div>
  );
};
