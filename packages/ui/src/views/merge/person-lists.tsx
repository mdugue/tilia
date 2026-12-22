import { Button } from "@ui-sdk/react/button";
import type { TreeSnapshot } from "@urahn/core";
import { useCallback } from "react";

import { VirtualList } from "../../components/data-table/virtual-list";
import { Highlight } from "../../components/highlight";
import { PersonTextView } from "../../components/person-text";
import { useTranslation } from "../../i18n";
import { setKeep } from "../../state/merging";
import type { MergeAnswers } from "../../state/merging";
import type { KnownPerson } from "./model";
import { ApartButton, Lead } from "./parts";
import { useMergeWords } from "./words";

const ROW_HEIGHT = 44;
const keyOf = (id: string): string => id;

interface PersonListProps {
  here: TreeSnapshot;
  ids: readonly string[];
}

/** Persons here the file deleted, each kept or removed by the user. */
export const DeletedInFile = ({
  here,
  ids,
  answers,
}: PersonListProps & { answers: MergeAnswers }) => {
  const { t } = useTranslation("transfer");
  const words = useMergeWords();
  const findText = useCallback(
    (id: string) => words.person(here, id),
    [words, here]
  );
  return (
    <>
      <Lead>{t("merge.deleted.lead")}</Lead>
      <div className="min-h-0 flex-1">
        <VirtualList
          findText={findText}
          itemHeight={ROW_HEIGHT}
          itemKey={keyOf}
          items={ids}
          label={t("merge.tabs.deleted")}
          restoreKey={null}
          renderItem={(id: string) => {
            const isKept = answers.keep.has(id);
            return (
              <div className="border-border flex h-full items-center gap-3 border-b">
                <PersonTextView
                  className={`flex-1 ${isKept ? "" : "line-through"}`}
                  facts={words.lifespan(here, id)}
                  name={<Highlight text={words.person(here, id)} />}
                  sex={here.persons.get(id)?.sex}
                />
                <Button
                  data-variant="ghost"
                  onClick={() => {
                    setKeep(id, !isKept);
                  }}
                >
                  {isKept ? t("merge.deleted.remove") : t("merge.deleted.keep")}
                </Button>
              </div>
            );
          }}
        />
      </div>
    </>
  );
};

interface UnchangedProps {
  here: TreeSnapshot;
  same: readonly KnownPerson[];
  onlyHere: number;
  answers: MergeAnswers;
}

/** Persons here the file has nothing new about: nothing to do. */
export const Unchanged = ({
  here,
  same,
  onlyHere,
  answers,
}: UnchangedProps) => {
  const { t } = useTranslation("transfer");
  const words = useMergeWords();
  const findText = useCallback(
    ({ pair }: KnownPerson) => words.person(here, pair.hereId),
    [words, here]
  );
  return (
    <>
      <Lead>
        {[
          t("merge.same.lead"),
          onlyHere > 0 ? t("merge.same.onlyHere", { count: onlyHere }) : "",
        ]
          .filter(Boolean)
          .join(" ")}
      </Lead>
      <div className="min-h-0 flex-1">
        <VirtualList
          findText={findText}
          itemHeight={ROW_HEIGHT}
          itemKey={({ pair }: KnownPerson) => pair.incomingId}
          items={same}
          label={t("merge.tabs.same")}
          restoreKey={null}
          renderItem={({ pair: { hereId }, xref }: KnownPerson) => {
            const isApart = Boolean(xref && answers.apart.has(xref));
            return (
              <div className="border-border flex h-full items-center gap-3 border-b">
                <PersonTextView
                  className="flex-1"
                  facts={
                    isApart
                      ? t("merge.gains.isApart")
                      : words.lifespan(here, hereId)
                  }
                  name={<Highlight text={words.person(here, hereId)} />}
                  sex={here.persons.get(hereId)?.sex}
                />
                <ApartButton isApart={isApart} slim xref={xref} />
              </div>
            );
          }}
        />
      </div>
    </>
  );
};
