import { Button } from "@ui-sdk/react/button";
import { namesakeOf } from "@urahn/core";
import type { Renamed, Tx } from "@urahn/core";
import { useDeferredValue, useMemo } from "react";

import { useTranslation } from "../../../i18n";
import { change } from "../../../lib/run";
import { useSnapshot } from "../../../state/app";
import { openMergeWith } from "./open";
import { nameOfRecord } from "./words";

interface ExistsHintProps extends Renamed {
  /** The name as it is stored; only a new one is looked for. */
  saved: string;
  /** Puts what was typed into the page's draft, which the merge joins. */
  write: (tx: Tx) => void;
}

/**
 * One quiet line under the name of a place or a source that is being
 * edited: another one is called that already, and the two can become one.
 */
export const ExistsHint = ({
  kind,
  id,
  name,
  parentId,
  saved,
  write,
}: ExistsHintProps) => {
  const { t } = useTranslation("duplicates");
  const snapshot = useSnapshot();
  const typed = useDeferredValue(name);
  const isNew = typed.trim() !== saved.trim();
  const otherId = useMemo(
    () =>
      isNew ? namesakeOf(snapshot, { id, kind, name: typed, parentId }) : null,
    [isNew, snapshot, id, kind, typed, parentId]
  );
  if (!otherId) {
    return null;
  }
  const merge = async () => {
    const written = await change((tx) => {
      write(tx);
      return true;
    });
    if (written) {
      openMergeWith({ id, keeps: true, kind, otherId });
    }
  };
  return (
    <output className="text-muted-foreground flex flex-wrap items-center gap-x-3 gap-y-1 pb-1 text-sm">
      {t("exists", { name: nameOfRecord(snapshot, kind, otherId) })}
      <Button
        onClick={() => {
          void merge();
        }}
      >
        {t("merge")}
      </Button>
    </output>
  );
};
