import { Button } from "@ui-sdk/react/button";
import { ancestorsOf, firstGivenName } from "@urahn/core";
import type { TreeSnapshot } from "@urahn/core";
import type { TFunction } from "i18next";
import { XIcon } from "lucide-react";
import { useMemo, useState } from "react";

import { useTranslation } from "../../i18n";
import { useLabels } from "../../lib/labels";
import { useSnapshot } from "../../state/app";
import { Choice } from "./choice";
import { canStand, goneBy, levelOf, withBranch, withLevel } from "./families";
import type {
  Families,
  FamilyLevel,
  LeftBranch,
  LeftOut,
  MarriedFamily,
} from "./families";
import { SectionTitle, SwitchRow } from "./section-title";

/** The families that married in, and how a poster leaves some out. */
export interface KinScope {
  /** The person the families are seen from. */
  rootId: string;
  families: Families;
  left: LeftOut;
  onLeft: (left: LeftOut) => void;
  /**
   * The poster shows the families of the person's partners as well.
   * Elsewhere it shows the partners alone.
   */
  everyone: boolean;
  /** Not held to a degree of kinship: every other family is there too. */
  wide: boolean;
  /** The poster shows partners at all; one of ancestors has none. */
  partners: boolean;
}

type Labels = ReturnType<typeof useLabels>;

/** Listed at first; a large family has more, shown when asked for. */
const LISTED = 6;

/** The person's own partners: all of them, whom their own family is known or not. */
const ownFamilies = ({ families, partners }: KinScope) =>
  partners ? families.married.filter((family) => family.own.length > 0) : [];

/** Families further off, as far as there is anyone in them to leave out. */
const furtherFamilies = ({ everyone, families }: KinScope) =>
  everyone
    ? families.married.filter(
        (family) => family.own.length === 0 && family.others.length > 0
      )
    : [];

/** Those of them that stand on the poster, or would but for their switch. */
const otherFamilies = (kin: KinScope) =>
  kin.wide
    ? furtherFamilies(kin).filter((family) =>
        canStand(kin.families, family, kin.left)
      )
    : [];

/** Whether there is anything to choose, or anything chosen, on this poster. */
export const familiesShown = (kin: KinScope): boolean =>
  ownFamilies(kin).length > 0 ||
  furtherFamilies(kin).length > 0 ||
  kin.left.branches.length > 0 ||
  (kin.wide && kin.families.apart.length > 0);

/** Names in a row, "Britta, Mila und Theo". */
const listed = (names: readonly string[], locale: string): string =>
  new Intl.ListFormat(locale, { type: "conjunction" }).format(names);

/** The partners a family came with, by their names. */
const partnersNamed = (family: MarriedFamily, labels: Labels): string =>
  listed(
    family.partners.map((id) => labels.person(id, "short")),
    labels.locale
  );

const branchName = (
  { personId, way }: LeftBranch,
  labels: Labels,
  t: TFunction<"poster">
): string => t(`kin.branch.${way}`, { name: labels.person(personId, "short") });

/** What the section "Familien" says while closed: who is left out. */
export const familiesSummary = (
  kin: KinScope,
  labels: Labels,
  t: TFunction<"poster">
): string => {
  const words = [...ownFamilies(kin), ...otherFamilies(kin)].flatMap(
    (family) => {
      const level = levelOf(family, kin.left);
      if (!level || (level === "partner" && !kin.everyone)) {
        return [];
      }
      const name = partnersNamed(family, labels);
      return [
        level === "none"
          ? t("kin.without", { name })
          : t("kin.withoutFamily", { name }),
      ];
    }
  );
  for (const branch of kin.left.branches) {
    words.push(t("kin.without", { name: branchName(branch, labels, t) }));
  }
  if (kin.wide && kin.left.apart && kin.families.apart.length > 0) {
    words.push(t("kin.withoutApart"));
  }
  return words.length > 0 ? words.join(" · ") : t("kin.everyone");
};

/** The given names of persons in a row, for the short words of a choice. */
const givenNames = (
  snapshot: TreeSnapshot,
  personIds: readonly string[],
  labels: Labels
): string =>
  listed(
    personIds.map((id) => firstGivenName(snapshot, id) || labels.person(id)),
    labels.locale
  );

