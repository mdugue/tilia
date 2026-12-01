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
  /** Counts the layouts shown so far; 0 is the first. */
  revision: number;
}

export type LayoutStatus = "computing" | "ready" | "failed";

interface GraphLayoutState {
  /** The latest finished layout; kept on screen while a newer one runs. */
  graph: LaidOutGraph | null;
  status: LayoutStatus;
  retry: () => void;
}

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
      try {
        const outcome = await client.layout(toElkGraph(model));
        if (!stale) {
          const layout = fromElkGraph(outcome.graph);
          setGraph((shown) => ({
            layout,
            model,
            revision: shown ? shown.revision + 1 : 0,
          }));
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

  return {
    graph,
    retry: () => {
      setAttempt((value) => value + 1);
    },
    status: statusOf(model, attempt, graph, failure),
  };
};
