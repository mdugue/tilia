import { Button } from "@ui-sdk/react/button";
import {
  ancestorsOf,
  childrenOf,
  firstGivenName,
  partnersOf,
} from "@urahn/core";
import type { TreeSnapshot } from "@urahn/core";
import type { TFunction } from "i18next";
import { XIcon } from "lucide-react";
import { useMemo, useState } from "react";

import { useTranslation } from "../../i18n";
import { useLabels } from "../../lib/labels";
import { listOf } from "../../lib/lists";
import { useSnapshot } from "../../state/app";
import { Choice } from "./choice";
import {
  canStand,
  familiesBehind,
  goneBy,
  levelOf,
  withBranch,
  withLevel,
} from "./families";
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
  /** Who stays away by what was chosen. */
  gone: ReadonlySet<string>;
  /** Who would be on the poster with no one left out. */
  there: TreeSnapshot;
  /** The poster draws the person's own partners. */
  partners: boolean;
  /** The poster draws the person's children. */
  children: boolean;
}

type Labels = ReturnType<typeof useLabels>;

/** Listed at first; a large family has more, shown when asked for. */
const LISTED = 6;

/** Those of them who can be on this poster at all. */
const present = ({ there }: KinScope, ids: readonly string[]): string[] =>
  ids.filter((id) => there.persons.has(id));

/**
 * The person's own partners, whether or not their own family is known, as
 * far as leaving them out takes anyone off this poster: them or a child.
 */
const ownFamilies = (kin: KinScope): MarriedFamily[] => {
  const partners = new Set(
    partnersOf(kin.there, kin.rootId).map(({ partnerId }) => partnerId)
  );
  return kin.families.married.filter(
    (family) =>
      (kin.partners && family.own.some((id) => partners.has(id))) ||
      (kin.children && present(kin, family.shared).length > 0)
  );
};

/** Of these, whose switch does something on this poster now. */
const standing = (kin: KinScope, families: readonly MarriedFamily[]) =>
  kin.everyone
    ? families.filter(
        (family) =>
          family.own.length === 0 &&
          present(kin, family.others).length > 0 &&
          canStand(family, kin.left)
      )
    : [];

/** The families further off, but for those that hang on an own partner's. */
const otherFamilies = (kin: KinScope): MarriedFamily[] => {
  const nested = new Set(
    ownFamilies(kin).flatMap((family) => familiesBehind(kin.families, family))
  );
  return standing(
    kin,
    kin.families.married.filter((family) => !nested.has(family))
  );
};

/** Whom no tie leads to; a poster held to a degree has none of them. */
const looseOnes = (kin: KinScope) =>
  kin.everyone ? present(kin, kin.families.apart) : [];

/** Everyone a partner brings, those behind their family included. */
const broughtBy = (kin: KinScope, family: MarriedFamily): string[] =>
  present(kin, [
    ...family.others,
    ...familiesBehind(kin.families, family).flatMap(({ others, partners }) => [
      ...partners,
      ...others,
    ]),
  ]);

/** Whether anyone but their children comes with a partner. */
const bringsFamily = (kin: KinScope, family: MarriedFamily): boolean => {
  const line = new Set(family.line);
  return kin.everyone && broughtBy(kin, family).some((id) => !line.has(id));
};

/** Whether there is anything to choose, or anything chosen, on this poster. */
export const familiesShown = (kin: KinScope): boolean =>
  ownFamilies(kin).length > 0 ||
  otherFamilies(kin).length > 0 ||
  looseOnes(kin).length > 0 ||
  kin.left.branches.length > 0;

/** So many partners a family is named by; the others are counted. */
const NAMED = 2;

/**
 * The partners a family came with, by their names: the person's own where
 * it has one. Families that married each other often share many.
 */
const partnersNamed = (
  family: MarriedFamily,
  labels: Labels,
  t: TFunction<"poster">
): string => {
  const partners = family.own.length > 0 ? family.own : family.partners;
  const more = partners.length > NAMED + 1 ? partners.length - NAMED : 0;
  const names = partners
    .slice(0, more > 0 ? NAMED : partners.length)
    .map((id) => labels.person(id, "short"));
  return listOf(
    labels.locale,
    more > 0 ? [...names, t("kin.more", { count: more })] : names
  );
};

