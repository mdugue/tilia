import { useMemo } from "react";

import {
  linkedMedia,
  MediaTiles,
} from "../../../components/panels/media-gallery";
import { useTranslation } from "../../../i18n";
import { useSnapshot } from "../../../state/app";

/**
 * The person's pictures and documents as a strip of large thumbnails, the
 * portrait first. Each one opens in the media view.
 */
export const MediaGallery = ({ personId }: { personId: string }) => {
  const { t } = useTranslation("persons");
  const snapshot = useSnapshot();
  const items = useMemo(() => {
    const portraitId = snapshot.persons.get(personId)?.primaryMediaId;
    const found = linkedMedia(snapshot, { id: personId, kind: "person" });
    return [
      ...found.filter((item) => item.id === portraitId),
      ...found.filter((item) => item.id !== portraitId),
    ];
  }, [snapshot, personId]);
  if (items.length === 0) {
    return (
      <p className="text-muted-foreground text-sm">{t("detail.empty.media")}</p>
    );
  }
  return <MediaTiles items={items} />;
};
