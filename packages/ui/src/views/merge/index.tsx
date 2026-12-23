import { useEffect, useState } from "react";

import { mergeStands, useApp, useStoredSnapshot } from "../../state/app";
import { useMerging } from "../../state/merging";
import type { Imported } from "../../state/merging";
import { readdress, useRoute } from "../../state/router";
import { DonePage } from "./done";
import { MergePage } from "./page";

/**
 * What an import left behind, while it is in the open tree: not once it was
 * taken back, here or by an ordinary undo.
 */
const useStanding = (imported: Imported | null): Imported | null => {
  // The history moves with what is stored.
  const stored = useStoredSnapshot();
  const projectId = useApp((state) => state.project?.ref.id);
  const [undone, setUndone] = useState<Imported | null>(null);
  const here = imported?.projectId === projectId ? imported : null;
  useEffect(() => {
    let isCurrent = true;
    const look = async () => {
      if (here) {
        const stands = await mergeStands(here.steps);
        if (isCurrent) {
          setUndone(stands ? null : here);
        }
      }
    };
    void look();
    return () => {
      isCurrent = false;
    };
    // oxlint-disable-next-line react/exhaustive-effect-dependencies -- an undo changes what is stored, and with it the answer
  }, [here, stored]);
  return here === undone ? null : here;
};

/**
 * "Importieren …" (D-140): what a file brings to the open tree before
 * anything is stored, and afterwards what came of it. Without either the
 * page is not there and leads to the overview.
 */
export const MergeView = () => {
  const route = useRoute();
  const { imported, merging } = useMerging();
  const standing = useStanding(imported);
  const isShown = merging !== null || standing !== null;
  useEffect(() => {
    if (!isShown) {
      readdress(route, { view: "overview" });
    }
  }, [isShown, route]);
  if (merging) {
    return <MergePage merging={merging} />;
  }
  return standing ? <DonePage imported={standing} /> : null;
};
