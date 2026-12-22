import { Button } from "@ui-sdk/react/button";
import type { MediaItem } from "@urahn/core";
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  ImagePlusIcon,
  ZoomInIcon,
  ZoomOutIcon,
} from "lucide-react";
import { useState } from "react";

import { FileDrop } from "../../components/file-drop";
import { IconButton } from "../../components/icon-button";
import { MorphLink } from "../../components/morph";
import { unlinkMedia } from "../../components/panels/link-media";
import { GoneRow, useGone } from "../../components/record-field";
import { useEditing } from "../../components/record-page";
import { useTranslation } from "../../i18n";
import { useSnapshot } from "../../state/app";
import { formatRoute, recordRoute } from "../../state/router";
import { kindOfItem } from "../media/logic";
import { MediaThumb, mediaTitleOf } from "../media/thumb";
import { useOriginal } from "../media/use-original";
import type { SourceScans } from "./use-source-scans";

/** The pane as the place a scan's own page opens from. */
const SCAN_SLOT = "scan";

/** The picture of one scan, to fit the pane or at twice that to read it. */
const ScanImage = ({ item }: { item: MediaItem }) => {
  const { t } = useTranslation("sources");
  const [close, setClose] = useState(false);
  const { original } = useOriginal(item, true);
  const source =
    original.status === "ready" ? original.url : item.thumbnailDataUrl;
  if (!source) {
    return (
      <div className="relative size-full">
        <MediaThumb caption={mediaTitleOf(item)} item={item} />
      </div>
    );
  }
  const Icon = close ? ZoomOutIcon : ZoomInIcon;
  return (
    <>
      <div
        className={`urahn-scroll absolute inset-0 ${close ? "" : "grid place-items-center"} p-4`}
        data-ring="inset"
      >
        <img
          alt={mediaTitleOf(item)}
          className={`border-border rounded-sm border shadow-sm ${close ? "w-[200%] max-w-none" : "max-h-full max-w-full object-contain"}`}
          src={source}
        />
      </div>
      <IconButton
        label={t(close ? "scan.fit" : "scan.closer")}
        aria-pressed={close}
        className="bg-elevated absolute end-3 top-3 shadow-sm"
        data-variant="outline"
        onClick={() => {
          setClose(!close);
        }}
      >
        <Icon aria-hidden="true" />
      </IconButton>
    </>
  );
};

const PANE = "relative min-h-0 flex-1";

/** The scans the draft takes off, each with its way back. */
const GoneScans = ({ sourceId }: { sourceId: string }) => {
  const { t } = useTranslation("sources");
  const snapshot = useSnapshot();
  const gone = useGone(
    "mediaLinks",
    (row) => row.targetKind === "source" && row.targetId === sourceId
  );
  return gone.length > 0 ? (
    <div className="flex shrink-0 flex-col px-3 pb-2">
      {gone.map(({ row, restore }) => {
        const item = snapshot.media.get(row.mediaId);
        return (
          <GoneRow as="div" key={row.id} restore={restore}>
            {item ? mediaTitleOf(item) : t("scan.label")}
          </GoneRow>
        );
      })}
    </div>
  ) : null;
};

const AddScan = ({ scans: { add, busy } }: { scans: SourceScans }) => {
  const { t } = useTranslation("sources");
  return (
    <Button
      data-variant="ghost"
      disabled={busy}
      onClick={() => {
        void add();
      }}
    >
      <ImagePlusIcon aria-hidden="true" />
      {t(busy ? "persons:panels.media.importing" : "scan.add")}
    </Button>
  );
};

interface SourceScanProps {
  sourceId: string;
  scans: SourceScans;
}

/**
 * A source without a scan has no pane for one: its text has the whole
 * page. While editing, this is where the first one is added or dropped.
 */
export const FirstScan = ({ sourceId, scans }: SourceScanProps) => {
  const { t } = useTranslation("sources");
  return (
    <section aria-label={t("scan.label")} className="flex flex-col gap-1 pt-3">
      <FileDrop
        className="border-border data-dragging:bg-accent-soft flex flex-wrap items-center gap-x-1 rounded-lg border border-dashed px-2 py-1.5"
        multiple
        onFiles={(files) => {
          void scans.drop(files);
        }}
      >
        <AddScan scans={scans} />
        <span className="text-muted-foreground text-sm pointer-coarse:hidden">
          {t("scan.drop")}
        </span>
      </FileDrop>
      <GoneScans sourceId={sourceId} />
    </section>
  );
};

/**
 * What a source is known by: its scans, large and one at a time, beside
 * the text. While editing they stay where they are, as the original to
 * type from; scans are added and taken off here as well.
 */
export const SourceScan = ({ sourceId, scans }: SourceScanProps) => {
  const { t } = useTranslation("sources");
  const editing = useEditing();
  const { shown, index, step, pane: paneRef } = scans;
  const total = scans.scans.length;
  if (!shown) {
    return null;
  }
  const pane =
    kindOfItem(shown.item) === "image" ? (
      <ScanImage item={shown.item} key={shown.item.id} />
    ) : (
      <MorphLink
        className="relative block size-full"
        id={shown.item.id}
        section="media"
        slot={SCAN_SLOT}
      >
        <MediaThumb caption={mediaTitleOf(shown.item)} item={shown.item} />
      </MorphLink>
    );
  const { link } = shown;

  return (
    <section
      aria-label={t("scan.label")}
      className="border-border bg-muted/40 absolute inset-0 flex flex-col xl:border-e"
      ref={paneRef}
    >
      {editing ? (
        // While editing, the pane itself takes scans dropped or pasted on it.
        <FileDrop
          className={`data-dragging:bg-accent-soft ${PANE}`}
          multiple
          onFiles={(files) => {
            void scans.drop(files);
          }}
        >
          {pane}
        </FileDrop>
      ) : (
        <div className={PANE}>{pane}</div>
      )}
      <div className="flex min-h-11 shrink-0 flex-wrap items-center gap-x-2 gap-y-1 px-3 py-1.5">
        {total > 1 ? (
          <span data-slot="button-group">
            <IconButton
              label={t("scan.previous")}
              disabled={index <= 0}
              onClick={() => {
                step(-1);
              }}
            >
              <ChevronLeftIcon aria-hidden="true" />
            </IconButton>
            <IconButton
              label={t("scan.next")}
              disabled={index >= total - 1}
              onClick={() => {
                step(1);
              }}
            >
              <ChevronRightIcon aria-hidden="true" />
            </IconButton>
          </span>
        ) : null}
        <a
          className="text-muted-foreground hover:text-foreground flex min-w-0 flex-1 items-baseline gap-2 text-sm"
          href={formatRoute(recordRoute("media", shown.item.id))}
        >
          {total > 1 ? (
            <span className="shrink-0 tabular-nums">
              {t("scan.position", { current: index + 1, total })}
            </span>
          ) : null}
          {/* Beside the buttons of the edit state a few letters are left. */}
          <span className={editing && total > 1 ? "sr-only" : "truncate"}>
            {mediaTitleOf(shown.item)}
          </span>
        </a>
        {editing && link ? (
          <Button
            data-variant="ghost"
            onClick={() => {
              void unlinkMedia(link);
            }}
          >
            {t("scan.remove")}
          </Button>
        ) : null}
        {editing ? <AddScan scans={scans} /> : null}
      </div>
      <GoneScans sourceId={sourceId} />
    </section>
  );
};
