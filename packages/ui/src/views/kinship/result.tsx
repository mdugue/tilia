import { Toggle, ToggleGroup } from "@ui-sdk/react/toggle";
import {
  buildPathDiagram,
  findRelations,
  MAX_KINSHIP_STEPS,
  relationFacts,
  relationKey,
  relationKind,
  relationTerm,
  reversePath,
  sharedDescent,
} from "@urahn/core";
import type { Relation, RelationFacts } from "@urahn/core";
import { useMemo, useState } from "react";

import { PersonChip } from "../../components/person-chip";
import { useLocale, useTranslation } from "../../i18n";
import { useLabels } from "../../lib/labels";
import { useSnapshot } from "../../state/app";
import { PathDiagramView } from "./path-diagram";
import { Stage } from "./stage";
import type { StageProps } from "./stage";

export interface Pair {
  fromId: string;
  toId: string;
}

export interface Kinship {
  relations: Relation[];
  /** The relationship shown; `undefined` where the two are not related. */
  selected: Relation | undefined;
  select: (key: string) => void;
  facts: RelationFacts | null;
  share: number;
}

/** Every way the pair is related, and the one the page shows. */
export const useKinship = ({ fromId, toId }: Pair): Kinship => {
  const snapshot = useSnapshot();
  const relations = useMemo(
    () => findRelations(snapshot, fromId, toId),
    [snapshot, fromId, toId]
  );
  const share = useMemo(
    () => sharedDescent(snapshot, fromId, toId),
    [snapshot, fromId, toId]
  );
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const selected =
    relations.find((relation) => relationKey(relation) === selectedKey) ??
    relations[0];
  const facts = useMemo(
    () => (selected ? relationFacts(selected) : null),
    [selected]
  );
  return { facts, relations, select: setSelectedKey, selected, share };
};

/** "B ist Cousine von A" and the other way round. */
export const useSentences = (
  { fromId, toId }: Pair,
  relation: Relation
): { forward: string; backward: string; term: string } => {
  const { t } = useTranslation("kinship");
  const labels = useLabels();
  const locale = useLocale();
  const nameA = labels.person(fromId);
  const nameB = labels.person(toId);
  const term = relationTerm(relation.path, locale);
  return {
    backward: t("headline", {
      a: nameB,
      b: nameA,
      term: relationTerm(reversePath(relation), locale),
    }),
    forward: t("headline", { a: nameA, b: nameB, term }),
    term,
  };
};

interface RelationChoiceProps {
  kinship: Kinship;
}

/**
 * What tells two entries of the choice apart: the kind of relationship, or,
 * where two ways carry the same term, the ancestors each one runs through.
 */
const useSecondLines = (relations: Relation[]): string[] => {
  const { t } = useTranslation("kinship");
  const locale = useLocale();
  const labels = useLabels();
  const terms = relations.map((relation) =>
    relationTerm(relation.path, locale)
  );
  const ways = relations.map((relation) =>
    buildPathDiagram(relation)
      .persons.filter(
        (person) => person.role === "link" || person.role === "apex"
      )
      .map((person) => person.personId)
  );
  return relations.map((relation, index) => {
    const twins = ways.filter(
      (_, other) => other !== index && terms[other] === terms[index]
    );
    // The first person on this way whom the ways with the same term avoid.
    const own = ways[index]?.find((personId) =>
      twins.every((way) => !way.includes(personId))
    );
    if (twins.length > 0 && own) {
      return t("relationships.via", { name: labels.person(own, "short") });
    }
    return t(`facts.kind.${relationKind(relation)}`);
  });
};

/** Where two persons are related in more than one way: which one is shown. */
export const RelationChoice = ({ kinship }: RelationChoiceProps) => {
  const { t } = useTranslation("kinship");
  const locale = useLocale();
  const { relations, selected } = kinship;
  const seconds = useSecondLines(relations);
  if (relations.length < 2 || !selected) {
    return null;
  }
  const selectedKey = relationKey(selected);
  return (
    <div className="flex flex-col items-center gap-2">
      <p className="text-muted-foreground m-0 text-sm">
        {t("relationships.title", { count: relations.length })}
      </p>
      <ToggleGroup
        aria-label={t("relationships.label")}
        className="flex flex-wrap justify-center gap-1.5"
        onValueChange={(value: string[]) => {
          const next = value.find((key) => key !== selectedKey);
          if (next) {
            kinship.select(next);
          }
        }}
        value={[selectedKey]}
      >
        {relations.map((relation, index) => {
          const key = relationKey(relation);
          return (
            <Toggle
              className="h-auto min-h-9 max-w-full flex-wrap justify-center gap-x-2 gap-y-0 rounded-full px-3.5 py-1 whitespace-normal max-md:rounded-2xl"
              key={key}
              value={key}
            >
              <span className="font-medium">
                {relationTerm(relation.path, locale)}
              </span>
              <span className="text-xs opacity-70">{seconds[index]}</span>
            </Toggle>
          );
        })}
      </ToggleGroup>
    </div>
  );
};

interface Figure {
  key: string;
  value: string;
  label: string;
}

