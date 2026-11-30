import type { HistoricalDate } from "../../dates";
import type { CropRect } from "../../ports";
import type { TranscriptionStatus } from "../../schema";
import type { CitationTarget } from "../../store/commands";
import type { PortraitAsset } from "../options";

/*
 * A generated media file before it is hashed and stored. The planners in
 * this folder only produce drafts; `store.ts` turns them into files in the
 * media store, `media_items` rows and `media_links`.
 */

export const MEDIA_KINDS = [
  "portrait",
  "wedding",
  "group",
  "place",
  "gravestone",
  "register",
  "certificate",
  "passenger-list",
  "letter",
] as const;

export type MediaKind = (typeof MEDIA_KINDS)[number];

export interface MediaLinkDraft {
  target: CitationTarget;
  cropRect?: CropRect;
  caption?: string;
}

export type MediaContent =
  | { format: "svg"; svg: string }
  | { format: "png"; bytes: Uint8Array; preview: Uint8Array }
  | { format: "pdf"; bytes: Uint8Array; preview: string };

export interface MediaDraft {
  kind: MediaKind;
  /** File name stem; the kind is its prefix. */
  name: string;
  content: MediaContent;
  width: number;
  height: number;
  title: string;
  description?: string;
  date?: HistoricalDate | null;
  transcription?: string | null;
  transcriptionStatus?: TranscriptionStatus;
  links: MediaLinkDraft[];
  /** Person whose profile picture this becomes. */
  primaryFor?: string;
  /**
   * A real picture that replaces `content` when the portrait provider can
   * deliver its file; `content` stays as the fallback.
   */
  photo?: PortraitAsset;
}
