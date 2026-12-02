import { mediaLinks, targetKey } from "@tilia/core";
import type { MediaItem, MediaLink } from "@tilia/core";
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
  ImagePlusIcon,
  UnlinkIcon,
} from "lucide-react";

import { useTranslation } from "../../i18n";
import { change } from "../../lib/run";
import { useSnapshot, useStoredSnapshot } from "../../state/app";
import { navigate } from "../../state/router";
import { MediaThumb } from "../../views/media/thumb";
import { GoneRow, useGone } from "../record-field";
import { useLinkMedia } from "./link-media";
import type { Target } from "./target-label";

interface ThumbProps {
  item: MediaItem;
  link: MediaLink;
  onUnlink: (link: MediaLink) => void;
}

const Thumb = ({ item, link, onUnlink }: ThumbProps) => {
  const { t } = useTranslation("persons");
  const title = item.title ?? item.originalName ?? t("panels.media.untitled");
  const open = () => {
    navigate({ id: item.id, view: "media" });
  };
  return (
    <li
      className="border-border bg-elevated relative aspect-square overflow-hidden rounded-lg border"
      data-ring="inset"
    >
      <button
        aria-label={t("panels.media.open", { title })}
        className="hover:bg-muted relative flex size-full flex-col items-center justify-center gap-1"
        onClick={open}
        title={title}
        type="button"
      >
        <MediaThumb
          caption={item.thumbnailDataUrl ? undefined : title}
          iconClassName="size-6"
          item={item}
        />
      </button>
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
            {t("common:actions.view")}
          </MenuItem>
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

const unlink = (link: MediaLink): void => {
  void change((tx) => {
    tx.remove(mediaLinks, link.id);
  });
};

interface MediaStripProps {
  target: Target;
}

/**
 * Thumbnails of the media linked to one record, while its page is edited:
 * files are taken into the project and linked, a link can be taken off
 * and, until the page saves, brought back.
 */
export const MediaStrip = ({ target }: MediaStripProps) => {
  const { t } = useTranslation("persons");
  const snapshot = useSnapshot();
  const stored = useStoredSnapshot();
  const { add, busy } = useLinkMedia(target);
  const links =
    snapshot.mediaLinksByTarget.get(targetKey(target.kind, target.id)) ?? [];
  const gone = useGone(
    "mediaLinks",
    (row) => row.targetKind === target.kind && row.targetId === target.id
  );

  return (
    <div className="flex flex-col gap-1.5">
      {links.length === 0 && gone.length === 0 ? (
        <p className="text-muted-foreground text-xs">
          {t("panels.media.empty")}
        </p>
      ) : (
        <ul className="grid grid-cols-[repeat(auto-fill,minmax(5.5rem,1fr))] gap-1.5">
          {links.map((link) => {
            const item = snapshot.media.get(link.mediaId);
            return item ? (
              <Thumb item={item} key={link.id} link={link} onUnlink={unlink} />
            ) : null;
          })}
        </ul>
      )}
      {gone.length > 0 ? (
        <ul className="flex flex-col">
          {gone.map(({ row, restore }) => {
            const item = stored.media.get(row.mediaId);
            return (
              <GoneRow key={row.id} restore={restore}>
                {item?.title ??
                  item?.originalName ??
                  t("panels.media.untitled")}
              </GoneRow>
            );
          })}
        </ul>
      ) : null}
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
