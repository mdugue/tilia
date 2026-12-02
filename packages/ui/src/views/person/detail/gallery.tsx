import {
  MediaTiles,
  personMedia,
} from "../../../components/panels/media-gallery";
import { useTranslation } from "../../../i18n";
import { useSnapshot } from "../../../state/app";

/**
 * The person's pictures and documents as a strip of large thumbnails, the
 * portrait first. Each one opens in the media view.
 */
export const MediaGallery = ({ personId }: { personId: string }) => {
  const { t } = useTranslation("persons");
  const items = personMedia(useSnapshot(), personId);
  if (items.length === 0) {
    return (
      <p className="text-muted-foreground text-sm">{t("detail.empty.media")}</p>
    );
  }
  return <MediaTiles items={items} />;
};
