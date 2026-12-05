import type { DiagramLink, PathDiagram, Sex } from "@urahn/core";
import { ArrowDownIcon, ArrowUpIcon } from "lucide-react";
import { Fragment } from "react";

import { useTranslation } from "../../i18n";
import { useSnapshot } from "../../state/app";
import { Tile } from "./path-tile";

type Step = "parent" | "child" | "partner";

const WORDS = {
  child: { F: "daughter", M: "son", other: "child" },
  parent: { F: "mother", M: "father", other: "parent" },
  partner: { F: "wife", M: "husband", other: "partner" },
} as const;

const wordFor = (step: Step, sex: Sex | undefined) => {
  const words = WORDS[step];
  if (sex === "F") {
    return words.F;
  }
  return sex === "M" ? words.M : words.other;
};

interface StepOf {
  step: Step;
  link: DiagramLink;
}

/** How the next person on the path is linked to the one before. */
const stepBetween = (
  links: DiagramLink[],
  fromId: string,
  toId: string
): StepOf | null => {
  for (const link of links) {
    if (link.kind === "couple") {
      const pair = new Set([link.fromId, link.toId]);
      if (pair.has(fromId) && pair.has(toId)) {
        return { link, step: "partner" };
      }
    } else if (link.childId === fromId && link.parentIds.includes(toId)) {
      return { link, step: "parent" };
    } else if (link.childId === toId && link.parentIds.includes(fromId)) {
      return { link, step: "child" };
    }
  }
  return null;
};

const ICON_CLASS = "size-3.5";

/** Between two persons: which way the path goes and what the next one is. */
const StepLine = ({ step, sex }: { step: StepOf | null; sex?: Sex }) => {
  const { t } = useTranslation("kinship");
  let icon = <span className="text-sm leading-none">·</span>;
  if (step?.step === "parent") {
    icon = <ArrowUpIcon className={ICON_CLASS} />;
  } else if (step?.step === "child") {
    icon = <ArrowDownIcon className={ICON_CLASS} />;
  } else if (step?.step === "partner") {
    icon = <span className="text-sm leading-none">∞</span>;
  }
  const relation = step?.link.kind === "parent" ? step.link.relation : null;
  return (
    <li className="text-muted-foreground relative flex list-none items-center gap-2 py-1.5 ps-[0.875rem] text-xs">
      {/* The rail runs through the portraits above and below. */}
      <span
        aria-hidden="true"
        className="bg-muted-foreground/40 absolute inset-y-0 start-[1.625rem] w-px"
      />
      <span
        aria-hidden="true"
        className="bg-surface border-border relative flex size-6 items-center justify-center rounded-full border"
      >
        {icon}
      </span>
      {step ? <span>{t(`path.step.${wordFor(step.step, sex)}`)}</span> : null}
      {relation ? (
        <span className="border-warning/40 bg-warning-soft text-warning rounded-full border px-1.5 leading-4">
          {t(`domain:parentRelation.${relation}`)}
        </span>
      ) : null}
    </li>
  );
};

/**
 * The path as a list of steps, for a phone: a path that winds through many
 * columns has no room on its screen, and read from top to bottom it needs
 * none. Each step says which way it goes and what the next person is.
 */
export const RouteList = ({
  diagram,
  label,
}: {
  diagram: PathDiagram;
  label: string;
}) => {
  const snapshot = useSnapshot();
  return (
    <ol
      aria-label={label}
      className="bg-surface border-border m-0 flex flex-col rounded-2xl border p-3"
    >
      {diagram.persons.map((person, index) => {
        const before = diagram.persons[index - 1];
        return (
          <Fragment key={person.personId}>
            {before ? (
              <StepLine
                sex={snapshot.persons.get(person.personId)?.sex}
                step={stepBetween(
                  diagram.links,
                  before.personId,
                  person.personId
                )}
              />
            ) : null}
            <li className="flex h-[4.75rem] list-none">
              <Tile person={person} />
            </li>
          </Fragment>
        );
      })}
    </ol>
  );
};
