import type { Locale, TreeSnapshot } from "@urahn/core";
import { useEffect } from "react";

import { useLocale } from "../../i18n";
import { useIsMobile } from "../../lib/use-media-query";
import { useTreeAhead } from "../tree/root";
import { useFamilySnapshot } from "./rows";

/* The lenses load on demand (`index.tsx`). */
export const loadTree = async () => await import("../tree/page");
export const loadMap = async () => await import("../tree-map");
export const loadTime = async () => await import("../time");

/** Once a lens has been looked at for this long, the next ones get ready. */
const SETTLED_MS = 600;

const prepare = async (
  snapshot: TreeSnapshot,
  locale: Locale,
  isPhone: boolean
): Promise<void> => {
  try {
    await Promise.all([loadTree(), loadMap(), loadTime()]);
    const { prepareEveryone } = await import("../everyone/ahead");
    await prepareEveryone(snapshot, locale, isPhone);
  } catch {
    // Whoever goes there loads it again, and is told if that fails.
  }
};

/**
 * While one lens is looked at the others get ready: their code is fetched and
 * the tree is laid out, so that the persons who fly over do not have to wait
 * in the air for it.
 */
export const useLensesAhead = (rootId: string | null): void => {
  const snapshot = useFamilySnapshot();
  const locale = useLocale();
  const isPhone = useIsMobile();
  useTreeAhead(rootId);
  useEffect(() => {
    const timer = setTimeout(() => {
      void prepare(snapshot, locale, isPhone);
    }, SETTLED_MS);
    return () => {
      clearTimeout(timer);
    };
  }, [snapshot, locale, isPhone]);
};
