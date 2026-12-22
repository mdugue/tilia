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
import type { ComponentType } from "react";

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

interface SourceFigureProps {
  type: SourceType;
  /** Its first scan, shown in place of the sign for its kind. */
  scan: MediaItem | null;
}

/**
 * What stands for a source in the list: a glimpse of its first scan, or a
 * sign for its kind. Decorative, the kind is also said in words.
 */
export const SourceFigure = ({ type, scan }: SourceFigureProps) => {
  const Icon = TYPE_ICON[type];
  return (
    <span
      aria-hidden="true"
      className="bg-muted text-muted-foreground flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-md"
    >
      {scan?.thumbnailDataUrl ? (
        <img
          alt=""
          className="size-full object-cover object-left-top"
          draggable={false}
          src={scan.thumbnailDataUrl}
        />
      ) : (
        <Icon className="size-4" />
      )}
    </span>
  );
};
