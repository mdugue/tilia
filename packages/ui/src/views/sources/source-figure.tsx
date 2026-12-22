import {
  createHoverCardController,
  HoverCard,
  HoverCardContent,
  HoverCardTrigger,
} from "@ui-sdk/react/hover-card";
import type { MediaItem, SourceType } from "@urahn/core";
import {
  BookHeartIcon,
  BookIcon,
  ChurchIcon,
  ClipboardListIcon,
  FileTextIcon,
  GlobeIcon,
  ImageIcon,
  MailIcon,
  MicIcon,
  NetworkIcon,
  NewspaperIcon,
  StampIcon,
} from "lucide-react";
import type { LucideProps } from "lucide-react";
import { useEffect, useState } from "react";
import type { ComponentType } from "react";

import { endPreview } from "../../components/person-card";
import { useSnapshot } from "../../state/app";
import { kindOfItem } from "../media/logic";
import { mediaTitleOf } from "../media/thumb";
import { useOriginal } from "../media/use-original";

/** A headstone, which lucide does not have, drawn like its icons. */
const GravestoneIcon = ({ className }: LucideProps) => (
  <svg
    className={className}
    fill="none"
    stroke="currentColor"
    strokeLinecap="round"
    strokeLinejoin="round"
    strokeWidth={2}
    viewBox="0 0 24 24"
  >
    <path d="M6 21V9a6 6 0 0 1 12 0v12M3 21h18M12 8v6M9.5 10.5h5" />
  </svg>
);

const TYPE_ICON: Record<SourceType, ComponentType<LucideProps>> = {
  book: BookIcon,
  census: ClipboardListIcon,
  church_book: ChurchIcon,
  civil_register: StampIcon,
  family_book: BookHeartIcon,
  gravestone: GravestoneIcon,
  letter: MailIcon,
  newspaper: NewspaperIcon,
  online_tree: NetworkIcon,
  oral: MicIcon,
  other: FileTextIcon,
  photo: ImageIcon,
  website: GlobeIcon,
};

/** The one preview the figures of the list share; the payload is a file's id. */
const scanCard = createHoverCardController<string>();

/** As large as the card shows a scan at most, in rem and of the window. */
const PREVIEW_WIDTH = 30;
const PREVIEW_HEIGHT = "70dvh";
/** How long the pointer rests before the file itself is read, in ms. */
const READ_DELAY = 200;

const ScanPreview = ({ item }: { item: MediaItem }) => {
  // The small picture stands until the file is read, in the same place. A
  // pointer that only passes over the rows reads no file.
  const [rests, setRests] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => {
      setRests(true);
    }, READ_DELAY);
    return () => {
      clearTimeout(timer);
    };
  }, []);
  const { original } = useOriginal(item, rests && kindOfItem(item) === "image");
  const source =
    original.status === "ready" ? original.url : item.thumbnailDataUrl;
  const ratio = (item.width ?? 4) / (item.height ?? 3);
  return source ? (
    <figure className="m-0 flex flex-col gap-2">
      <img
        alt={mediaTitleOf(item)}
        className="border-border rounded-sm border object-contain"
        src={source}
        style={{
          aspectRatio: ratio,
          width: `min(${PREVIEW_WIDTH}rem, calc(${PREVIEW_HEIGHT} * ${ratio}))`,
        }}
      />
      <figcaption className="text-muted-foreground w-0 min-w-full text-xs">
        {mediaTitleOf(item)}
      </figcaption>
    </figure>
  ) : null;
};

/**
 * The scan of a row, large enough to read, while the pointer rests on its
 * small picture. Mounted once per list. The source's page shows the same
 * scan, so a finger misses nothing.
 */
export const ScanCard = () => {
  const snapshot = useSnapshot();
  return (
    <HoverCard closeDelay={80} controller={scanCard} delay={250}>
      <HoverCardContent<string>
        align="center"
        className="urahn-scan-card"
        side="right"
        sideOffset={12}
      >
        {(state) => {
          const item = snapshot.media.get(state.payload ?? "");
          return item ? <ScanPreview item={item} key={item.id} /> : null;
        }}
      </HoverCardContent>
    </HoverCard>
  );
};

interface SourceFigureProps {
  type: SourceType;
  /** Its first scan, shown in place of the sign for its kind. */
  scan: MediaItem | null;
  /** Some source of the list has a scan: every figure takes its width. */
  wide: boolean;
}

/**
 * What stands for a source in the list: its first scan as a whole page, or
 * a sign for its kind. Decorative, the kind is also said in words.
 */
export const SourceFigure = ({ type, scan, wide }: SourceFigureProps) => {
  const Icon = TYPE_ICON[type];
  return (
    <span
      aria-hidden="true"
      className={`flex shrink-0 items-center justify-center ${wide ? "w-16 md:w-20" : "w-9"}`}
    >
      {scan?.thumbnailDataUrl ? (
        <HoverCardTrigger
          controller={scanCard}
          onClick={endPreview}
          payload={scan.id}
          render={<span className="flex max-w-full" />}
        >
          <img
            alt=""
            className="border-border block max-h-14 max-w-full rounded-sm border shadow-xs"
            decoding="async"
            draggable={false}
            src={scan.thumbnailDataUrl}
          />
        </HoverCardTrigger>
      ) : (
        <span className="bg-muted text-muted-foreground flex size-9 items-center justify-center rounded-md">
          <Icon className="size-4" />
        </span>
      )}
    </span>
  );
};
