import { Button } from "@ui-sdk/react/button";
import type { TreeSnapshot } from "@urahn/core";
import { useCallback } from "react";

import { VirtualList } from "../../components/data-table/virtual-list";
import { Highlight } from "../../components/highlight";
import { useTranslation } from "../../i18n";
import { setTaken } from "../../state/merging";
import type { MergeAnswers } from "../../state/merging";
import { ComparisonRow } from "../sanity/comparison-row";
import { ROW } from "../sanity/grid";
import { useDifferingWords } from "./conflict-words";
import type { DifferingRecord } from "./model";
import { Lead } from "./parts";

const DIFFERING_HEIGHT = 120;

/** Fewer differences than this are decided one by one. */
const MANY_DIFFERENCES = 3;

interface DifferingRowProps {
  record: DifferingRecord;
  here: TreeSnapshot;
  incoming: TreeSnapshot;
  answers: MergeAnswers;
}

/** What the tree and the file say about one person, couple or record. */
const DifferingRow = ({
  record,
  here,
  incoming,
  answers,
}: DifferingRowProps) => {
  const { t } = useTranslation("transfer");
  const words = useDifferingWords();
  const [first] = record.conflicts;
  if (!first) {
    return null;
  }
  const name = words.subject(first, here);
  const trees = { file: incoming, here };
  return (
    <section
      aria-label={name}
      className="border-border flex flex-col gap-1 border-b py-4"
    >
      <h3 className="m-0 pb-1 text-sm font-medium break-words">
        <Highlight text={name} />
      </h3>
      <div aria-hidden="true" className={ROW}>
        <span />
        <span className="text-muted-foreground px-2 text-xs">
          {t("merge.here")}
        </span>
        <span className="text-muted-foreground px-2 text-xs">
          {t("merge.fromFile")}
        </span>
      </div>
      {record.conflicts.map((conflict) => {
        const said = {
          file: words.value(conflict, "file", trees),
          here: words.value(conflict, "here", trees),
        };
        return (
          <ComparisonRow
            cells={[
              {
                content: said.here,
                id: "here",
                name: `${t("merge.here")}: ${said.here}`,
              },
              {
                content: said.file,
                id: "file",
                name: `${t("merge.fromFile")}: ${said.file}`,
              },
            ]}
            chosen={answers.take.has(conflict.key) ? "file" : "here"}
            key={conflict.key}
            label={words.label(conflict, here)}
            onChoose={(side) => {
              setTaken([conflict.key], side === "file");
            }}
          />
        );
      })}
    </section>
  );
};

interface DifferingProps {
  differing: readonly DifferingRecord[];
  here: TreeSnapshot;
  incoming: TreeSnapshot;
  answers: MergeAnswers;
}

/** What only one side can be right about; it stays as here unless chosen. */
export const Differing = ({
  differing,
  here,
  incoming,
  answers,
}: DifferingProps) => {
  const { t } = useTranslation("transfer");
  const words = useDifferingWords();
  const findText = useCallback(
    ({ conflicts: [first] }: DifferingRecord) =>
      first ? words.subject(first, here) : "",
    [words, here]
  );
  const keys = differing.flatMap(({ conflicts }) =>
    conflicts.map(({ key }) => key)
  );
  const areAllTaken = keys.every((key) => answers.take.has(key));
  return (
    <>
      <Lead
        action={
          keys.length >= MANY_DIFFERENCES ? (
            <Button
              onClick={() => {
                setTaken(keys, !areAllTaken);
              }}
            >
              {t(areAllTaken ? "merge.differs.allHere" : "merge.differs.all")}
            </Button>
          ) : null
        }
      >
        {t("merge.differs.lead")}
      </Lead>
      <div className="min-h-0 flex-1">
        <VirtualList
          findText={findText}
          isMeasured
          itemHeight={DIFFERING_HEIGHT}
          itemKey={({ key }: DifferingRecord) => key}
          items={differing}
          label={t("merge.tabs.differs")}
          restoreKey={null}
          renderItem={(record: DifferingRecord) => (
            <DifferingRow
              answers={answers}
              here={here}
              incoming={incoming}
              record={record}
            />
          )}
        />
      </div>
    </>
  );
};