const branchName = (
  { personId, way }: LeftBranch,
  labels: Labels,
  t: TFunction<"poster">
): string => t(`kin.branch.${way}`, { name: labels.person(personId, "short") });

/** Who is left out, in the words the closed section says. */
export const familiesSummary = (
  kin: KinScope,
  labels: Labels,
  t: TFunction<"poster">
): string[] => {
  const words: string[] = [];
  for (const family of ownFamilies(kin)) {
    const level = levelOf(family, kin.left);
    const name = partnersNamed(family, labels, t);
    if (level === "none") {
      words.push(t("kin.without", { name }));
    } else if (level === "partner" && bringsFamily(kin, family)) {
      words.push(t("kin.withoutFamily", { name }));
    }
  }
  for (const family of standing(kin, kin.families.married)) {
    if (levelOf(family, kin.left)) {
      const name = partnersNamed(family, labels, t);
      words.push(t("kin.withoutFamily", { name }));
    }
  }
  for (const branch of kin.left.branches) {
    words.push(t("kin.without", { name: branchName(branch, labels, t) }));
  }
  if (kin.left.apart && looseOnes(kin).length > 0) {
    words.push(t("kin.withoutApart"));
  }
  return words;
};

/** The given names of persons in a row, for the short words of a choice. */
const givenNames = (
  snapshot: TreeSnapshot,
  personIds: readonly string[],
  labels: Labels
): string =>
  listOf(
    labels.locale,
    personIds.map((id) => firstGivenName(snapshot, id) || labels.person(id))
  );

/** One switch for each family, the first few until all are asked for. */
const FamilySwitches = ({
  kin,
  families,
}: {
  kin: KinScope;
  families: readonly MarriedFamily[];
}) => {
  const { t } = useTranslation("poster");
  const labels = useLabels();
  const [allListed, setAllListed] = useState(false);
  return (
    <>
      {(allListed ? families : families.slice(0, LISTED)).map((family) => (
        <SwitchRow
          checked={levelOf(family, kin.left) === null}
          key={family.partners[0]}
          onChange={(next) => {
            kin.onLeft(withLevel(kin.left, family, next ? null : "partner"));
          }}
        >
          <span className="min-w-0 flex-1">
            {t("kin.familyOf", { name: partnersNamed(family, labels, t) })}
          </span>
          <span className="text-muted-foreground tabular-nums">
            {broughtBy(kin, family).length}
          </span>
        </SwitchRow>
      ))}
      {families.length > LISTED && !allListed ? (
        <Button
          className="self-start"
          data-variant="ghost"
          onClick={() => {
            setAllListed(true);
          }}
        >
          {t("kin.showAll", { count: families.length })}
        </Button>
      ) : null}
    </>
  );
};

/** Who goes along when a partner stays away: the children of theirs. */
const GoneToo = ({ family }: { family: MarriedFamily }) => {
  const { t } = useTranslation("poster");
  const snapshot = useSnapshot();
  const labels = useLabels();
  const children = new Set(
    family.own.flatMap((id) =>
      childrenOf(snapshot, id).map(({ childId }) => childId)
    )
  );
  return children.size > 0 ? (
    <p className="text-muted-foreground m-0 text-xs">
      {t("kin.goneToo", { name: givenNames(snapshot, [...children], labels) })}
    </p>
  ) : null;
};

