import { useEffect, useState } from "react";

import { fontMetrics, GUESSED_METRICS } from "./metrics";
import type { FontMetrics } from "./metrics";

/**
 * The widths of the letters of `fontFamily`: guessed at first, measured
 * once the font has loaded (then the poster is laid out again to fit).
 */
export const useFontMetrics = (fontFamily: string): FontMetrics => {
  const [measured, setMeasured] = useState<{
    fontFamily: string;
    metrics: FontMetrics;
  } | null>(null);
  useEffect(() => {
    let current = true;
    void (async () => {
      const metrics = await fontMetrics(fontFamily);
      if (current) {
        setMeasured({ fontFamily, metrics });
      }
    })();
    return () => {
      current = false;
    };
  }, [fontFamily]);
  return measured?.fontFamily === fontFamily
    ? measured.metrics
    : GUESSED_METRICS;
};
