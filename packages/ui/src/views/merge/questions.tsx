import { Button } from "@ui-sdk/react/button";
import type { TreeSnapshot } from "@urahn/core";
import { CheckIcon } from "lucide-react";
import { useCallback } from "react";

import { VirtualList } from "../../components/data-table/virtual-list";
import { Highlight } from "../../components/highlight";
import { PersonTextView } from "../../components/person-text";
import { useTranslation } from "../../i18n";
import { forgetAnswer, setApart, setSame } from "../../state/merging";
import type { MergeAnswers } from "../../state/merging";
import type { Question } from "./model";
import { Lead } from "./parts";
import { useMergeWords } from "./words";
import type { PersonFact } from "./words";

const QUESTION_HEIGHT = 260;

/** Fewer questions than this are answered one by one. */
const MANY_QUESTIONS = 3;

interface AnswerButtonProps {
  children: string;
  isChosen: boolean;
  onPress: () => void;
}

/** An answer that is given or not; pressed again, it is taken back. */
const AnswerButton = ({ children, isChosen, onPress }: AnswerButtonProps) => (
  <Button
    aria-pressed={isChosen}
    className={isChosen ? "bg-accent-soft text-primary" : ""}
    onClick={onPress}
  >
    {isChosen ? <CheckIcon aria-hidden="true" /> : null}
    {children}
  </Button>
);

interface PersonCardProps {
  heading: string;
  snapshot: TreeSnapshot;
  personId: string;
  facts: readonly PersonFact[];
  /** What the other side says; what differs from it stands out. */
  other: readonly PersonFact[];
  children?: React.ReactNode;
}

const PersonCard = ({
  heading,
  snapshot,
  personId,
  facts,
  other,
  children,
}: PersonCardProps) => {
  const words = useMergeWords();
  const said = facts.filter(({ value }) => value !== "");
  return (
    <div className="bg-surface flex min-w-0 flex-col gap-2 rounded-xl p-3">
      <div className="flex min-w-0 flex-col gap-0.5">
        <span className="text-muted-foreground text-xs">{heading}</span>
        <PersonTextView
          name={<Highlight text={words.person(snapshot, personId)} />}
          sex={snapshot.persons.get(personId)?.sex}
        />
      </div>
      {said.length > 0 ? (
        <dl className="m-0 grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-1 text-sm">
          {said.map(({ key, label, says, value }) => {
            const theirs = other.find((fact) => fact.key === key)?.says;
            const differs = Boolean(theirs) && theirs !== says;
            return (
              <div className="contents" key={key}>
                <dt className="text-muted-foreground">{label}</dt>
                <dd
                  className={`m-0 min-w-0 break-words ${differs ? "font-medium" : ""}`}
                >
                  {value}
                </dd>
              </div>
            );
          })}
        </dl>
      ) : null}
      {children ? <div className="mt-auto pt-1">{children}</div> : null}
    </div>
  );
};

interface QuestionCardProps {
  question: Question;
  here: TreeSnapshot;
  incoming: TreeSnapshot;
  answers: MergeAnswers;
}

/** A person of the file beside who they may be here. */
const QuestionCard = ({
  question,
  here,
  incoming,
  answers,
}: QuestionCardProps) => {
  const { t } = useTranslation("transfer");
  const words = useMergeWords();
  const { hereIds, incomingId, pairedTo, reason, xref } = question;
  const isApart = answers.apart.has(xref);
  // An answer shows at once; who was found through one, once it is worked out.
  const chosen = answers.same.get(xref) ?? (isApart ? null : pairedTo);
  const theirs = words.facts(incoming, incomingId);
  const [only] = hereIds;
  const isSingle = hereIds.length === 1 && only !== undefined;
  const choose = (hereId: string) => () => {
    if (answers.same.get(xref) === hereId) {
      forgetAnswer(xref);
    } else {
      setSame([[xref, hereId]]);
    }
  };
  const apart = (
    <AnswerButton
      isChosen={isApart}
      onPress={() => {
        setApart(xref, !isApart);
      }}
    >
      {isSingle ? t("merge.ask.two") : t("merge.ask.noneOfThem")}
    </AnswerButton>
  );
  return (
    <fieldset className="border-border m-0 flex min-w-0 flex-col gap-3 border-0 border-b p-0 py-5">
      <legend className="sr-only">{words.person(incoming, incomingId)}</legend>
      <p className="m-0 text-sm text-pretty">
        {t(`merge.ask.reason.${reason}`)}
      </p>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,17rem),1fr))] gap-2">
        <PersonCard
          facts={theirs}
          heading={t("merge.fromFile")}
          other={isSingle ? words.facts(here, only) : []}
          personId={incomingId}
          snapshot={incoming}
        />
        {hereIds.map((hereId) => (
          <PersonCard
            facts={words.facts(here, hereId)}
            heading={t("merge.here")}
            key={hereId}
            other={theirs}
            personId={hereId}
            snapshot={here}
          >
            {isSingle ? null : (
              <AnswerButton
                isChosen={chosen === hereId}
                onPress={choose(hereId)}
              >
                {t("merge.ask.same")}
              </AnswerButton>
            )}
          </PersonCard>
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        {isSingle ? (
          <AnswerButton isChosen={chosen === only} onPress={choose(only)}>
            {t("merge.ask.same")}
          </AnswerButton>
        ) : null}
        {apart}
      </div>
    </fieldset>
  );
};

interface QuestionsProps {
  questions: readonly Question[];
  here: TreeSnapshot;
  incoming: TreeSnapshot;
  answers: MergeAnswers;
}

/** The persons only the user can tell: the same one, or two. */
export const Questions = ({
  questions,
  here,
  incoming,
  answers,
}: QuestionsProps) => {
  const { t } = useTranslation("transfer");
  const words = useMergeWords();
  const findText = useCallback(
    ({ incomingId }: Question) => words.person(incoming, incomingId),
    [words, incoming]
  );
  const askedAbout = new Map<string, number>();
  for (const hereId of questions.flatMap(({ hereIds }) => hereIds)) {
    askedAbout.set(hereId, (askedAbout.get(hereId) ?? 0) + 1);
  }
  // One date apart, the rest alike: a slip of the pen, as a rule. Where two
  // of the file may be the one here, only the user can tell which.
  const likely = questions.filter(
    ({ hereIds: [hereId, another], isOpen, reason }) =>
      isOpen &&
      hereId !== undefined &&
      another === undefined &&
      askedAbout.get(hereId) === 1 &&
      (reason === "birth" || reason === "death")
  );
  return (
    <>
      <Lead
        action={
          likely.length >= MANY_QUESTIONS ? (
            <Button
              onClick={() => {
                setSame(
                  likely.flatMap(({ hereIds: [hereId], xref }) =>
                    hereId ? [[xref, hereId] as const] : []
                  )
                );
              }}
            >
              {t("merge.ask.all")}
            </Button>
          ) : null
        }
      >
        {t("merge.ask.lead")}
      </Lead>
      <div className="min-h-0 flex-1">
        <VirtualList
          findText={findText}
          isMeasured
          itemHeight={QUESTION_HEIGHT}
          itemKey={({ incomingId }: Question) => incomingId}
          items={questions}
          label={t("merge.tabs.ask")}
          restoreKey={null}
          renderItem={(question: Question) => (
            <QuestionCard
              answers={answers}
              here={here}
              incoming={incoming}
              question={question}
            />
          )}
        />
      </div>
    </>
  );
};
