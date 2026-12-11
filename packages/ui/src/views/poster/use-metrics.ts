import { useEffect, useState } from "react";

import { fontMetrics, GUESSED_METRICS, measuredMetrics } from "./metrics";
import type { FontMetrics } from "./metrics";

/**
 * The widths of the letters of `fontFamily`, and whether they were measured
 * yet: a poster waits for them, so it is laid out once, with the widths it
 * prints at, not first with guessed ones.
 */
export const useFontMetrics = (
  fontFamily: string
): { metrics: FontMetrics; ready: boolean } => {
  const [, setLoaded] = useState<string | null>(null);
  const known = measuredMetrics(fontFamily);
  useEffect(() => {
    let current = true;
    if (!known) {
      void (async () => {
        await fontMetrics(fontFamily);
        if (current) {
          setLoaded(fontFamily);
        }
      })();
    }
    return () => {
      current = false;
    };
  }, [fontFamily, known]);
  return known
    ? { metrics: known, ready: true }
    : { metrics: GUESSED_METRICS, ready: false };
};
