import { useMemo } from "react";

import { useSnapshot } from "../../state/app";
import { familiesAround, goneBy } from "./families";
import type { Families, LeftOut } from "./families";

/** The families around a person, and who of them stays off the poster. */
export const useGone = (
  rootId: string,
  left: LeftOut
): { families: Families; gone: ReadonlySet<string> } => {
  const snapshot = useSnapshot();
  const families = useMemo(
    () => familiesAround(snapshot, rootId),
    [snapshot, rootId]
  );
  const gone = useMemo(
    () => goneBy(snapshot, rootId, families, left),
    [snapshot, rootId, families, left]
  );
  return { families, gone };
};
