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
import type { ReactNode } from "react";

import { Figures } from "../../components/figures";
import type { Figure } from "../../components/figures";
import { PersonChip } from "../../components/person-chip";
import { useLocale, useTranslation } from "../../i18n";
import { useLabels } from "../../lib/labels";
import { useSnapshot } from "../../state/app";
import { PathDiagramView } from "./path-diagram";
import { Stage } from "./stage";
import type { StageProps } from "./stage";

interface Pair {
  fromId: string;
  toId: string;
}

interface Kinship {
  relations: Relation[];
  /** The relationship shown; `undefined` where the two are not related. */
  selected: Relation | undefined;
  select: (key: string) => void;
  share: number;
}

/** Every way the pair is related, and the one the page shows. */
const useKinship = (pair: Pair | null): Kinship => {
  const snapshot = useSnapshot();
  const fromId = pair?.fromId ?? null;
  const toId = pair?.toId ?? null;
  const relations = useMemo(
    () => (fromId && toId ? findRelations(snapshot, fromId, toId) : []),
    [snapshot, fromId, toId]
  );
  const share = useMemo(
    () => (fromId && toId ? sharedDescent(snapshot, fromId, toId) : 0),
    [snapshot, fromId, toId]
  );
  // The way chosen belongs to its pair: another pair starts at its first way.
  const pairKey = `${fromId}:${toId}`;
  const [choice, setChoice] = useState<{ pairKey: string; key: string }>();
  const selectedKey = choice?.pairKey === pairKey ? choice.key : null;
  const selected =
    relations.find((relation) => relationKey(relation) === selectedKey) ??
    relations[0];
  const select = (key: string) => {
    setChoice({ key, pairKey });
  };
  return { relations, select, selected, share };
};

/** "B ist Cousine von A" and the other way round. */
const useSentences = (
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
const useChoices = (
  relations: Relation[]
): { term: string; second: string }[] => {
  const { t } = useTranslation("kinship");
  const locale = useLocale();
  const labels = useLabels();
  return useMemo(() => {
    if (relations.length < 2) {
      return [];
    }
    const terms = relations.map((relation) =>
      relationTerm(relation.path, locale)
    );
    const ways = relations.map(
      (relation) =>
        new Set(
          buildPathDiagram(relation)
            .persons.filter(
              (person) => person.role === "link" || person.role === "apex"
            )
            .map((person) => person.personId)
        )
    );
    return relations.map((relation, index) => {
      const term = terms[index] ?? "";
      const twins = ways.filter(
        (_, other) => other !== index && terms[other] === term
      );
      // The first person on this way whom the ways with the same term avoid.
      const own = [...(ways[index] ?? [])].find((personId) =>
        twins.every((way) => !way.has(personId))
      );
      const second =
        twins.length > 0 && own
          ? t("relationships.via", { name: labels.person(own, "short") })
          : t(`facts.kind.${relationKind(relation)}`);
      return { second, term };
    });
  }, [relations, locale, labels, t]);
};

/** Where two persons are related in more than one way: which one is shown. */
const RelationChoice = ({ kinship }: RelationChoiceProps) => {
  const { t } = useTranslation("kinship");
  const { relations, selected } = kinship;
  const choices = useChoices(relations);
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
              <span className="font-medium">{choices[index]?.term}</span>
              <span className="text-xs opacity-70">
                {choices[index]?.second}
              </span>
            </Toggle>
          );
        })}
      </ToggleGroup>
    </div>
  );
};

/** The numbers of one relationship, as the family page shows its own. */
const useFigures = (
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
      term: "verwandtschaftsgrad",
      value: t("figures.degree", { degree: facts.degree }),
    });
  }
  return figures;
};

/** Half kinship and links that are not by birth, said in a line each. */
const Notes = ({ facts }: { facts: RelationFacts }) => {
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

const CommonAncestors = ({ ids }: { ids: string[] }) => (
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
}

/** Everything under the stage once the two are related. */
const Related = ({ pair, kinship, relation }: RelatedProps) => {
  const { t } = useTranslation("kinship");
  const facts = useMemo(() => relationFacts(relation), [relation]);
  const sentences = useSentences(pair, relation);
  const figures = useFigures(pair, facts, kinship.share);
  return (
    <>
      <div className="flex flex-col items-center gap-1 text-center">
        <p className="m-0 text-base text-pretty">{sentences.forward}</p>
        <p className="text-muted-foreground m-0 text-sm text-pretty">
          {sentences.backward}
        </p>
      </div>
      <RelationChoice kinship={kinship} />
      <section className="flex flex-col gap-3">
        <Heading>{t("path.title")}</Heading>
        <PathDiagramView
          key={`${pair.fromId}:${pair.toId}:${relationKey(relation)}`}
          relation={relation}
        />
        <Notes facts={facts} />
      </section>
      {figures.length > 0 ? <Figures figures={figures} /> : null}
      {facts.kind === "blood" && facts.commonAncestorIds.length > 0 ? (
        <section className="flex flex-col gap-2">
          <Heading>{t("facts.commonAncestors")}</Heading>
          <CommonAncestors ids={facts.commonAncestorIds} />
        </section>
      ) : null}
    </>
  );
};

const NotRelated = () => {
  const { t } = useTranslation("kinship");
  return (
    <div className="flex flex-col items-center gap-1 text-center">
      <h2 className="font-display m-0 text-2xl font-semibold tracking-tight">
        {t("notRelated.title")}
      </h2>
      <p className="text-muted-foreground m-0 max-w-prose text-sm text-pretty">
        {t("notRelated.description", { count: MAX_KINSHIP_STEPS })}{" "}
        {t("notRelated.hint")}
      </p>
    </div>
  );
};

/** Said when A and B are one person; an empty place asks for one by itself. */
const SameHint = () => {
  const { t } = useTranslation("kinship");
  return (
    <p className="text-muted-foreground m-0 max-w-prose self-center text-center text-sm text-pretty">
      {t("empty.sameHint")}
    </p>
  );
};

interface KinshipResultProps extends StageProps {
  /** Left out while A or B is missing, or both are the same person. */
  pair: Pair | null;
}

/**
 * The stage and what it shows for the pair. The stage stays mounted while
 * the pair changes, so the button just used keeps the focus.
 */
export const KinshipResult = ({
  pair,
  fromId,
  toId,
  update,
}: Omit<KinshipResultProps, "term">) => {
  const { t } = useTranslation("kinship");
  const locale = useLocale();
  const kinship = useKinship(pair);
  const { selected } = kinship;
  let term: string | null = null;
  if (selected) {
    const full = relationTerm(selected.path, locale);
    term =
      full.length > LONG_TERM
        ? t(`facts.kind.${relationKind(selected)}`)
        : full;
  }
  let body: ReactNode = null;
  if (fromId !== null && fromId === toId) {
    body = <SameHint />;
  } else if (pair && selected) {
    body = <Related kinship={kinship} pair={pair} relation={selected} />;
  } else if (pair) {
    body = <NotRelated />;
  }
  return (
    <>
      <Stage fromId={fromId} term={term} toId={toId} update={update} />
      {body}
    </>
  );
};
