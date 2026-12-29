import { Button } from "@ui-sdk/react/button";
import {
  Collapsible,
  CollapsiblePanel,
  CollapsibleTrigger,
} from "@ui-sdk/react/collapsible";
import { placeInside, rowsOfKind } from "@urahn/core";
import type { DuplicateFind, InsideFind } from "@urahn/core";
import { ChevronRightIcon, EyeIcon } from "lucide-react";
import { useMemo } from "react";

import { useTranslation } from "../../../i18n";
import { run } from "../../../lib/run";
import { announceUndoable } from "../../../lib/undo-keys";
import { keepApart, mutate, useSnapshot } from "../../../state/app";
import { callDifferent } from "./actions";
import { RecordComparison } from "./comparison";
import type { DuplicateEntry } from "./logic";
import { openMergeWith } from "./open";
import { useRecordWords } from "./words";

const CARD = "border-border bg-elevated rounded-lg border";

interface FindCardProps {
  find: DuplicateFind;
  /** Left out where the card keeps it itself. */
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

/**
 * Records that are probably one: their names and what speaks for it. The
 * comparison unfolds in the card, and the answer is given there.
 */
export const FindCard = ({ find, open, onOpenChange }: FindCardProps) => {
  const { t } = useTranslation("duplicates");
  const snapshot = useSnapshot();
  const words = useRecordWords();
  const { certain, kind, reason } = find;
  // After a merge the list is searched anew; until then one may be gone.
  const ids = useMemo(() => {
    const rows = rowsOfKind(snapshot, kind);
    return find.ids.filter((id) => rows.has(id));
  }, [snapshot, kind, find.ids]);
  if (ids.length < 2) {
    return null;
  }
  return (
    <Collapsible
      className={CARD}
      onOpenChange={onOpenChange}
      open={open}
      render={<article />}
    >
      <CollapsibleTrigger className="hover:bg-muted flex w-full items-start gap-2 rounded-lg p-3 text-start">
        <ChevronRightIcon
          aria-hidden="true"
          className="urahn-disclosure text-muted-foreground mt-0.5 size-4 shrink-0"
        />
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          {ids.map((id) => (
            <span className="flex min-w-0 items-baseline gap-2" key={id}>
              <span className="min-w-0 font-medium break-words">
                {words.name(snapshot, kind, id)}
              </span>
              <span className="text-muted-foreground shrink-0 text-xs font-normal">
                {words.uses(snapshot, kind, id)}
              </span>
            </span>
          ))}
          <span className="text-muted-foreground text-sm font-normal">
            {t(`reason.${reason}`)}
          </span>
        </span>
        {certain ? (
          <span className="bg-accent-soft text-accent shrink-0 rounded-full px-2 py-0.5 text-xs font-medium">
            {t("certain.tag")}
          </span>
        ) : null}
      </CollapsibleTrigger>
      <CollapsiblePanel>
        <div className="border-border border-t p-3">
          <RecordComparison
            ids={ids}
            kind={kind}
            onDifferent={(called) => {
              void callDifferent(called);
            }}
          />
        </div>
      </CollapsiblePanel>
    </Collapsible>
  );
};

/** A place whose name says that it lies in another one of the tree. */
export const InsideCard = ({ inside }: { inside: InsideFind }) => {
  const { t } = useTranslation("duplicates");
  const snapshot = useSnapshot();
  const words = useRecordWords();
  const { insideId, placeId } = inside;
  const outer = snapshot.places.get(insideId);
  const inner = snapshot.places.get(placeId);
  // After a merge the list is searched anew; until then one may be gone.
  if (!(outer && inner)) {
    return null;
  }
  const place = outer.name;
  const { name } = inner;
  const putInside = async () => {
    const done = await run(async () => {
      await mutate((tx) => {
        placeInside(tx, placeId, insideId);
      });
      return true;
    });
    if (done) {
      announceUndoable(t("inside.done", { name, place }));
    }
  };
  return (
    <article className={`${CARD} flex flex-col gap-2 p-3`}>
      <div>
        <h3 className="font-medium text-balance">
          {t("inside.title", { name, place })}
        </h3>
        <p className="text-muted-foreground m-0 text-sm">
          {[placeId, insideId]
            .map(
              (id) =>
                `${words.name(snapshot, "place", id)}: ${words.uses(snapshot, "place", id)}`
            )
            .join(" · ")}
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button
          onClick={() => {
            void putInside();
          }}
        >
          {t("inside.action", { place })}
        </Button>
        <Button
          onClick={() => {
            openMergeWith({ id: insideId, kind: "place", otherId: placeId });
          }}
        >
          {t("inside.merge")}
        </Button>
        <Button
          data-variant="ghost"
          onClick={() => {
            void callDifferent([placeId, insideId]);
          }}
        >
          {t("inside.no")}
        </Button>
      </div>
    </article>
  );
};

/** Two records called different before, with the way back. */
export const ApartCard = ({
  entry,
}: {
  entry: Extract<DuplicateEntry, { type: "apart" }>;
}) => {
  const { t } = useTranslation("duplicates");
  return (
    <article
      className={`${CARD} flex flex-wrap items-center gap-x-3 gap-y-1 p-3`}
    >
      <span className="flex min-w-0 flex-1 basis-60 flex-col">
        <span className="font-medium break-words">
          {entry.names.join(" · ")}
        </span>
        <span className="text-muted-foreground text-sm">{t("apart.tag")}</span>
      </span>
      <Button
        data-variant="ghost"
        onClick={() => {
          void run(async () => {
            await keepApart(entry.ids, false);
          });
        }}
      >
        <EyeIcon aria-hidden="true" />
        {t("apart.restore")}
      </Button>
    </article>
  );
};