/** A partner of the person: with their family, alone, or not at all. */
const OwnFamily = ({
  family,
  kin,
}: {
  family: MarriedFamily;
  kin: KinScope;
}) => {
  const { t } = useTranslation("poster");
  const snapshot = useSnapshot();
  const labels = useLabels();
  const hasFamily = kin.everyone && family.others.length > 0;
  const level = levelOf(family, kin.left);
  const name = givenNames(snapshot, family.own, labels);
  const title = t("kin.familyOf", { name: partnersNamed(family, labels) });
  const words = {
    all: hasFamily ? t("kin.level.all") : t("kin.level.with", { name }),
    none: t("kin.level.none"),
    partner: t("kin.level.partner", { name }),
  };
  const values = hasFamily
    ? (["all", "partner", "none"] as const)
    : (["all", "none"] as const);
  // Their children with someone else belong to their family.
  const theirs = family.own.flatMap((id) =>
    (snapshot.familiesByPartner.get(id) ?? []).flatMap((familyId) =>
      (snapshot.childrenByFamily.get(familyId) ?? [])
        .map((child) => child.childId)
        .filter((childId) => family.others.includes(childId))
    )
  );
  const shown = level === "none" || (level && hasFamily) ? level : "all";
  const goneToo = [
    ...(shown === "none" ? family.shared : []),
    ...(shown !== "all" && hasFamily ? theirs : []),
  ];
  return (
    <div className="flex flex-col gap-1.5">
      <span className="flex items-baseline gap-2 text-sm font-medium">
        <span className="min-w-0 flex-1">{title}</span>
        {hasFamily && kin.wide ? (
          <span className="text-muted-foreground font-normal tabular-nums">
            {t("subtitle", { count: family.brought })}
          </span>
        ) : null}
      </span>
      <Choice
        label={title}
        nameOf={(value) => words[value]}
        onChange={(next: "all" | FamilyLevel) => {
          kin.onLeft(withLevel(kin.left, family, next === "all" ? null : next));
        }}
        value={shown}
        values={values}
      />
      {goneToo.length > 0 ? (
        <p className="text-muted-foreground m-0 text-xs">
          {t("kin.goneToo", {
            name: givenNames(snapshot, goneToo, labels),
          })}
        </p>
      ) : null}
    </div>
  );
};

/** Families of uncles', siblings' or children's partners, one switch each. */
const OtherFamilies = ({ kin }: { kin: KinScope }) => {
  const { t } = useTranslation("poster");
  const labels = useLabels();
  const [allListed, setAllListed] = useState(false);
  const others = otherFamilies(kin);
  const { apart } = kin.families;
  const loose = kin.wide && apart.length > 0;
  if (!kin.wide && furtherFamilies(kin).length > 0) {
    return (
      <p className="text-muted-foreground m-0 text-xs">
        {t("kin.narrow", {
          all: t("reach.all"),
          section: t("sections.scope"),
        })}
      </p>
    );
  }
  if (others.length === 0 && !loose) {
    return null;
  }
  return (
    <div className="flex flex-col gap-2">
      <SectionTitle>{t("kin.others")}</SectionTitle>
      {(allListed ? others : others.slice(0, LISTED)).map((family) => (
        <SwitchRow
          checked={levelOf(family, kin.left) === null}
          key={family.partners[0]}
          onChange={(next) => {
            kin.onLeft(withLevel(kin.left, family, next ? null : "partner"));
          }}
        >
          <span className="min-w-0 flex-1">
            {t("kin.familyOf", { name: partnersNamed(family, labels) })}
          </span>
          <span className="text-muted-foreground tabular-nums">
            {family.brought}
          </span>
        </SwitchRow>
      ))}
      {others.length > LISTED && !allListed ? (
        <Button
          className="self-start"
          data-variant="ghost"
          onClick={() => {
            setAllListed(true);
          }}
        >
          {t("kin.showAll", { count: others.length })}
        </Button>
      ) : null}
      {loose ? (
        <SwitchRow
          checked={!kin.left.apart}
          onChange={(next) => {
            kin.onLeft({ ...kin.left, apart: !next });
          }}
        >
          <span className="min-w-0 flex-1">
            {t("kin.apart", { name: labels.person(kin.rootId, "short") })}
          </span>
          <span className="text-muted-foreground tabular-nums">
            {apart.length}
          </span>
        </SwitchRow>
      ) : null}
    </div>
  );
};

