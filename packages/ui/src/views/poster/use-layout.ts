import {
  startTransition,
  useDeferredValue,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import { run } from "../../lib/run";
import { useSnapshot } from "../../state/app";
import { layoutPoster } from "./layout";
import type { PosterLayout, PosterOptions } from "./layout";
import { cancelLayout, layoutInWorker } from "./layout-client";
import type { FontMetrics } from "./metrics";
import { useWordsData } from "./use-options";

/** Of the wait for a large poster, laying it out is about this share. */
export const LAID_SHARE = 0.85;

interface Laying {
  layout: PosterLayout | null;
  /** How far a layout in the worker has come, 0 to 1; `null` when none runs. */
  progress: number | null;
  /**
   * `layout` is the poster as it was before the last change, shown until
   * the changed one is laid out.
   */
  stale: boolean;
}

/** Whether these options are laid out in the worker. */
type IsHeavy = (options: PosterOptions, persons: number) => boolean;

/** Laid out in a worker: everyone, and every stem as a fan. */
export const isHeavy = (options: PosterOptions): boolean =>
  options.kind === "stems" || options.part === "everyone";

/** A change to the same poster, which the one before can stand in for. */
const samePoster = (one: PosterOptions, other: PosterOptions): boolean =>
  one.kind === other.kind &&
  one.part === other.part &&
  one.rootId === other.rootId;

/**
 * How long a change to a large poster waits for the next one: a row of
 * presses in the panel starts one layout, not one each.
 */
const SETTLE_MS = 160;

const laidByPage = () => {
  // Nothing runs in the worker that would have to stop.
};

/**
 * Everyone, and every stem as a fan, take a second or more for a large
 * family: they are laid out in a worker, and the page says how far it has
 * come. The rest is laid out by the page, after the panel has answered the
 * press that asked for it. Until a changed poster is there, the one before
 * stays (`stale`), so the two can be compared.
 */
export const usePosterLayout = (
  options: PosterOptions | null,
  metrics: FontMetrics,
  goesToWorker: IsHeavy
): Laying => {
  const snapshot = useSnapshot();
  const wordsData = useWordsData(metrics, options?.words.nameStyle ?? "full");
  const persons = snapshot.persons.size;
  const heavy = options !== null && goesToWorker(options, persons);
  const calm = useDeferredValue(options);
  const quick = useMemo(
    () =>
      calm && !goesToWorker(calm, persons)
        ? layoutPoster(snapshot, calm)
        : null,
    [snapshot, calm, goesToWorker, persons]
  );
  const [done, setDone] = useState<{
    options: PosterOptions;
    snapshot: unknown;
    layout: PosterLayout;
  } | null>(null);
  // How far the layout of these options has come; another one starts at 0.
  const [told, setTold] = useState<{ options: PosterOptions; share: number }>();
  /** A layout runs in the worker: a change meanwhile waits a moment. */
  const laying = useRef(false);
  useEffect(() => {
    if (!(heavy && options)) {
      return laidByPage;
    }
    const setProgress = (share: number) => {
      setTold({ options, share });
    };
    const { words: _words, ...plain } = options;
    const inWorker = async () => {
      try {
        return await layoutInWorker(
          { options: plain, snapshot, words: wordsData() },
          (share) => {
            setProgress(share * LAID_SHARE);
          }
        );
      } catch {
        // Without a worker (it failed to start or ran out of memory) the
        // page lays the poster out itself: slower, but it gets there.
        return layoutPoster(snapshot, options);
      }
    };
    const begin = () => {
      laying.current = true;
      void run(async () => {
        const layout = await inWorker();
        if (layout) {
          laying.current = false;
          // Drawing thousands of shapes takes a moment more.
          setProgress(LAID_SHARE);
          startTransition(() => {
            setDone({ layout, options, snapshot });
          });
        }
      });
    };
    // A change starts at once; one that comes while a layout runs waits
    // for the hand to rest, so a row of presses starts one layout.
    const timer = setTimeout(begin, laying.current ? SETTLE_MS : 0);
    return () => {
      clearTimeout(timer);
      cancelLayout();
    };
  }, [snapshot, options, heavy, wordsData]);
  if (!heavy) {
    const stale = calm !== options;
    return quick || !stale
      ? { layout: quick, progress: null, stale }
      : { layout: null, progress: 0, stale: false };
  }
  if (done && done.options === options && done.snapshot === snapshot) {
    return { layout: done.layout, progress: null, stale: false };
  }
  const progress = told?.options === options ? told.share : 0;
  const before =
    done && options && samePoster(done.options, options) ? done.layout : null;
  return { layout: before, progress, stale: before !== null };
};
