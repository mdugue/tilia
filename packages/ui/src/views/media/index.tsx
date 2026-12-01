import { originalMedia } from "@tilia/core";
import type { MediaImport } from "@tilia/core";
import { Button } from "@ui-sdk/react/button";
import { toast } from "@ui-sdk/react/toast";
import { ImagesIcon, UploadIcon } from "lucide-react";
import { useDeferredValue, useMemo, useRef, useState } from "react";
import type { DragEvent } from "react";

import { PaneSwap } from "../../components/morph";
import { EmptyState, Page } from "../../components/page";
import { useTranslation } from "../../i18n";
import { run } from "../../lib/run";
import { useIsMobile } from "../../lib/use-media-query";
import {
  refresh,
  useOpenProject,
  usePlatform,
  useSnapshot,
  useTreeStore,
} from "../../state/app";
import { navigate, useRoute } from "../../state/router";
import { MediaDetail } from "./detail";
import { Gallery } from "./gallery";
import { importFiles, readDroppedFiles } from "./import";
import { EMPTY_MEDIA_FILTER, filterMedia } from "./logic";
import type { ImportSummary, MediaFilter } from "./logic";
import { notifyUnsupported, pickMediaFiles } from "./pick";
import { createPlaybackCopiesInBackground } from "./playback-copy";

const hasFiles = (event: DragEvent): boolean =>
  event.dataTransfer.types.includes("Files");

/** Drag-and-drop target state: counts nested enter/leave pairs. */
const useFileDrop = (onFiles: (files: File[]) => void) => {
  const depth = useRef(0);
  const [active, setActive] = useState(false);
  return {
    active,
    handlers: {
      onDragEnter: (event: DragEvent) => {
        if (hasFiles(event)) {
          depth.current += 1;
          setActive(true);
        }
      },
      onDragLeave: (event: DragEvent) => {
        if (hasFiles(event)) {
          depth.current = Math.max(0, depth.current - 1);
          setActive(depth.current > 0);
        }
      },
      onDragOver: (event: DragEvent) => {
        if (hasFiles(event)) {
          event.preventDefault();
        }
      },
      onDrop: (event: DragEvent) => {
        if (hasFiles(event)) {
          event.preventDefault();
          depth.current = 0;
          setActive(false);
          onFiles([...event.dataTransfer.files]);
        }
      },
    },
  };
};

/** Media catalogue: gallery, import by button or drop, and item details. */
export const MediaView = () => {
  const { t } = useTranslation("media");
  const route = useRoute();
  const snapshot = useSnapshot();
  const store = useTreeStore();
  const project = useOpenProject();
  const platform = usePlatform();
  const isMobile = useIsMobile();
  const [filter, setFilter] = useState<MediaFilter>(EMPTY_MEDIA_FILTER);
  const [busy, setBusy] = useState(false);
  const deferredFilter = useDeferredValue(filter);
  const items = useMemo(
    () => filterMedia(snapshot, deferredFilter),
    [snapshot, deferredFilter]
  );
  // Playback copies are stored as media rows but are not items to browse.
  const total = useMemo(
    () => originalMedia(snapshot.media.values()).length,
    [snapshot]
  );
  const selectedId = route.view === "media" ? (route.id ?? null) : null;
  const item = selectedId ? snapshot.media.get(selectedId) : undefined;

  const report = (summary: ImportSummary) => {
    const description = [
      summary.duplicates > 0
        ? t("import.duplicates", { count: summary.duplicates })
        : "",
      summary.failed > 0 ? t("import.failed", { count: summary.failed }) : "",
    ]
      .filter(Boolean)
      .join(" · ");
    const notify = summary.imported > 0 ? toast.success : toast.info;
    notify(
      t("import.imported", { count: summary.imported }),
      description ? { description } : undefined
    );
  };

  const importAll = async (
    load: () => Promise<{ files: MediaImport[]; unreadable?: number }>
  ) => {
    const services = {
      derivatives: platform.derivatives,
      files: project.media,
      store,
    };
    setBusy(true);
    const summary = await run(async () => {
      const { files, unreadable = 0 } = await load();
      if (files.length === 0 && unreadable === 0) {
        return null;
      }
      const result = await importFiles(services, files);
      await refresh();
      if (platform.kind === "desktop") {
        // The system converter makes HEVC playable in every engine.
        void createPlaybackCopiesInBackground(services, result.hevcIds);
      }
      return { ...result, failed: result.failed + unreadable };
    });
    setBusy(false);
    if (!summary) {
      return;
    }
    report(summary);
    if (summary.imported === 1 && summary.lastId) {
      navigate({ id: summary.lastId, view: "media" });
    }
  };

  const drop = useFileDrop((files) => {
    void importAll(async () => {
      const dropped = await readDroppedFiles(files);
      notifyUnsupported(dropped.unsupported);
      return dropped;
    });
  });

  const importButton = (
    <Button
      data-variant="solid"
      disabled={busy}
      onClick={() => {
        void importAll(async () => ({
          files: await pickMediaFiles(platform.files),
        }));
      }}
    >
      <UploadIcon aria-hidden="true" />
      {busy ? t("import.busy") : t("import.action")}
    </Button>
  );

  const showGallery = !(isMobile && item);
  const showDetail = item !== undefined || (!isMobile && selectedId !== null);

  return (
    <Page
      actions={importButton}
      subtitle={t("count", { count: total })}
      title={t("title")}
      variant="flush"
    >
      <div className="absolute inset-0 flex" {...drop.handlers}>
        {showGallery ? (
          <div
            className={`flex min-w-0 flex-col ${showDetail ? "border-border w-88 shrink-0 border-e" : "flex-1"}`}
          >
            <Gallery
              filter={filter}
              importAction={importButton}
              items={items}
              onFilterChange={(changes) => {
                setFilter((current) => ({ ...current, ...changes }));
              }}
              selectedId={item?.id ?? null}
              total={total}
            />
          </div>
        ) : null}
        {showDetail ? (
          <PaneSwap key={item?.id ?? "none"}>
            <div className="tilia-scroll min-w-0 flex-1">
              {item ? (
                <MediaDetail item={item} />
              ) : (
                <EmptyState
                  icon={<ImagesIcon />}
                  title={t("common:errors.notFound")}
                />
              )}
            </div>
          </PaneSwap>
        ) : null}
        {drop.active ? (
          <div className="bg-background/85 border-primary text-primary pointer-events-none absolute inset-2 z-20 flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed text-sm font-medium">
            <UploadIcon aria-hidden="true" className="size-8" />
            {t("import.dropHint")}
          </div>
        ) : null}
      </div>
    </Page>
  );
};
