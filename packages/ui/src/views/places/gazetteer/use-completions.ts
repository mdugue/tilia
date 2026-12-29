import type { TreeSnapshot } from "@urahn/core";
import { useCallback, useEffect, useState } from "react";

import { useLocale } from "../../../i18n";
import { reportError } from "../../../lib/error-reports";
import { lookUpNames } from "./client";
import { completionsOf, namesToAsk } from "./complete";
import type { Completion } from "./complete";

export interface Completions {
  /** What was found last; stays while the places are looked up again. */
  completions: readonly Completion[] | null;
  /** The directory could not be read, and there is nothing to show. */
  failed: boolean;
  retry: () => void;
}

/** What the place directory knows of the places that lack something. */
export const useCompletions = (snapshot: TreeSnapshot): Completions => {
  const locale = useLocale();
  const [completions, setCompletions] = useState<Completion[] | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [failedAt, setFailedAt] = useState<number | null>(null);
  useEffect(() => {
    let isCurrent = true;
    const look = async () => {
      try {
        const names = namesToAsk(snapshot);
        const known = await lookUpNames(names);
        if (isCurrent) {
          setCompletions(completionsOf(snapshot, known, locale));
        }
      } catch (error) {
        if (isCurrent) {
          setFailedAt(attempt);
        }
        // Without a network the directory cannot come; that is no fault.
        if (navigator.onLine) {
          reportError(error, "action");
        }
      }
    };
    void look();
    return () => {
      isCurrent = false;
    };
  }, [snapshot, locale, attempt]);
  const retry = useCallback(() => {
    setAttempt((count) => count + 1);
  }, []);
  return {
    completions,
    failed: failedAt === attempt && completions === null,
    retry,
  };
};