/**
 * A partner of the person who brings a family: with all of it, with their
 * children alone, or not at all. The families that hang on it stand below.
 */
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
  const level = levelOf(family, kin.left) ?? "all";
  const name = givenNames(snapshot, family.own, labels);
  const title = t("kin.familyOf", { name: partnersNamed(family, labels, t) });
  const hasChildren = family.shared.length + family.line.length > 0;
  const words = {
    all: t("kin.level.all"),
    none: t("kin.level.none"),
    partner: hasChildren
      ? t("kin.level.children", { name })
      : t("kin.level.partner", { name }),
  };
  const shown = broughtBy(kin, family).filter((id) => !kin.gone.has(id));
  const behind = standing(kin, familiesBehind(kin.families, family));
  return (
    <div className="flex flex-col gap-1.5">
      <span className="flex items-baseline gap-2 text-sm font-medium">
        <span className="min-w-0 flex-1">{title}</span>
        <span className="text-muted-foreground font-normal tabular-nums">
          {t("subtitle", { count: shown.length })}
        </span>
      </span>
      <Choice
        label={title}
        nameOf={(value) => words[value]}
        onChange={(next: "all" | FamilyLevel) => {
          kin.onLeft(withLevel(kin.left, family, next === "all" ? null : next));
        }}
        value={level}
        values={["all", "partner", "none"] as const}
      />
      {level === "none" ? <GoneToo family={family} /> : null}
      {behind.length > 0 ? (
        <div className="border-border ms-2 mt-1 flex flex-col gap-2 border-s ps-3">
          <FamilySwitches families={behind} kin={kin} />
        </div>
      ) : null}
    </div>
  );
};

/** A partner whose family is not known, or not on this kind of poster. */
const OwnPartner = ({
  family,
  kin,
}: {
  family: MarriedFamily;
  kin: KinScope;
}) => {
  const { t } = useTranslation("poster");
  const labels = useLabels();
  const level = levelOf(family, kin.left);
  const away = level === "none";
  // Their family may be left out on a poster of everyone: that stays so.
  const [narrowed, setNarrowed] = useState(false);
  return (
    <div className="flex flex-col gap-1.5">
      <SwitchRow
        checked={!away}
        onChange={(next) => {
          const back = narrowed ? "partner" : null;
          setNarrowed(level === "partner");
          kin.onLeft(withLevel(kin.left, family, next ? back : "none"));
        }}
      >
        <span className="min-w-0 flex-1">
          {partnersNamed(family, labels, t)}
        </span>
      </SwitchRow>
      {away ? <GoneToo family={family} /> : null}
    </div>
  );
};

/** The person's own partners, each with what they bring. */
const OwnFamilies = ({ kin }: { kin: KinScope }) => {
  const { t } = useTranslation("poster");
  const own = ownFamilies(kin);
  if (own.length === 0) {
    return null;
  }
  return (
    <div className="flex flex-col gap-3">
      <SectionTitle>{t("kin.own")}</SectionTitle>
      {own.map((family) =>
        bringsFamily(kin, family) ? (
          <OwnFamily family={family} key={family.partners[0]} kin={kin} />
        ) : (
          <OwnPartner family={family} key={family.partners[0]} kin={kin} />
        )
      )}
    </div>
  );
};

/** Families of uncles', siblings' or children's partners, one switch each. */
const OtherFamilies = ({ kin }: { kin: KinScope }) => {
  const { t } = useTranslation("poster");
  const labels = useLabels();
  const others = otherFamilies(kin);
  const loose = looseOnes(kin);
  if (others.length === 0 && loose.length === 0) {
    return null;
  }
  return (
    <div className="flex flex-col gap-2">
      <SectionTitle>{t("kin.others")}</SectionTitle>
      <FamilySwitches families={others} kin={kin} />
      {loose.length > 0 ? (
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
            {loose.length}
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
 * their family, then the other families that married in, and what was
 * left out on the poster.
 */
export const FamiliesChoice = ({ kin }: { kin: KinScope }) => (
  <>
    <OwnFamilies kin={kin} />
    <OtherFamilies kin={kin} />
    <LeftBranches kin={kin} />
  </>
);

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
  const { everyone, families, left, rootId } = kin;
  const name = labels.person(personId, "short");
  const family = families.married.find(
    ({ others, partners }) =>
      partners.includes(personId) || others.includes(personId)
  );
  const ways: Omit<LeaveWay, "personIds">[] = [];
  if (family && everyone) {
    ways.push({
      key: "family",
      label: t("kin.leave.family", { name: partnersNamed(family, labels, t) }),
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
  if (looseOnes(kin).includes(personId)) {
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
