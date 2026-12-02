import { mediaLinks, targetKey } from "@tilia/core";
import type { MediaLink } from "@tilia/core";
import { Button } from "@ui-sdk/react/button";
import { Undo2Icon, XIcon } from "lucide-react";

import { useTranslation } from "../../i18n";
import { change } from "../../lib/run";
import { useSnapshot, useStoredSnapshot } from "../../state/app";
import { useGone } from "../record-field";
import { useLinkMedia } from "./link-media";
import { MediaAdd, MediaRail, MediaTile } from "./media-gallery";
import type { Target } from "./target-label";

const unlink = (link: MediaLink): void => {
  void change((tx) => {
    tx.remove(mediaLinks, link.id);
  });
};

interface MediaStripProps {
  target: Target;
}

/**
 * The media linked to one record while its page is edited: the tiles the
 * page is read with. A link can be taken off, and its tile stays, stepped
 * back, until the page saves; files are taken into the project and linked
 * in the empty tile at the end.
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
    <MediaRail>
      {links.map((link) => {
        const item = snapshot.media.get(link.mediaId);
        const title =
          item?.title ?? item?.originalName ?? t("panels.media.untitled");
        return item ? (
          <MediaTile
            controls={
              <Button
                aria-label={t("edit.media.remove", { title })}
                data-variant="ghost"
                onClick={() => {
                  unlink(link);
                }}
              >
                <XIcon aria-hidden="true" />
              </Button>
            }
            item={item}
            key={link.id}
          />
        ) : null;
      })}
      {gone.map(({ row, restore }) => {
        const item = stored.media.get(row.mediaId);
        const title =
          item?.title ?? item?.originalName ?? t("panels.media.untitled");
        return item ? (
          <MediaTile
            below={
              <span className="text-muted-foreground block text-xs">
                {t("edit.media.staged")}
              </span>
            }
            controls={
              <Button
                aria-label={t("edit.media.restore", { title })}
                data-variant="ghost"
                onClick={restore}
              >
                <Undo2Icon aria-hidden="true" />
              </Button>
            }
            gone
            item={item}
            key={row.id}
          />
        ) : null;
      })}
      <MediaAdd
        alone={links.length === 0 && gone.length === 0}
        busy={busy}
        onPick={() => {
          void add();
        }}
      />
    </MediaRail>
  );
};
