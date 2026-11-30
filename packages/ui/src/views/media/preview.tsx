import { readMedia } from "@tilia/core";
import type { MediaItem, MediaLink } from "@tilia/core";
import { useEffect, useState } from "react";

import { useTranslation } from "../../i18n";
import { useOpenProject, useSnapshot, useTreeStore } from "../../state/app";
import { useRecordWording } from "../sources/record-link";
import { describeRecord } from "../sources/record-ref";
import { MediaIcon, mediaTitleOf } from "./gallery";
import { cropToPercent, isImage } from "./logic";

type Loaded =
  | { status: "loading" }
  | { status: "ready"; url: string }
  | { status: "missing" };

/**
 * Loads the original file as a Blob URL on demand and revokes it when the
 * item changes or the component unmounts. Only images are loaded.
 */
const useOriginalUrl = (item: MediaItem): Loaded => {
  const store = useTreeStore();
  const project = useOpenProject();
  const [loaded, setLoaded] = useState<Loaded>({ status: "loading" });
  const wanted = isImage(item.mimeType);

  useEffect(() => {
    let cancelled = false;
    let url: string | null = null;
    const load = async () => {
      if (!wanted) {
        return;
      }
      const file = await readMedia({ files: project.media, store }, item.id);
      if (cancelled) {
        return;
      }
      if (!file) {
        setLoaded({ status: "missing" });
        return;
      }
      url = URL.createObjectURL(
        new Blob([new Uint8Array(file.bytes)], { type: file.mimeType })
      );
      setLoaded({ status: "ready", url });
    };
    const fail = () => {
      if (!cancelled) {
        setLoaded({ status: "missing" });
      }
    };
    void load().catch(fail);
    return () => {
      cancelled = true;
      if (url) {
        URL.revokeObjectURL(url);
      }
    };
  }, [wanted, store, project, item.id]);

  return loaded;
};

const Region = ({ link }: { link: MediaLink }) => {
  const snapshot = useSnapshot();
  const wording = useRecordWording();
  if (!link.cropRect) {
    return null;
  }
  const rect = cropToPercent(link.cropRect);
  const { label } = describeRecord(
    snapshot,
    { id: link.targetId, kind: link.targetKind },
    wording
  );
  return (
    <div
      className="border-primary pointer-events-none absolute rounded-sm border-2 shadow-[0_0_0_1px_var(--ui-background)]"
      style={{
        height: `${rect.height}%`,
        left: `${rect.x}%`,
        top: `${rect.y}%`,
        width: `${rect.width}%`,
      }}
    >
      <span className="bg-primary text-primary-foreground absolute start-0 top-0 max-w-full truncate rounded-br-sm px-1 text-xs leading-5 whitespace-nowrap">
        {label}
      </span>
    </div>
  );
};

interface PreviewProps {
  item: MediaItem;
  links: readonly MediaLink[];
}

/** Large preview with the linked image regions drawn on top. */
export const Preview = ({ item, links }: PreviewProps) => {
  const { t } = useTranslation("media");
  const loaded = useOriginalUrl(item);
  const source = loaded.status === "ready" ? loaded.url : item.thumbnailDataUrl;

  if (!(isImage(item.mimeType) && source)) {
    return (
      <div className="border-border bg-muted text-muted-foreground flex flex-col items-center gap-2 rounded-lg border px-4 py-10 text-center text-sm">
        <MediaIcon className="size-10" mimeType={item.mimeType} />
        <span>
          {loaded.status === "missing" && isImage(item.mimeType)
            ? t("preview.missing")
            : t("preview.unavailable", {
                type: item.fileExtension.toUpperCase(),
              })}
        </span>
      </div>
    );
  }

  return (
    <figure className="m-0 flex flex-col items-center gap-2">
      <div className="relative inline-block max-w-full">
        <img
          alt={mediaTitleOf(item)}
          className="border-border block max-h-[70dvh] max-w-full rounded-lg border object-contain"
          height={item.height ?? undefined}
          src={source}
          width={item.width ?? undefined}
        />
        {links.map((link) => (
          <Region key={link.id} link={link} />
        ))}
      </div>
      {loaded.status === "ready" ? null : (
        <figcaption className="text-muted-foreground text-xs">
          {loaded.status === "missing"
            ? t("preview.missing")
            : t("preview.loading")}
        </figcaption>
      )}
    </figure>
  );
};
