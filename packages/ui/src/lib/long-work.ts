import { getNativeBridge } from "../shell/native-bridge";
import type { NativeNotice } from "../shell/native-bridge";

/*
 * Work that takes long enough to switch to another app: importing a file,
 * converting a video. A native shell shows its progress on the app icon and
 * says when it is over; in the browser the page's own progress is enough.
 */

/** Progress of the running work, 0..1, or `null` while the end is unknown. */
export const reportLongWork = (fraction: number | null): void => {
  getNativeBridge().progress?.(
    fraction === null ? null : Math.min(Math.max(fraction, 0), 1)
  );
};

/** The work is over; with a `notice`, a user who looked away is told. */
export const endLongWork = (notice?: NativeNotice): void => {
  const bridge = getNativeBridge();
  bridge.progress?.("none");
  if (notice) {
    bridge.notify?.(notice);
  }
};

/** Runs `work` as long work without a known end. */
export const asLongWork = async <T>(
  work: () => Promise<T>,
  notice?: () => NativeNotice
): Promise<T> => {
  reportLongWork(null);
  try {
    const result = await work();
    endLongWork(notice?.());
    return result;
  } catch (error) {
    endLongWork();
    throw error;
  }
};
