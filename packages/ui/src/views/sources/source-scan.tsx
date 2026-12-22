import { Button } from "@ui-sdk/react/button";
import { targetKey } from "@urahn/core";
import type { MediaItem, MediaLink, Source } from "@urahn/core";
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
import { unlinkMedia, useLinkMedia } from "../../components/panels/link-media";
import { GoneRow, useGone } from "../../components/record-field";
import { useEditing } from "../../components/record-page";
import { useTranslation } from "../../i18n";
import { useSnapshot } from "../../state/app";
import { formatRoute, recordRoute } from "../../state/router";
import { kindOfItem } from "../media/logic";
import { MediaThumb, mediaTitleOf } from "../media/thumb";
import { useOriginal } from "../media/use-original";
import { archiveOf } from "./grouping";

/** The pane as the place a scan's own page opens from. */
const SCAN_SLOT = "scan";

interface Scan {
  link: MediaLink;
  item: MediaItem;
}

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

/** Without a scan the source is shown as what it is: a set card. */
const SourceCard = ({ source }: { source: Source }) => {
  const { t } = useTranslation("sources");
  const snapshot = useSnapshot();
  const repository = archiveOf(snapshot, source);
  const lines = [
    source.author,
    source.publication,
    [repository?.name, source.callNumber].filter(Boolean).join(", "),
  ].filter(Boolean);
  return (
    <div className="grid size-full place-items-center p-6">
      <div className="border-border bg-elevated flex aspect-[3/2] w-full max-w-md flex-col justify-between rounded-xl border p-7 shadow-sm">
        <p className="text-muted-foreground m-0 text-sm">
          {t(`domain:sourceType.${source.type}`)}
        </p>
        <p className="font-display m-0 text-2xl leading-tight font-semibold tracking-tight text-balance break-words">
          {source.title}
        </p>
        <p className="text-muted-foreground m-0 text-sm whitespace-pre-line">
          {lines.join("\n")}
        </p>
      </div>
    </div>
  );
};

const PANE = "relative min-h-0 flex-1";

/**
 * What a source is known by: its scans, large and one at a time, beside
 * the text. While editing they stay where they are, as the original to
 * type from; scans are added and taken off here as well.
 */
export const SourceScan = ({ source }: { source: Source }) => {
  const { t } = useTranslation("sources");
  const editing = useEditing();
  const snapshot = useSnapshot();
  const target = { id: source.id, kind: "source" } as const;
  const { add, busy, drop } = useLinkMedia(target);
  const [chosen, setChosen] = useState<string | null>(null);
  const scans: Scan[] = (
    snapshot.mediaLinksByTarget.get(targetKey("source", source.id)) ?? []
  ).flatMap((link) => {
    const item = snapshot.media.get(link.mediaId);
    return item ? [{ item, link }] : [];
  });
  const gone = useGone(
    "mediaLinks",
    (row) => row.targetKind === "source" && row.targetId === source.id
  );
  const shown = scans.find((scan) => scan.item.id === chosen) ?? scans[0];
  const index = shown ? scans.indexOf(shown) : 0;
  const go = (step: number) => {
    setChosen(scans[index + step]?.item.id ?? null);
  };
  // The first new scan is shown, picked or dropped.
  const showFirst = async (adding: Promise<string[]>) => {
    const [first] = await adding;
    if (first) {
      setChosen(first);
    }
  };
  let pane = <SourceCard source={source} />;
  if (shown && kindOfItem(shown.item) === "image") {
    pane = <ScanImage item={shown.item} key={shown.item.id} />;
  } else if (shown) {
    pane = (
      <MorphLink
        className="relative block size-full"
        id={shown.item.id}
        section="media"
        slot={SCAN_SLOT}
      >
        <MediaThumb caption={mediaTitleOf(shown.item)} item={shown.item} />
      </MorphLink>
    );
  }

  return (
    <section
      aria-label={t("scan.label")}
      className="border-border absolute inset-0 flex flex-col xl:border-e"
    >
      {editing ? (
        // While editing, the pane itself takes scans dropped or pasted on it.
        <FileDrop
          className={`data-dragging:bg-accent-soft ${PANE}`}
          multiple
          onFiles={(files) => {
            // One import at a time, as with the button: a second one would
            // not see the links the first is still making.
            if (!busy) {
              void showFirst(drop(files));
            }
          }}
        >
          {pane}
        </FileDrop>
      ) : (
        <div className={PANE}>{pane}</div>
      )}
      {scans.length > 0 || editing ? (
        <div className="flex min-h-11 shrink-0 flex-wrap items-center gap-x-2 gap-y-1 px-3 py-1.5">
          {scans.length > 1 ? (
            <span data-slot="button-group">
              <IconButton
                label={t("scan.previous")}
                disabled={index <= 0}
                onClick={() => {
                  go(-1);
                }}
              >
                <ChevronLeftIcon aria-hidden="true" />
              </IconButton>
              <IconButton
                label={t("scan.next")}
                disabled={index >= scans.length - 1}
                onClick={() => {
                  go(1);
                }}
              >
                <ChevronRightIcon aria-hidden="true" />
              </IconButton>
            </span>
          ) : null}
          {shown ? (
            <a
              className="text-muted-foreground hover:text-foreground flex min-w-0 flex-1 items-baseline gap-2 text-sm"
              href={formatRoute(recordRoute("media", shown.item.id))}
            >
              {scans.length > 1 ? (
                <span className="shrink-0 tabular-nums">
                  {t("scan.position", {
                    current: index + 1,
                    total: scans.length,
                  })}
                </span>
              ) : null}
              {/* Beside the buttons of the edit state a few letters are left. */}
              <span
                className={editing && scans.length > 1 ? "sr-only" : "truncate"}
              >
                {mediaTitleOf(shown.item)}
              </span>
            </a>
          ) : (
            <span className="flex-1" />
          )}
          {editing && shown ? (
            <Button
              data-variant="ghost"
              onClick={() => {
                void unlinkMedia(shown.link);
              }}
            >
              {t("scan.remove")}
            </Button>
          ) : null}
          {editing ? (
            <Button
              data-variant="ghost"
              disabled={busy}
              onClick={() => {
                void showFirst(add());
              }}
            >
              <ImagePlusIcon aria-hidden="true" />
              {t(busy ? "persons:panels.media.importing" : "scan.add")}
            </Button>
          ) : null}
        </div>
      ) : null}
      {gone.length > 0 ? (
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
      ) : null}
    </section>
  );
};
