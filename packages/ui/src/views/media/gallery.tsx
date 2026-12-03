import type { MediaItem } from "@tilia/core";
import {
  SegmentedControl,
  SegmentedControlIndicator,
  SegmentedControlItem,
} from "@ui-sdk/react/segmented-control";
import { ImagesIcon } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";

import { openContextMenu } from "../../components/context-menu";
import { FilterSelect, SearchField } from "../../components/data-table/toolbar";
import { VirtualList } from "../../components/data-table/virtual-list";
import { Highlight, SearchHighlight } from "../../components/highlight";
import { markRegister, Morph, registerMorph } from "../../components/morph";
import { EmptyState } from "../../components/page";
import { recordMenuActions } from "../../components/record-actions";
import { useTranslation } from "../../i18n";
import { useLabels } from "../../lib/labels";
import { chunk, columnsFor, KIND_FILTERS, kindOfItem } from "./logic";
import type { KindFilter, LinkFilter, MediaFilter } from "./logic";
import { MediaThumb, mediaTitleOf } from "./thumb";

const MIN_TILE_WIDTH = 150;
const CAPTION_HEIGHT = 48;
const GAP = 12;
const SIDE_PADDING = 16;
const LINK_FILTERS: readonly LinkFilter[] = ["all", "linked", "unlinked"];

const isKindFilter = (value: string | null): value is KindFilter =>
  KIND_FILTERS.some((kind) => kind === value);

/*
 * The width the gallery last had. Coming back from a medium, the tiles are
 * laid out with it in the first render, so the medium can close into its
 * tile; a window that changed meanwhile is measured right after.
 */
let lastWidth = 0;

/** Observed pixel width of an element; the last known one until measured. */
const useElementWidth = () => {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(lastWidth);
  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => {
      if (entry) {
        lastWidth = Math.floor(entry.contentRect.width);
        setWidth(lastWidth);
      }
    });
    if (ref.current) {
      observer.observe(ref.current);
    }
    return () => {
      observer.disconnect();
    };
  }, []);
  return { ref, width };
};

const Tile = ({ item }: { item: MediaItem }) => {
  const labels = useLabels();
  const title = mediaTitleOf(item);
  // Images speak for themselves; everything else names its file type.
  const fallbackCaption =
    kindOfItem(item) === "image" ? "" : item.fileExtension.toUpperCase();
  return (
    <Morph at={registerMorph("media", item.id)} part="surface">
      <a
        className="group flex min-w-0 flex-col gap-1.5 rounded-lg no-underline"
        href={`#/media/${encodeURIComponent(item.id)}`}
        onClick={() => {
          markRegister("media", item.id);
        }}
        onContextMenu={(event) => {
          openContextMenu(recordMenuActions("media", item.id), event);
        }}
      >
        <span className="border-border bg-muted group-hover:border-input relative flex aspect-square items-center justify-center overflow-hidden rounded-lg border">
          <MediaThumb item={item} />
        </span>
        <span className="flex min-w-0 flex-col px-0.5">
          <Morph at={registerMorph("media", item.id)} part="title">
            <span className="truncate text-xs font-medium">
              <Highlight text={title} />
            </span>
          </Morph>
          <span className="text-muted-foreground truncate text-xs tabular-nums">
            {labels.date(item.dateValue, "short") || fallbackCaption}
          </span>
        </span>
      </a>
    </Morph>
  );
};

interface GalleryGridProps {
  items: readonly MediaItem[];
}

const rowKey = (row: readonly MediaItem[]): string => row[0]?.id ?? "";

const GalleryGrid = ({ items }: GalleryGridProps) => {
  const { t } = useTranslation("media");
  const { ref, width } = useElementWidth();
  const inner = Math.max(0, width - SIDE_PADDING * 2);
  const columns = columnsFor(inner, MIN_TILE_WIDTH);
  const tile = (inner - GAP * (columns - 1)) / columns;
  const rows = useMemo(() => chunk(items, columns), [items, columns]);
  return (
    <div className="h-full pt-3" ref={ref}>
      {width > 0 ? (
        <VirtualList
          itemHeight={Math.ceil(tile + CAPTION_HEIGHT + GAP)}
          itemKey={rowKey}
          items={rows}
          label={t("gallery.label")}
          renderItem={(row) => (
            <div
              className="grid px-4"
              style={{
                gap: GAP,
                gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
              }}
            >
              {row.map((item) => (
                <Tile item={item} key={item.id} />
              ))}
            </div>
          )}
        />
      ) : null}
    </div>
  );
};

interface GalleryProps {
  items: readonly MediaItem[];
  total: number;
  filter: MediaFilter;
  onFilterChange: (changes: Partial<MediaFilter>) => void;
  /** Shown in the empty state of a project without media. */
  importAction: ReactNode;
}

/** Thumbnail grid with search and filters; tiles link to the item's page. */
export const Gallery = ({
  items,
  total,
  filter,
  onFilterChange,
  importAction,
}: GalleryProps) => {
  const { t } = useTranslation("media");
  let body = <GalleryGrid items={items} />;
  if (total === 0) {
    body = (
      <EmptyState
        action={importAction}
        description={t("empty.description")}
        icon={<ImagesIcon />}
        title={t("empty.title")}
      />
    );
  } else if (items.length === 0) {
    body = (
      <EmptyState
        description={t("noMatch.description")}
        icon={<ImagesIcon />}
        title={t("noMatch.title")}
      />
    );
  }
  return (
    <>
      <div className="border-border flex shrink-0 flex-wrap items-center gap-2 border-b px-3 py-2">
        <SearchField
          className="min-w-32 flex-1"
          label={t("gallery.search")}
          onChange={(query) => {
            onFilterChange({ query });
          }}
          value={filter.query}
        />
        <FilterSelect
          label={t("filter.link.label")}
          onChange={(link) => {
            onFilterChange({ link });
          }}
          options={LINK_FILTERS.map((option) => ({
            label: t(`filter.link.${option}`),
            value: option,
          }))}
          value={filter.link}
        />
        <div className="tilia-scroll max-w-full overflow-x-auto">
          <SegmentedControl
            aria-label={t("filter.kind.label")}
            onValueChange={(next: string | null) => {
              if (isKindFilter(next)) {
                onFilterChange({ kind: next });
              }
            }}
            value={filter.kind}
          >
            <SegmentedControlIndicator />
            {KIND_FILTERS.map((option) => (
              <SegmentedControlItem
                className="px-2 text-xs"
                key={option}
                value={option}
              >
                {t(`filter.kind.${option}`)}
              </SegmentedControlItem>
            ))}
          </SegmentedControl>
        </div>
      </div>
      <div className="min-h-0 flex-1">
        <SearchHighlight query={filter.query}>{body}</SearchHighlight>
      </div>
      <output className="border-border text-muted-foreground block shrink-0 border-t px-4 py-1.5 text-xs tabular-nums">
        {t("gallery.count", { shown: items.length, total })}
      </output>
    </>
  );
};
