import { Button } from "@ui-sdk/react/button";
import {
  createDialogController,
  Dialog,
  DialogBackdrop,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@ui-sdk/react/dialog";
import { Radio, RadioGroup, RadioIndicator } from "@ui-sdk/react/radio";
import { canMergePersons, mergePersons } from "@urahn/core";
import type { TreeSnapshot } from "@urahn/core";
import { useId, useMemo, useState } from "react";

import { PersonAvatar } from "../../components/person-avatar";
import { DatesLine } from "../../components/person-text";
import { useLocale, useTranslation } from "../../i18n";
import { run } from "../../lib/run";
import { mutate } from "../../state/app";
import { describeSide, keptByDefault } from "./compare";
import type { CompareSide } from "./compare";

/** The finding a comparison was opened from and the two persons it names. */
export interface MergePayload {
  issueId: string;
  first: string;
  second: string;
  /** An ignored finding is not offered to be set aside again. */
  ignored: boolean;
  /**
   * The tree when the dialog opened: after the merge one of the two is
   * gone, and the dialog still shows both while it fades out.
   */
  snapshot: TreeSnapshot;
}

/** Each opening compares afresh, also for the same finding. */
type Opened = MergePayload & { opening: number };

const mergeDialog = createDialogController<Opened>();
let openings = 0;

/** Puts the two records of a possible duplicate side by side. */
export const openMergeDialog = (payload: MergePayload): void => {
  openings += 1;
  void mergeDialog.open({ payload: { ...payload, opening: openings } });
};

type RowKey = "born" | "died" | "parents" | "partners" | "children";
const ROWS: readonly RowKey[] = [
  "born",
  "died",
  "parents",
  "partners",
  "children",
];

const valueOf = (side: CompareSide, row: RowKey): string => {
  const value = side[row];
  return Array.isArray(value) ? value.join(", ") : value;
};

const KEPT = "bg-accent-soft";

const SideHead = ({ side, kept }: { side: CompareSide; kept: boolean }) => {
  const { t } = useTranslation("sanity");
  const id = useId();
  return (
    <th
      className={`rounded-t-lg p-2 text-start align-top font-normal ${kept ? KEPT : ""}`}
      scope="col"
    >
      <div className="flex flex-col items-start gap-2">
        <PersonAvatar personId={side.personId} size="lg" />
        <span className="flex min-w-0 flex-col">
          <span className="leading-snug font-medium text-balance">
            {side.name}
          </span>
          <DatesLine sex={side.sex} text={side.lifespan} />
        </span>
        <label className="flex items-center gap-2 text-sm" htmlFor={id}>
          <Radio
            aria-label={t("merge.keepName", { name: side.name })}
            id={id}
            value={side.personId}
          >
            <RadioIndicator />
          </Radio>
          {t("merge.keep")}
        </label>
      </div>
    </th>
  );
};

interface ComparisonProps extends MergePayload {
  onDifferent: (issueId: string) => void;
}

/** The two records side by side, the one that stays marked. */
const Comparison = ({
  issueId,
  first,
  second,
  ignored,
  snapshot,
  onDifferent,
}: ComparisonProps) => {
  const { t } = useTranslation("sanity");
  const locale = useLocale();
  const [keepId, setKeepId] = useState(() =>
    keptByDefault(snapshot, first, second)
  );
  const sides = useMemo(
    () =>
      [first, second].map((personId) =>
        describeSide(snapshot, personId, locale, t("common:unnamed"))
      ),
    [snapshot, first, second, locale, t]
  );
  const kept = sides.find((side) => side.personId === keepId) ?? sides[0];
  const other = sides.find((side) => side.personId !== keepId) ?? sides[1];
  if (!kept || !other) {
    return null;
  }
  const mergeable = canMergePersons(snapshot, first, second);
  // Two records often carry the same name: the dates tell them apart.
  const named = (side: CompareSide) =>
    kept.name === other.name && side.lifespan
      ? `${side.name} (${side.lifespan})`
      : side.name;
  const merge = async () => {
    mergeDialog.close();
    await run(
      async () => {
        await mutate((tx) => {
          mergePersons(tx, snapshot, kept.personId, other.personId);
        });
      },
      { success: t("merge.done", { name: kept.name }) }
    );
  };
  return (
    <div className="flex flex-col gap-4">
      <div>
        <DialogTitle>{t("merge.title")}</DialogTitle>
        <DialogDescription>{t("merge.description")}</DialogDescription>
      </div>
      <RadioGroup
        aria-label={t("merge.keepQuestion")}
        className="-mx-2 overflow-x-auto"
        onValueChange={(next: string | null) => {
          if (next) {
            setKeepId(next);
          }
        }}
        value={keepId}
      >
        <table className="w-full table-fixed border-separate border-spacing-0 text-sm">
          <colgroup>
            <col className="w-16 sm:w-32" />
            <col />
            <col />
          </colgroup>
          <thead>
            <tr>
              <td>
                <span className="sr-only">{t("merge.keepQuestion")}</span>
              </td>
              {sides.map((side) => (
                <SideHead
                  key={side.personId}
                  kept={side.personId === keepId}
                  side={side}
                />
              ))}
            </tr>
          </thead>
          <tbody>
            {ROWS.map((row, index) => {
              const last = index === ROWS.length - 1;
              // Long place names may break; names of persons stay whole.
              const breaks =
                row === "born" || row === "died" ? "hyphens-auto" : "";
              return (
                <tr key={row}>
                  <th
                    className="text-muted-foreground p-2 ps-0 text-start align-top text-xs font-normal sm:ps-2 sm:text-sm"
                    scope="row"
                  >
                    {t(`merge.rows.${row}`)}
                  </th>
                  {sides.map((side) => (
                    <td
                      className={`p-2 align-top break-words ${breaks} ${side.personId === keepId ? KEPT : ""} ${last ? "rounded-b-lg" : ""}`}
                      key={side.personId}
                    >
                      {valueOf(side, row) || (
                        <span className="text-muted-foreground">–</span>
                      )}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </RadioGroup>
      <p className="text-sm text-pretty">
        {mergeable
          ? t("merge.summary", { keep: named(kept), other: named(other) })
          : t("merge.parentAndChild")}
      </p>
      <div
        className="flex flex-wrap justify-end gap-2"
        data-slot="form-actions"
      >
        <DialogClose>{t("common:actions.cancel")}</DialogClose>
        {ignored ? null : (
          <Button
            onClick={() => {
              onDifferent(issueId);
              mergeDialog.close();
            }}
          >
            {t("merge.different")}
          </Button>
        )}
        {mergeable ? (
          <Button data-variant="solid" onClick={merge}>
            {t("merge.action")}
          </Button>
        ) : null}
      </div>
    </div>
  );
};

/**
 * Compares the two persons of a possible duplicate and merges them into
 * the record the user keeps, or sets the finding aside as two people.
 */
export const MergeDialog = ({
  onDifferent,
}: {
  onDifferent: (issueId: string) => void;
}) => (
  <Dialog controller={mergeDialog}>
    <DialogBackdrop />
    <DialogContent<Opened> data-size="wide">
      {({ payload }) =>
        payload ? (
          <Comparison
            first={payload.first}
            ignored={payload.ignored}
            issueId={payload.issueId}
            key={payload.opening}
            onDifferent={onDifferent}
            second={payload.second}
            snapshot={payload.snapshot}
          />
        ) : null
      }
    </DialogContent>
  </Dialog>
);
