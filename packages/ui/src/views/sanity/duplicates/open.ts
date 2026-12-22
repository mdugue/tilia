import type { MergeKind } from "@urahn/core";
import { create } from "zustand";

/** What "Zusammenführen mit …" was asked for. */
export interface MergeWith {
  kind: MergeKind | "person";
  id: string;
  /** Known already: the comparison is shown at once. */
  otherId?: string;
  /** The record asked about stays: its page is being edited. */
  keeps?: boolean;
  /** After merging, with the record that stayed. */
  onMerged?: (keepId: string) => void;
}

/** Each opening starts afresh, also for the same record. */
type Opened = MergeWith & { opening: number };

/*
 * Apart from the dialogs themselves: the menus of persons and records open
 * them, and the dialogs show persons and records with their menus.
 */
export const useMergeWith = create<{ opened: Opened | null; open: boolean }>(
  () => ({ open: false, opened: null })
);

let openings = 0;

/** Asks which record is the same, then puts the two side by side. */
export const openMergeWith = (request: MergeWith): void => {
  openings += 1;
  useMergeWith.setState({
    open: true,
    opened: { ...request, opening: openings },
  });
};

/** The content stays while the dialog fades out. */
export const closeMergeWith = (): void => {
  useMergeWith.setState({ open: false });
};
