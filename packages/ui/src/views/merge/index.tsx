import { useEffect } from "react";

import { useApp, useStoredSnapshot } from "../../state/app";
import { importStands, useMerging } from "../../state/merging";
import { navigate } from "../../state/router";
import { DonePage } from "./done";
import { MergePage } from "./page";

/**
 * "Importieren …" (D-140): what a file brings to the open tree before
 * anything is stored, and afterwards what came of it. Without either the
 * page is not there and leads to the overview.
 */
export const MergeView = () => {
  const { imported, merging } = useMerging();
  const stored = useStoredSnapshot();
  const projectId = useApp((state) => state.project?.ref.id);
  const stands = imported !== null && importStands(imported, projectId, stored);
  const isShown = merging !== null || stands;
  useEffect(() => {
    if (!isShown) {
      navigate({ view: "overview" }, { replace: true });
    }
  }, [isShown]);
  if (merging) {
    return <MergePage merging={merging} />;
  }
  return stands ? <DonePage imported={imported} /> : null;
};