/** What was left out on the poster itself, each with its way back. */
const LeftBranches = ({ kin }: { kin: KinScope }) => {
  const { t } = useTranslation("poster");
  const labels = useLabels();
  if (kin.left.branches.length === 0) {
    return <p className="text-muted-foreground m-0 text-xs">{t("kin.hint")}</p>;
  }
  return (
    <div className="flex flex-col gap-2">
      <SectionTitle>{t("kin.alsoLeft")}</SectionTitle>
      <ul className="m-0 flex list-none flex-wrap gap-1.5 p-0">
        {kin.left.branches.map((branch) => {
          const name = branchName(branch, labels, t);
          return (
            <li key={`${branch.way}:${branch.personId}`}>
              <Button
                aria-label={t("kin.showAgain", { name })}
                className="h-7 rounded-full ps-3 pe-2 text-xs"
                data-variant="outline"
                onClick={() => {
                  kin.onLeft(withBranch(kin.left, branch, false));
                }}
              >
                <span>{name}</span>
                <XIcon aria-hidden="true" />
              </Button>
            </li>
          );
        })}
      </ul>
    </div>
  );
};

/**
 * Whose relatives come on: the person's own partners first, each with
 * their family, alone or not at all, then the other families that married
 * in, and what was left out on the poster.
 */
export const FamiliesChoice = ({ kin }: { kin: KinScope }) => {
  const { t } = useTranslation("poster");
  const labels = useLabels();
  return (
    <>
      <p className="text-muted-foreground m-0 text-xs">
        {t("kin.from", { name: labels.person(kin.rootId, "short") })}
      </p>
      {ownFamilies(kin).map((family) => (
        <OwnFamily family={family} key={family.partners[0]} kin={kin} />
      ))}
      <OtherFamilies kin={kin} />
      <LeftBranches kin={kin} />
    </>
  );
};

/** Something the poster can leave out from the person pressed on it. */
export interface LeaveWay {
  key: "family" | "none" | "up" | "down" | "apart";
  label: string;
  /** Who would go, as far as they stand on the poster now. */
  personIds: ReadonlySet<string>;
  next: LeftOut;
}

const sameAs = (one: ReadonlySet<string>, other: ReadonlySet<string>) =>
  one.size === other.size && [...one].every((id) => other.has(id));

/** Everything the poster could leave out from a person, whom it is about. */
const waysFrom = (
  personId: string,
  kin: KinScope,
  snapshot: TreeSnapshot,
  labels: Labels,
  t: TFunction<"poster">
): Omit<LeaveWay, "personIds">[] => {
  const { everyone, families, left, rootId, wide } = kin;
  const name = labels.person(personId, "short");
  const family = families.married.find(
    ({ others, partners }) =>
      partners.includes(personId) || others.includes(personId)
  );
  const ways: Omit<LeaveWay, "personIds">[] = [];
  if (family && everyone) {
    ways.push({
      key: "family",
      label: t("kin.leave.family", { name: partnersNamed(family, labels) }),
      next: withLevel(left, family, "partner"),
    });
  }
  if (family?.own.includes(personId)) {
    ways.push({
      key: "none",
      label: t("kin.leave.persons", {
        name: givenNames(snapshot, [...family.own, ...family.shared], labels),
      }),
      next: withLevel(left, family, "none"),
    });
  }
  ways.push({
    key: "up",
    label: t("kin.leave.up", { name }),
    next: withBranch(left, { personId, way: "up" }, true),
  });
  if (!ancestorsOf(snapshot, rootId).has(personId)) {
    ways.push({
      key: "down",
      label: t("kin.leave.down", { name }),
      next: withBranch(left, { personId, way: "down" }, true),
    });
  }
  if (wide && families.apart.includes(personId)) {
    ways.push({
      key: "apart",
      label: t("kin.leave.apart", { name: labels.person(rootId, "short") }),
      next: { ...left, apart: true },
    });
  }
  return ways;
};

/**
 * What can be left out from the person pressed: the family they belong
 * to, themselves with the children they share, who came before or after
 * them. Only what takes someone off this poster, and nothing twice.
 */
export const useLeaveWays = (
  personId: string,
  kin: KinScope,
  drawn: ReadonlySet<string>
): LeaveWay[] => {
  const { t } = useTranslation("poster");
  const snapshot = useSnapshot();
  const labels = useLabels();
  return useMemo(() => {
    const ways: LeaveWay[] = [];
    if (personId === kin.rootId) {
      return ways;
    }
    for (const way of waysFrom(personId, kin, snapshot, labels, t)) {
      const gone = goneBy(snapshot, kin.rootId, kin.families, way.next);
      const personIds = new Set([...gone].filter((id) => drawn.has(id)));
      // Whose parents tie them to the poster would go with those parents.
      const past = way.key === "up" || way.key === "down";
      if (
        personIds.size > 0 &&
        !(past && gone.has(personId)) &&
        !ways.some((known) => sameAs(known.personIds, personIds))
      ) {
        ways.push({ ...way, personIds });
      }
    }
    return ways;
  }, [personId, kin, drawn, snapshot, labels, t]);
};
