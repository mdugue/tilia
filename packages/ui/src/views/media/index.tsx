import { Button } from "@ui-sdk/react/button";
import { toast } from "@ui-sdk/react/toast";
import { countMissingMedia, originalMedia } from "@urahn/core";
import type { MediaImport } from "@urahn/core";
import { ImagesIcon, UploadIcon } from "lucide-react";
import { useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import type { DragEvent } from "react";

import { Page } from "../../components/page";
import { RecordMissing, useRecordRoute } from "../../components/record-page";
import { useTranslation } from "../../i18n";
import { run } from "../../lib/run";
import { useRegisterSearch } from "../../lib/use-register-search";
import {
  refresh,
  useOpenProject,
  usePlatform,
  useSnapshot,
  useTreeStore,
} from "../../state/app";
import { rememberOrder } from "../../state/lists";
import { navigate } from "../../state/router";
import { Gallery } from "./gallery";
import { importFiles, readDroppedFiles } from "./import";
import { useMediaList } from "./list-state";
import { filterMedia } from "./logic";
import type { ImportSummary } from "./logic";
import { MediaRecord } from "./media-record";
import { notifyUnsupported, pickMediaFiles } from "./pick";
import { createPlaybackCopiesInBackground } from "./playback-copy";
import { buildMediaSearchIndex } from "./search";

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

/** The register: gallery in the full width, import by button or drop. */
const MediaRegister = () => {
  const { t } = useTranslation("media");
  const snapshot = useSnapshot();
  const store = useTreeStore();
  const project = useOpenProject();
  const platform = usePlatform();
  const filter = useMediaList();
  const [busy, setBusy] = useState(false);
  const deferredFilter = useDeferredValue(filter);
  const search = useRegisterSearch(
    snapshot,
    deferredFilter.query,
    buildMediaSearchIndex
  );
  const items = useMemo(
    () => filterMedia(snapshot, deferredFilter, search),
    [snapshot, deferredFilter, search]
  );
  // Playback copies are stored as media rows but are not items to browse.
  const total = useMemo(
    () => originalMedia(snapshot.media.values()).length,
    [snapshot]
  );
  const missing = useMemo(
    () => countMissingMedia(snapshot.media.values()),
    [snapshot]
  );
  useEffect(() => {
    rememberOrder(
      "media",
      items.map((item) => item.id)
    );
  }, [items]);

  const report = (summary: ImportSummary) => {
    const supplied =
      summary.supplied > 0
        ? t("import.supplied", { count: summary.supplied })
        : "";
    // Files that only filled waiting items are named by what they did.
    const onlySupplied = supplied !== "" && summary.imported === 0;
    const description = [
      onlySupplied ? "" : supplied,
      summary.duplicates > 0
        ? t("import.duplicates", { count: summary.duplicates })
        : "",
      summary.failed > 0 ? t("import.failed", { count: summary.failed }) : "",
    ]
      .filter(Boolean)
      .join(" · ");
    const added = summary.imported + summary.supplied;
    const notify = added > 0 ? toast.success : toast.info;
    const title = onlySupplied
      ? supplied
      : t("import.imported", { count: summary.imported });
    notify(title, description ? { description } : undefined);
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

  return (
    <Page
      actions={importButton}
      subtitle={t("count", { count: total })}
      title={t("title")}
      variant="flush"
    >
      <div className="absolute inset-0 flex flex-col" {...drop.handlers}>
        <Gallery
          filter={filter}
          importAction={importButton}
          items={items}
          missing={missing}
          search={search}
          onFilterChange={(changes) => {
            useMediaList.setState(changes);
          }}
          total={total}
        />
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

/** Media: the gallery, one item for reading, and its edit page. */
export const MediaView = () => {
  const snapshot = useSnapshot();
  const open = useRecordRoute("media");
  if (!open) {
    return <MediaRegister />;
  }
  const item = snapshot.media.get(open.id);
  if (!item) {
    return <RecordMissing icon={<ImagesIcon />} section="media" />;
  }
  return <MediaRecord editing={open.edit} item={item} key={item.id} />;
};
