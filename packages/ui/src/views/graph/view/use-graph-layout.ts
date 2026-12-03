import { startTransition, useEffect, useRef, useState } from "react";

import { LayoutClient } from "../layout/client";
import { fromElkGraph, toElkGraph } from "../layout/elk-graph";
import { LayoutCancelledError } from "../layout/errors";
import type { GraphLayout } from "../layout/types";
import type { GraphModel } from "../model/types";

export interface LaidOutGraph {
  /** The model this layout was computed for. */
  model: GraphModel;
  layout: GraphLayout;
}

export type LayoutStatus = "computing" | "ready" | "failed";

interface GraphLayoutState {
  /** The latest finished layout; kept on screen while a newer one runs. */
  graph: LaidOutGraph | null;
  status: LayoutStatus;
  /** The first layout came after the page was there. */
  late: boolean;
  retry: () => void;
}

/** The layouts that were worked out, by the model they are for. */
const laidOut = new WeakMap<GraphModel, LaidOutGraph>();
/** The layouts that are being worked out. */
const underway = new WeakMap<GraphModel, Promise<LaidOutGraph>>();

/** One worker for the page and for what is laid out ahead of it. */
let client: LayoutClient | null = null;
/** How long the worker stays once nothing is asked of it. */
const IDLE_MS = 60_000;
let idle: ReturnType<typeof setTimeout> | undefined;

const layOut = async (model: GraphModel): Promise<LaidOutGraph> => {
  clearTimeout(idle);
  client ??= new LayoutClient();
  try {
    const result = await client.layout(toElkGraph(model));
    const done = { layout: fromElkGraph(result), model };
    laidOut.set(model, done);
    return done;
  } finally {
    underway.delete(model);
    clearTimeout(idle);
    idle = setTimeout(() => {
      // Only at rest: a newer run may have taken this one's turn.
      if (!underway.has(model)) {
        client?.dispose();
        client = null;
      }
    }, IDLE_MS);
  }
};

/**
 * The layout of a model, worked out once: a page that arrives while its
 * tree is still being prepared waits for that run. Rejects with
 * `LayoutCancelledError` when a newer model took its turn.
 */
export const prepareLayout = async (
  model: GraphModel
): Promise<LaidOutGraph> => {
  const known = laidOut.get(model);
  if (known) {
    return known;
  }
  const run = underway.get(model) ?? layOut(model);
  underway.set(model, run);
  return await run;
};

interface Failure {
  model: GraphModel;
  attempt: number;
}

const statusOf = (
  model: GraphModel,
  attempt: number,
  graph: LaidOutGraph | null,
  failure: Failure | null
): LayoutStatus => {
  if (failure?.model === model && failure.attempt === attempt) {
    return "failed";
  }
  return graph?.model === model ? "ready" : "computing";
};

/**
 * Lays the model out in the ELK worker. Only the result for the latest
 * model is applied; the main thread never runs ELK.
 */
export const useGraphLayout = (model: GraphModel): GraphLayoutState => {
  const [graph, setGraph] = useState<LaidOutGraph | null>(null);
  const [failure, setFailure] = useState<Failure | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [late, setLate] = useState(false);
  // Whether this page has shown a tree yet.
  const seen = useRef(false);

  useEffect(() => {
    let stale = false;
    const compute = async (): Promise<void> => {
      const waited = !laidOut.has(model);
      try {
        // Kept as the latest, for the time the next one is worked out.
        const done = await prepareLayout(model);
        if (!stale) {
          // A tree that comes while its page arrives must not cut the way.
          startTransition(() => {
            setGraph(done);
            setLate(waited && !seen.current);
          });
          seen.current = true;
        }
      } catch (error) {
        if (stale) {
          return;
        }
        const cancelled = error instanceof LayoutCancelledError;
        startTransition(() => {
          if (cancelled) {
            // Another tree took its turn, but this is the one on the page.
            setAttempt((value) => value + 1);
          } else {
            setFailure({ attempt, model });
          }
        });
      }
    };
    void compute();
    return () => {
      stale = true;
    };
  }, [model, attempt]);

  // A model that was laid out before is shown at once.
  const shown = laidOut.get(model) ?? graph;
  return {
    graph: shown,
    late,
    retry: () => {
      setAttempt((value) => value + 1);
    },
    status: statusOf(model, attempt, shown, failure),
  };
};
