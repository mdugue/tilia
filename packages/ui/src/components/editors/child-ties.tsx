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
import { tieKey } from "@urahn/core";
import type { ParentRelation, TieAnswer, TieClash } from "@urahn/core";
import { useState } from "react";

import { useTranslation } from "../../i18n";
import { useLabels } from "../../lib/labels";

/** What the user chose, by child and parent. */
export type TieChoices = ReadonlyMap<string, ParentRelation>;

/** Every question with its answer; the relation of the record kept leads. */
export const answersTo = (
  clashes: readonly TieClash[],
  choices: TieChoices
): TieAnswer[] =>
  clashes.flatMap((clash) => {
    const { childId, parentId, relations } = clash;
    const chosen = choices.get(tieKey(clash));
    const relation =
      chosen && relations.includes(chosen) ? chosen : relations[0];
    return relation ? [{ childId, parentId, relation }] : [];
  });

interface TieQuestionsProps {
  clashes: readonly TieClash[];
  choices: TieChoices;
  onChoose: (choices: TieChoices) => void;
}

/** One question for each child whose records name a different tie. */
export const TieQuestions = ({
  clashes,
  choices,
  onChoose,
}: TieQuestionsProps) => {
  const { t } = useTranslation("families");
  const labels = useLabels();
  return (
    <div className="flex flex-col gap-3">
      {answersTo(clashes, choices).map((answer, index) => {
        const key = tieKey(answer);
        const question = t("ties.question", {
          child: labels.person(answer.childId),
          parent: labels.person(answer.parentId),
        });
        return (
          <RadioGroup
            aria-label={question}
            className="flex flex-col gap-1"
            key={key}
            onValueChange={(next: string | null) => {
              const found = clashes[index]?.relations.find(
                (relation) => relation === next
              );
              if (found) {
                onChoose(new Map(choices).set(key, found));
              }
            }}
            value={answer.relation}
          >
            <span className="text-sm break-words">{question}</span>
            <span className="flex flex-wrap gap-x-5 gap-y-1">
              {clashes[index]?.relations.map((relation) => (
                // oxlint-disable-next-line jsx-a11y/label-has-associated-control -- the radio inside is the control
                <label
                  className="flex items-center gap-2 text-sm"
                  key={relation}
                >
                  <Radio
                    aria-label={t(`domain:parentRelation.${relation}`)}
                    value={relation}
                  >
                    <RadioIndicator />
                  </Radio>
                  {t(`domain:parentRelation.${relation}`)}
                </label>
              ))}
            </span>
          </RadioGroup>
        );
      })}
    </div>
  );
};

const NO_CHOICES: TieChoices = new Map();

const tiesDialog = createDialogController<readonly TieClash[], TieAnswer[]>();

/**
 * Asks which tie of a child is right before two families become one; at
 * once an empty answer where nothing differs, `null` when cancelled.
 */
export const askTies = async (
  clashes: readonly TieClash[]
): Promise<TieAnswer[] | null> => {
  if (clashes.length === 0) {
    return [];
  }
  const { returnValue } = await tiesDialog.open({ payload: clashes });
  return returnValue ?? null;
};

const TiesForm = ({ clashes }: { clashes: readonly TieClash[] }) => {
  const { t } = useTranslation("families");
  const [choices, setChoices] = useState(NO_CHOICES);
  return (
    <div className="flex flex-col gap-4">
      <div>
        <DialogTitle>{t("ties.title")}</DialogTitle>
        <DialogDescription>{t("ties.description")}</DialogDescription>
      </div>
      <TieQuestions choices={choices} clashes={clashes} onChoose={setChoices} />
      <div
        className="flex flex-wrap justify-end gap-2"
        data-slot="form-actions"
      >
        <DialogClose>{t("common:actions.cancel")}</DialogClose>
        <Button
          data-variant="solid"
          onClick={() => {
            tiesDialog.close({ returnValue: answersTo(clashes, choices) });
          }}
        >
          {t("ties.action")}
        </Button>
      </div>
    </div>
  );
};

/** Mounted once in the shell; `askTies` opens it. */
export const TiesDialog = () => (
  <Dialog controller={tiesDialog}>
    <DialogBackdrop />
    <DialogContent<readonly TieClash[]>>
      {({ payload }) => (payload ? <TiesForm clashes={payload} /> : null)}
    </DialogContent>
  </Dialog>
);
