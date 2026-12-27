import type { Locale, TreeSnapshot } from "@urahn/core";
import { useEffect, useState } from "react";

import { useLocale } from "../../i18n";
import { LayoutClient } from "../graph/layout/client";
import { fromElkPack, toElkPack } from "../graph/layout/elk-graph";
import type { GraphLayout } from "../graph/layout/types";
import { buildWholeModels } from "../graph/model/build";
import type { GraphModel } from "../graph/model/types";
import { PHONE_SHAPE, WIDE_SHAPE } from "./layout";

/** Up to so many persons everybody stands there as in their own tree. */
const SMALL = 150;

export const isSmall = ({ persons }: TreeSnapshot): boolean =>
  persons.size <= SMALL;

/** Everybody with their boxes and lines, as the relatives are drawn. */
export interface Whole {
  layout: GraphLayout;
  model: GraphModel;
}

interface Arranged {
  key: string;
  run: Promise<Whole>;
  whole: Whole | null;
}

/** The last arrangement of each state of the data. */
const known = new WeakMap<TreeSnapshot, Arranged>();

const arrange = async (
  snapshot: TreeSnapshot,
  locale: Locale,
  shape: number
): Promise<Whole> => {
  const models = buildWholeModels(snapshot, locale);
  const client = new LayoutClient();
  try {
    const graph = await client.layout(toElkPack(models, shape));
    return {
      layout: fromElkPack(graph, models),
      model: {
        edges: models.flatMap(({ edges }) => edges),
        persons: models.flatMap(({ persons }) => persons),
        unions: models.flatMap(({ unions }) => unions),
      },
    };
  } finally {
    client.dispose();
  }
};

const arranged = (
  snapshot: TreeSnapshot,
  locale: Locale,
  isPhone: boolean
): Arranged => {
  const key = `${locale}:${isPhone}`;
  const before = known.get(snapshot);
  if (before?.key === key) {
    return before;
  }
  const now: Arranged = {
    key,
    run: arrange(snapshot, locale, isPhone ? PHONE_SHAPE : WIDE_SHAPE),
    whole: null,
  };
  known.set(snapshot, now);
  return now;
};

export const prepareWhole = async (
  snapshot: TreeSnapshot,
  locale: Locale,
  isPhone: boolean
): Promise<void> => {
  const now = arranged(snapshot, locale, isPhone);
  now.whole = await now.run;
};

/** Where everybody of a small family stands, once it is worked out. */
export const useWhole = (
  snapshot: TreeSnapshot,
  isPhone: boolean
): { failed: boolean; whole: Whole | null } => {
  const locale = useLocale();
  const small = isSmall(snapshot);
  const [late, setLate] = useState<Whole | null>(null);
  const [failed, setFailed] = useState<TreeSnapshot | null>(null);
  useEffect(() => {
    let over = false;
    const start = async () => {
      const now = arranged(snapshot, locale, isPhone);
      try {
        now.whole = await now.run;
        if (!over) {
          setLate(now.whole);
        }
      } catch {
        // The dots of a large family need no worker.
        if (!over) {
          setFailed(snapshot);
        }
      }
    };
    if (small) {
      void start();
    }
    return () => {
      over = true;
    };
  }, [snapshot, isPhone, locale, small]);
  const before = known.get(snapshot);
  const ready = before?.key === `${locale}:${isPhone}` ? before.whole : null;
  // A tree that changed keeps its old picture until the new one is there.
  return {
    failed: !small || failed === snapshot,
    whole: small ? (ready ?? late) : null,
  };
};
