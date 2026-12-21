import { getNativeBridge } from "../shell/native-bridge";
import type { NativeNotice } from "../shell/native-bridge";

/*
 * Work that takes long enough to switch to another app: importing a file,
 * converting a video. A native shell shows its progress on the app icon and
 * says when it is over; in the browser the page's own progress is enough.
 */

export interface LongWork {
  /** Progress, 0..1, or `null` while the end is unknown. */
  report: (fraction: number | null) => void;
  /** The work is over; with a `notice`, a user who looked away is told. */
  end: (notice?: NativeNotice) => void;
}

let running = 0;

/**
 * Starts long work. Several can run at once (an import while videos are
 * converted): the icon is only cleared when the last one ends, and a work
 * that has ended can neither report nor end again.
 */
export const startLongWork = (): LongWork => {
  let open = true;
  running += 1;
  getNativeBridge().progress?.(null);
  return {
    end: (notice) => {
      if (!open) {
        return;
      }
      open = false;
      running -= 1;
      const bridge = getNativeBridge();
      if (running === 0) {
        bridge.progress?.("none");
      }
      if (notice) {
        bridge.notify?.(notice);
      }
    },
    report: (fraction) => {
      if (open) {
        getNativeBridge().progress?.(
          fraction === null ? null : Math.min(Math.max(fraction, 0), 1)
        );
      }
    },
  };
};

/** Runs `work` as long work; one that knows how far it is says so with `report`. */
export const asLongWork = async <T>(
  work: (report: LongWork["report"]) => Promise<T>,
  notice?: () => NativeNotice
): Promise<T> => {
  const longWork = startLongWork();
  try {
    const result = await work(longWork.report);
    longWork.end(notice?.());
    return result;
  } catch (error) {
    longWork.end();
    throw error;
  }
};