/** The numbers of one relationship, as the family page shows its own. */
export const useFigures = (
  { fromId, toId }: Pair,
  facts: RelationFacts,
  share: number
): Figure[] => {
  const { t } = useTranslation("kinship");
  const labels = useLabels();
  const locale = useLocale();
  const figures: Figure[] = [];
  if (facts.up > 0) {
    figures.push({
      key: "up",
      label: t("figures.up", { name: labels.person(fromId, "short") }),
      value: t("figures.generations", { count: facts.up }),
    });
  }
  if (facts.down > 0) {
    figures.push({
      key: "down",
      label: t("figures.down", { name: labels.person(toId, "short") }),
      value: t("figures.generations", { count: facts.down }),
    });
  }
  if (share > 0) {
    figures.push({
      key: "share",
      label: t("facts.share"),
      value: new Intl.NumberFormat(locale, {
        maximumFractionDigits: 2,
        style: "percent",
      }).format(share),
    });
  }
  if (facts.degree !== null) {
    figures.push({
      key: "degree",
      label: t("figures.degreeLabel"),
      value: t("figures.degree", { degree: facts.degree }),
    });
  }
  return figures;
};

export const Figures = ({ figures }: { figures: Figure[] }) =>
  figures.length === 0 ? null : (
    <dl className="border-border m-0 grid grid-cols-2 gap-x-6 gap-y-4 border-y py-5 sm:grid-cols-4">
      {figures.map((figure) => (
        <div
          className="flex flex-col-reverse justify-end gap-0.5"
          key={figure.key}
        >
          <dt className="text-muted-foreground text-xs text-pretty">
            {figure.label}
          </dt>
          <dd className="font-display m-0 text-xl leading-tight font-semibold tracking-tight tabular-nums">
            {figure.value}
          </dd>
        </div>
      ))}
    </dl>
  );

/** Half kinship and links that are not by birth, said in a line each. */
export const Notes = ({ facts }: { facts: RelationFacts }) => {
  const { t } = useTranslation("kinship");
  if (!(facts.half || facts.nonBiological)) {
    return null;
  }
  return (
    <div className="flex flex-col gap-1 text-sm">
      {facts.half ? (
        <p className="text-muted-foreground m-0">{t("facts.half")}</p>
      ) : null}
      {facts.nonBiological ? (
        <p className="text-warning m-0">{t("facts.nonBiological")}</p>
      ) : null}
    </div>
  );
};

export const CommonAncestors = ({ ids }: { ids: string[] }) => (
  <ul className="m-0 flex flex-wrap gap-x-6 gap-y-1 p-0">
    {ids.map((personId) => (
      <li className="list-none" key={personId}>
        <PersonChip morphSlot="kinship-common" personId={personId} />
      </li>
    ))}
  </ul>
);

const Heading = ({ children }: { children: string }) => (
  <h2 className="font-display m-0 text-lg font-semibold tracking-tight">
    {children}
  </h2>
);

type Update = StageProps["update"];

/**
 * Beyond this a term ("Ehemann der Adoptivtochter des Onkels 2. Grades
 * …") would fill the stage; it then names the kind, and the sentence under
 * the stage says the term in full.
 */
const LONG_TERM = 24;

interface RelatedProps {
  pair: Pair;
  kinship: Kinship;
  relation: Relation;
  facts: RelationFacts;
  update: Update;
}

const Related = ({ pair, kinship, relation, facts, update }: RelatedProps) => {
  const { t } = useTranslation("kinship");
  const sentences = useSentences(pair, relation);
  const figures = useFigures(pair, facts, kinship.share);
  return (
    <>
      <Stage
        {...pair}
        term={
          sentences.term.length > LONG_TERM
            ? t(`facts.kind.${facts.kind}`)
            : sentences.term
        }
        update={update}
      />
      <div className="flex flex-col items-center gap-1 text-center">
        <p className="m-0 text-base text-pretty">{sentences.forward}</p>
        <p className="text-muted-foreground m-0 text-sm text-pretty">
          {sentences.backward}
        </p>
      </div>
      <div className="flex justify-center">
        <RelationChoice kinship={kinship} />
      </div>
      <section className="flex flex-col gap-3">
        <Heading>{t("path.title")}</Heading>
        <PathDiagramView relation={relation} />
        <Notes facts={facts} />
      </section>
      <Figures figures={figures} />
      {facts.kind === "blood" && facts.commonAncestorIds.length > 0 ? (
        <section className="flex flex-col gap-2">
          <Heading>{t("facts.commonAncestors")}</Heading>
          <CommonAncestors ids={facts.commonAncestorIds} />
        </section>
      ) : null}
    </>
  );
};

/** Result for one pair; mount with a key so the selection resets. */
export const KinshipResult = ({
  update,
  ...pair
}: Pair & { update: Update }) => {
  const { t } = useTranslation("kinship");
  const kinship = useKinship(pair);
  const { selected, facts } = kinship;
  if (selected && facts) {
    return (
      <Related
        facts={facts}
        kinship={kinship}
        pair={pair}
        relation={selected}
        update={update}
      />
    );
  }
  return (
    <>
      <Stage {...pair} term={null} update={update} />
      <div className="flex flex-col items-center gap-1 text-center">
        <h2 className="font-display m-0 text-2xl font-semibold tracking-tight">
          {t("notRelated.title")}
        </h2>
        <p className="text-muted-foreground m-0 max-w-prose text-sm text-pretty">
          {t("notRelated.description", { count: MAX_KINSHIP_STEPS })}{" "}
          {t("notRelated.hint")}
        </p>
      </div>
    </>
  );
};
