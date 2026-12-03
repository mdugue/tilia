import { useEffect, useRef, useState } from "react";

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

/** The layout of a model, if it was shown or prepared before. */
export const layoutOf = (model: GraphModel): LaidOutGraph | undefined =>
  laidOut.get(model);

/** Lays trees out ahead of their page (`prepareLayout`). */
let ahead: LayoutClient | null = null;

/** Works a model's layout out, unless it is known. A failure is the page's to show. */
export const prepareLayout = async (model: GraphModel): Promise<void> => {
  if (laidOut.has(model)) {
    return;
  }
  ahead ??= new LayoutClient();
  const result = await ahead.layout(toElkGraph(model));
  laidOut.set(model, { layout: fromElkGraph(result), model });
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
  const clientRef = useRef<LayoutClient | null>(null);
  const [graph, setGraph] = useState<LaidOutGraph | null>(null);
  const [failure, setFailure] = useState<Failure | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [late, setLate] = useState(false);
  // Whether this page has shown a tree yet.
  const seen = useRef(false);

  useEffect(
    () => () => {
      clientRef.current?.dispose();
      clientRef.current = null;
    },
    []
  );

  useEffect(() => {
    let stale = false;
    clientRef.current ??= new LayoutClient();
    const client = clientRef.current;
    const compute = async (): Promise<void> => {
      const known = laidOut.get(model);
      if (known) {
        // Kept as the latest, for the time the next one is worked out.
        setGraph(known);
        seen.current = true;
        return;
      }
      try {
        const result = await client.layout(toElkGraph(model));
        const done = { layout: fromElkGraph(result), model };
        laidOut.set(model, done);
        if (!stale) {
          setGraph(done);
          setLate(!seen.current);
          seen.current = true;
        }
      } catch (error) {
        if (!stale && !(error instanceof LayoutCancelledError)) {
          setFailure({ attempt, model });
        }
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
