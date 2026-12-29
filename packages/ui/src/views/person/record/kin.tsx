import { Switch, SwitchThumb } from "@ui-sdk/react/switch";
import {
  addChild,
  isTreatedAsLiving,
  partnershipOf,
  relationIn,
  removeChild,
  unionEndOf,
} from "@urahn/core";
import type { FamilyChild, LifeEvent, TreeSnapshot } from "@urahn/core";
import { ChevronRightIcon } from "lucide-react";
import { Fragment, useId, useMemo, useState } from "react";
import type { ReactNode } from "react";

import { FamilyLinkDialog } from "../../../components/editors/family-link-dialog";
import type { LinkRequest } from "../../../components/editors/family-plan";
import { RelationSelect } from "../../../components/editors/relation-select";
import { markFollowed, Morph, MorphLink } from "../../../components/morph";
import type { MorphAt } from "../../../components/morph";
import { useClaimEvidence } from "../../../components/panels/evidence";
import { PersonChip } from "../../../components/person-chip";
import { PlaceLine } from "../../../components/place-link";
import {
  Add,
  RemoveButton,
  RestoreButton,
} from "../../../components/record-field";
import type { RowState } from "../../../components/record-field";
import { RecordSection, useEditing } from "../../../components/record-page";
import { SortableItem } from "../../../components/sortable-list";
import { TermHint } from "../../../components/term-hint";
import type { Termed } from "../../../components/term-hint";
import { useTranslation } from "../../../i18n";
import { isExactEvent, yearOfEvent } from "../../../lib/event-year";
import { useLabels } from "../../../lib/labels";
import { listOf } from "../../../lib/lists";
import { contextOf, sexOf } from "../../../lib/roles";
import { change } from "../../../lib/run";
import { useSnapshot, useStoredSnapshot } from "../../../state/app";
import { formatRoute, recordRoute } from "../../../state/router";
import { useAgeLabel } from "../detail/age-label";
import { relationKey } from "../edit/draft";
import type { PersonDraft } from "../edit/draft";
import {
  ADULT_YEARS,
  ageAtUnion,
  birthSort,
  parentFamiliesOf,
  raisedIn,
  raisedLink,
  raisedTieOf,
  siblingGroupsOf,
  stepParentsOf,
  stepChildrenOf,
  stepSiblingsOf,
  stepTiesOf,
  unionsOf,
} from "../relatives";
import type { ParentFamily, SiblingGroups, StepTie, Union } from "../relatives";

export interface DraftProps {
  draft: PersonDraft;
  patch: (changes: Partial<PersonDraft>) => void;
}

type Ask = (request: LinkRequest) => void;

const toggled = (ids: readonly string[], id: string): string[] =>
  ids.includes(id) ? ids.filter((entry) => entry !== id) : [...ids, id];

/** A family as a profile shows it: the block its page opens from. */
const KIN_SLOT = "kin";

const kinMorph = (familyId: string) =>
  ({ id: familyId, section: "families", slot: KIN_SLOT }) satisfies MorphAt;

/** A quiet way on under a list of persons: words, then a chevron. */
export const WAY_ON =
  "text-muted-foreground hover:text-foreground flex h-(--urahn-control-height) items-center gap-0.5 self-start rounded-md text-xs no-underline hover:underline hover:underline-offset-2";

const FamilyLink = ({ familyId }: { familyId: string }) => {
  const { t } = useTranslation("persons");
  return (
    <a
      className={WAY_ON}
      href={formatRoute(recordRoute("families", familyId))}
      onClick={(event) => {
        markFollowed(event, kinMorph(familyId));
      }}
    >
      {t("family.openFamily")}
      <ChevronRightIcon aria-hidden="true" className="size-3.5" />
    </a>
  );
};

interface StagedProps {
  removed: boolean;
  removeLabel: string;
  restoreLabel: string;
  onToggle: () => void;
}

const StageButton = ({
  removed,
  removeLabel,
  restoreLabel,
  onToggle,
}: StagedProps) =>
  removed ? (
    <RestoreButton label={restoreLabel} onClick={onToggle} />
  ) : (
    <RemoveButton label={removeLabel} onClick={onToggle} />
  );

interface KinRowProps {
  personId: string;
  detail?: string;
  morphSlot: string;
  removed?: boolean;
  /** How the open draft differs in this row, see `useRowState`. */
  state?: RowState;
  /** What stands after the person while editing: a select, a field. */
  children?: ReactNode;
  /** The count of the row's own citations, in the column before `end`. */
  evidence?: ReactNode;
  /** The row's one button while editing, in the group's last column. */
  end?: ReactNode;
  /** What moves the row, in front of the person (`SortableHandle`). */
  handle?: ReactNode;
  /** A second line that belongs to the person, e.g. how they are related. */
  below?: ReactNode;
  /**
   * The row is an item of a `SortableList` under this key, moved by a
   * `SortableHandle` in `handle`.
   */
  sortKey?: string;
}

export const KinRow = ({
  personId,
  detail,
  morphSlot,
  removed = false,
  state,
  children,
  evidence,
  end,
  handle,
  below,
  sortKey,
}: KinRowProps) => {
  const person = (
    <div className="flex min-w-0 flex-wrap items-center gap-1">
      {handle ? <span className="-ms-2 flex shrink-0">{handle}</span> : null}
      <span
        className={`-ms-2 min-w-0 flex-1 basis-56 ${removed ? "line-through opacity-50" : ""}`}
      >
        <PersonChip
          className="w-full"
          detail={detail}
          morphSlot={morphSlot}
          personId={personId}
        />
      </span>
      {children}
    </div>
  );
  const content = (
    <>
      {end === undefined && !evidence ? (
        person
      ) : (
        <div className={KIN_ROW_END}>
          {person}
          <span
            className={`flex justify-center ${end === undefined ? "col-start-3 @2xl:col-start-2" : "col-start-2"}`}
          >
            {evidence}
          </span>
          {end === undefined ? null : (
            <span className="col-start-3 flex justify-center">{end}</span>
          )}
        </div>
      )}
      {below ? (
        <div className="text-muted-foreground ps-8 pb-1 text-xs empty:hidden">
          {below}
        </div>
      ) : null}
    </>
  );
  const row = removed ? "gone" : state;
  return sortKey === undefined ? (
    <li className="flex min-w-0 flex-col" data-row={row}>
      {content}
    </li>
  ) : (
    <SortableItem
      className="flex min-w-0 flex-col"
      data-row={row}
      value={sortKey}
    >
      {content}
    </SortableItem>
  );
};

interface KinListProps {
  /** One person per line, where a row carries more than the person. */
  stacked?: boolean;
  children: ReactNode;
}

/** The look of a `KinList`, for a list that renders its own element. */
export const kinListClass = (stacked: boolean): string =>
  `m-0 grid min-w-0 list-none gap-x-6 p-0 ${stacked ? "" : "@2xl:grid-cols-2"}`;

/** Persons side by side where there is room for two. */
export const KinList = ({ stacked = false, children }: KinListProps) => (
  <ul className={kinListClass(stacked)}>{children}</ul>
);

/*
 * Label, persons, the citation column and one button (D-102): the last two
 * are the columns every edited row of the page ends in. Where there is no
 * room for all side by side, label, mark and button share the first line
 * and the persons follow below. A group without mark and button lends
 * those columns to its rows, so a row's own button stands there too.
 */
const ROW =
  "grid min-w-0 grid-cols-[minmax(0,1fr)_auto_auto] @2xl:grid-cols-[8rem_minmax(0,1fr)_var(--row-evidence)_var(--row-end)] @2xl:items-start";
const ROW_LABEL = "col-start-1 row-start-1 flex min-w-0 flex-col @2xl:pe-6";
const ROW_PERSONS =
  "col-span-3 col-start-1 row-start-2 flex min-w-0 flex-col @2xl:col-start-2 @2xl:row-start-1";
const ROW_PERSONS_SHORT = `${ROW_PERSONS} @2xl:col-span-1 @2xl:pe-(--row-gap)`;
const ROW_EVIDENCE =
  "col-start-2 row-start-1 flex min-h-9 items-center justify-center @2xl:col-start-3";
const ROW_END =
  "col-start-3 row-start-1 flex min-h-9 items-center justify-center @2xl:col-start-4";
const ROW_PANEL = "col-span-3 col-start-1 @2xl:col-start-2";

/** A person's row with a citation mark or a button of its own, in the group's last columns. */
const KIN_ROW_END =
  "grid min-w-0 grid-cols-[minmax(0,1fr)_auto_var(--row-end)] items-center @2xl:grid-cols-[minmax(0,1fr)_var(--row-evidence)_var(--row-end)] [&>:first-child]:pe-(--row-gap)";

/*
 * A union's children stand one step in, under the partner's name: with
 * the label where it is a line of its own, else beside it, so the labels
 * keep one column. A hairline from the partner's portrait runs down beside
 * them, drawn piece by piece by what it passes: the line under the
 * partner's name (`UNION_LEAD`), then each group.
 */
const HAIRLINE = "before:bg-border relative before:absolute before:w-px";
const NESTED = `${HAIRLINE} ps-8 before:-top-1 before:bottom-0 before:left-3 @2xl:ps-0 @2xl:before:left-[8.75rem]`;
const NESTED_PERSONS = "@2xl:ps-8";
const UNION_LEAD = `${HAIRLINE} before:top-1 before:-bottom-2 before:-left-5`;

interface KinGroupProps extends Termed {
  /** How these persons are related: "Eltern", "Kinder". */
  title: string;
  /** These persons come from the ones in the row above: a union's children. */
  nested?: boolean;
  /** The count of the group's citations (`useClaimEvidence`). */
  evidence?: ReactNode;
  /** The one button that ends the group's row while editing. */
  action?: ReactNode;
  /** What the citation mark unfolds, as wide as persons and both columns. */
  panel?: ReactNode;
  /** Under the persons: the way to the family, or what adds to it. */
  foot?: ReactNode;
  children: ReactNode;
}

/** One kind of relatives: its name in front, the persons beside it. */
export const KinGroup = ({
  title,
  nested = false,
  term,
  evidence,
  action,
  panel,
  foot,
  children,
}: KinGroupProps) => {
  const id = useId();
  const ends = Boolean(evidence) || Boolean(action);
  return (
    <section aria-labelledby={id} className={`${ROW} ${nested ? NESTED : ""}`}>
      <div className={ROW_LABEL}>
        <div className="flex items-center">
          <h3
            className="record-label text-muted-foreground m-0 font-normal"
            id={id}
          >
            {title}
          </h3>
          <TermHint term={term} />
        </div>
      </div>
      <div
        className={`${ends ? ROW_PERSONS_SHORT : ROW_PERSONS} ${nested ? NESTED_PERSONS : ""}`}
      >
        {children}
        {foot}
      </div>
      {evidence ? <div className={ROW_EVIDENCE}>{evidence}</div> : null}
      {action ? <div className={ROW_END}>{action}</div> : null}
      {panel ? <div className={ROW_PANEL}>{panel}</div> : null}
    </section>
  );
};

/** What belongs to one family, set off from the next by a hairline. */
export const BLOCK =
  "border-border flex min-w-0 flex-col gap-1 border-t pt-3 first:border-t-0 first:pt-0";

interface ParentsProps extends DraftProps {
  family: ParentFamily;
  personId: string;
  ask: Ask;
}

const ParentsOf = ({ family, draft, patch, personId, ask }: ParentsProps) => {
  const { t } = useTranslation("persons");
  const editing = useEditing();
  const labels = useLabels();
  const removed = draft.removedChildLinks.includes(family.link.id);
  const names = family.parents
    .map((parent) => labels.person(parent.personId, "short"))
    .join(" & ");
  const evidence = useClaimEvidence(
    removed ? null : { id: family.link.id, kind: "family_child" },
    t("evidence.claim.parents")
  );
  let foot: ReactNode = <FamilyLink familyId={family.familyId} />;
  if (editing) {
    // A brother or sister joins these parents, not a family of their own.
    foot = removed ? null : (
      <Add
        label={t("family.addSibling")}
        onAdd={() => {
          ask({ familyId: family.familyId, kind: "sibling", personId });
        }}
      />
    );
  }
  return (
    <Morph at={kinMorph(family.familyId)} part="surface">
      <div className={BLOCK}>
        <KinGroup
          action={
            editing ? (
              <StageButton
                onToggle={() => {
                  patch({
                    removedChildLinks: toggled(
                      draft.removedChildLinks,
                      family.link.id
                    ),
                  });
                }}
                removed={removed}
                removeLabel={t("edit.family.leaveParents", { names })}
                restoreLabel={t("edit.family.restore", { name: names })}
              />
            ) : null
          }
          evidence={evidence.mark}
          foot={foot}
          panel={evidence.panel}
          title={t("family.parents")}
        >
          {/* With the relation beside each name, one parent fills a line. */}
          <KinList stacked={editing}>
            {family.parents.map((parent) => {
              const key = relationKey(family.link.id, parent.slot);
              const relation = draft.relations[key] ?? parent.relation;
              return (
                <KinRow
                  detail={
                    editing || relation === "biological"
                      ? undefined
                      : t(`domain:parentRelation.${relation}`)
                  }
                  key={parent.personId}
                  morphSlot={`parents:${family.familyId}`}
                  personId={parent.personId}
                  removed={removed}
                >
                  {editing && !removed ? (
                    <RelationSelect
                      label={t("family.relationTo", {
                        name: labels.person(parent.personId),
                      })}
                      onChange={(next) => {
                        patch({
                          relations: { ...draft.relations, [key]: next },
                        });
                      }}
                      value={relation}
                    />
                  ) : null}
                </KinRow>
              );
            })}
            {family.parents.length === 0 ? (
              <li className="record-label text-muted-foreground">
                {t("edit.family.noParentsInFamily")}
              </li>
            ) : null}
          </KinList>
        </KinGroup>
      </div>
    </Morph>
  );
};

const Siblings = ({ full, half }: SiblingGroups) => {
  const { t } = useTranslation("persons");
  const labels = useLabels();
  return (
    <div className={BLOCK}>
      <KinGroup title={t("family.siblings")}>
        <KinList>
          {full.map((siblingId) => (
            <KinRow key={siblingId} morphSlot="siblings" personId={siblingId} />
          ))}
          {half.map((sibling) => (
            <KinRow
              below={
                <p className="m-0 -mt-1">
                  {t("family.halfVia", {
                    name: sibling.sharedParentIds
                      .map((parentId) => labels.person(parentId, "short"))
                      .join(", "),
                  })}
                </p>
              }
              key={sibling.personId}
              morphSlot="siblings"
              personId={sibling.personId}
            />
          ))}
        </KinList>
      </KinGroup>
    </div>
  );
};

/** "aufgewachsen bei Christa Müller und Dieter Müller", by family. */
const useRaisedWords = (familyId: string): string => {
  const { t } = useTranslation("persons");
  const labels = useLabels();
  const partners = useSnapshot().partnersByFamily.get(familyId) ?? [];
  return t("family.raisedWith", {
    names: listOf(
      labels.locale,
      partners.map((partner) => labels.person(partner.personId, "short"))
    ),
  });
};

const isStored = (stored: TreeSnapshot, link: FamilyChild): boolean =>
  (stored.childrenByFamily.get(link.familyId) ?? []).some(
    (child) => child.id === link.id
  );

/**
 * Where a child grew up: with one parent and that parent's partner. The
 * same words on the pages of the child, the parent and the step-parent, and
 * while editing the same switch, which sets and takes back that the child
 * belongs to that family too. Part of the page's draft like every link; a
 * stored one is only staged, so switching back keeps its citations.
 */
const RaisedWith = ({
  tie,
  childId,
  draft,
  patch,
}: DraftProps & { tie: StepTie; childId: string }) => {
  const { t } = useTranslation("persons");
  const editing = useEditing();
  const labels = useLabels();
  const snapshot = useSnapshot();
  const saved = useStoredSnapshot();
  const { familyId, link, personId: stepParentId } = tie;
  const words = useRaisedWords(familyId);
  if (!editing) {
    return link ? (
      <MorphLink
        className="text-muted-foreground hover:text-foreground block no-underline first:-mt-1 hover:underline hover:underline-offset-2"
        id={familyId}
        section="families"
        slot={`raised:${childId}`}
      >
        {words}
      </MorphLink>
    ) : null;
  }
  const setRaised = (raised: boolean) => {
    if (link && isStored(saved, link)) {
      patch({
        removedChildLinks: raised
          ? draft.removedChildLinks.filter((id) => id !== link.id)
          : [...draft.removedChildLinks, link.id],
      });
      return;
    }
    void change((tx) => {
      if (link) {
        removeChild(tx, link.id);
      } else {
        addChild(
          tx,
          familyId,
          childId,
          raisedLink(snapshot, familyId, childId, stepParentId)
        );
      }
    });
  };
  return (
    <label className="flex w-fit items-center gap-2 py-0.5 pointer-coarse:min-h-11">
      <Switch
        aria-label={t("family.raisedWithLabel", {
          name: labels.person(childId),
          words,
        })}
        checked={link !== null && !draft.removedChildLinks.includes(link.id)}
        onCheckedChange={setRaised}
      >
        <SwitchThumb />
      </Switch>
      {words}
    </label>
  );
};

/**
 * How a child became a step-child by marriage alone: when the wedding was,
 * and the age then where the child was already grown up.
 */
const ByMarriage = ({
  marriage,
  childId,
}: {
  marriage: LifeEvent | undefined;
  childId: string;
}) => {
  const { t } = useTranslation("persons");
  const labels = useLabels();
  const snapshot = useSnapshot();
  const ageLabel = useAgeLabel();
  if (marriage?.type !== "marriage") {
    return null;
  }
  const date = labels.date(marriage.dateValue);
  const age = ageAtUnion(snapshot, marriage, childId);
  const adult = age !== null && age.minYears >= ADULT_YEARS;
  return (
    <p className="m-0 -mt-1">
      {adult
        ? t("family.stepByMarriageAdult", { age: ageLabel(age), date })
        : t("family.stepByMarriage", { date })}
    </p>
  );
};

/** Who reaches the person through someone else: "über Maria". */
const Via = ({ ids }: { ids: readonly string[] }) => {
  const { t } = useTranslation("persons");
  const labels = useLabels();
  return (
    <p className="m-0 -mt-1">
      {t("family.stepVia", {
        name: ids.map((id) => labels.person(id, "short")).join(", "),
      })}
    </p>
  );
};

/**
 * A step-parent on the child's page. Whoever the child grew up with is
 * recorded, so that can be cited here and the tie be named more closely
 * (adopted, foster child).
 */
const StepParentRow = ({
  personId,
  tie,
  draft,
  patch,
}: DraftProps & { personId: string; tie: StepTie }) => {
  const { t } = useTranslation("persons");
  const editing = useEditing();
  const labels = useLabels();
  const snapshot = useSnapshot();
  const { link } = tie;
  const removed = link !== null && draft.removedChildLinks.includes(link.id);
  const evidence = useClaimEvidence(
    link && !removed ? { id: link.id, kind: "family_child" } : null,
    t("evidence.claim.parents")
  );
  const partner = snapshot.partnersByFamily
    .get(tie.familyId)
    ?.find((entry) => entry.personId === tie.personId);
  const slot = partner?.slot === 2 ? 2 : 1;
  const key = link ? relationKey(link.id, slot) : "";
  return (
    <KinRow
      below={
        <>
          {/* Whom they grew up with names the parent between them too. */}
          {link && !editing ? null : <Via ids={tie.viaParentIds} />}
          <RaisedWith
            childId={personId}
            draft={draft}
            patch={patch}
            tie={tie}
          />
          {evidence.panel}
        </>
      }
      evidence={evidence.mark}
      morphSlot="step-parents"
      personId={tie.personId}
    >
      {editing && link && !removed ? (
        <RelationSelect
          label={t("family.relationTo", {
            name: labels.person(tie.personId),
          })}
          onChange={(next) => {
            patch({ relations: { ...draft.relations, [key]: next } });
          }}
          value={draft.relations[key] ?? relationIn(link, slot)}
        />
      ) : null}
    </KinRow>
  );
};

/**
 * Partners of a parent from their other unions, and those partners'
 * children: family by marriage, read from the tree, and those of them the
 * person grew up with.
 */
const StepRelatives = ({
  personId,
  parents,
  siblings,
  draft,
  patch,
}: DraftProps & {
  personId: string;
  parents: readonly StepTie[];
  siblings: readonly string[];
}) => {
  const { t } = useTranslation("persons");
  return (
    <div className={BLOCK}>
      {parents.length > 0 ? (
        <KinGroup term="stiefeltern" title={t("family.stepParents")}>
          <KinList stacked>
            {parents.map((tie) => (
              <StepParentRow
                draft={draft}
                key={`${tie.familyId}:${tie.personId}`}
                patch={patch}
                personId={personId}
                tie={tie}
              />
            ))}
          </KinList>
        </KinGroup>
      ) : null}
      {siblings.length > 0 ? (
        <KinGroup title={t("family.stepSiblings")}>
          <KinList>
            {siblings.map((siblingId) => (
              <KinRow
                key={siblingId}
                morphSlot="step-siblings"
                personId={siblingId}
              />
            ))}
          </KinList>
        </KinGroup>
      ) : null}
    </div>
  );
};

/**
 * Under a partner's name, what is known of the couple in one line: since
 * when they are together, the wedding, and how it ended. The row's title
 * says who the partner is, not what the union is (D-186), so a marriage
 * without a wedding on record and a civil union are named here. A start
 * that is not exact, or without a date, is named as the event it is instead
 * of pressed into "since".
 */
const UnionLine = ({
  union,
  leads,
}: {
  union: Union;
  /** Whether children stand below, so the hairline to them passes here. */
  leads: boolean;
}) => {
  const { t } = useTranslation("persons");
  const labels = useLabels();
  const snapshot = useSnapshot();
  const { familyId, marriage, type } = union;
  const together = partnershipOf(snapshot, familyId);
  const ending = unionEndOf(snapshot, familyId);
  const wed = marriage?.type === "marriage";
  const dated = (event: LifeEvent): string =>
    `${labels.event(event)} ${labels.date(event.dateValue)}`.trim();
  const parts: { key: string; content: ReactNode }[] = [];
  if (type === "civil_union" || (type === "marriage" && !wed)) {
    parts.push({ content: t(`domain:familyTitle.${type}`), key: "kind" });
  }
  if (together) {
    const lasts =
      !ending &&
      (snapshot.partnersByFamily.get(familyId) ?? []).every((partner) =>
        isTreatedAsLiving(snapshot, partner.personId)
      );
    const since = lasts ? "family.togetherSince" : "family.togetherFrom";
    parts.push({
      content: isExactEvent(together)
        ? t(since, { year: yearOfEvent(together) })
        : dated(together),
      key: "together",
    });
  }
  if (marriage) {
    parts.push({
      content: (
        <PlaceLine
          parts={[
            wed
              ? `∞ ${labels.date(marriage.dateValue)}`.trim()
              : dated(marriage),
            { levels: 1, placeId: marriage.placeId },
          ]}
          slot={`union:${familyId}`}
        />
      ),
      key: "wedding",
    });
  }
  if (ending) {
    parts.push({ content: dated(ending), key: "ending" });
  }
  return parts.length === 0 ? null : (
    <p className={`m-0 -mt-1 text-pretty ${leads ? UNION_LEAD : ""}`}>
      {parts.map((part, index) => (
        <Fragment key={part.key}>
          {index > 0 ? " · " : null}
          {part.content}
        </Fragment>
      ))}
    </p>
  );
};

interface UnionBlockProps {
  familyId: string;
  children: ReactNode;
}

/** A union with all who belong to it, and the way to its family last. */
const UnionBlock = ({ familyId, children }: UnionBlockProps) => {
  const editing = useEditing();
  return (
    <Morph at={kinMorph(familyId)} part="surface">
      <div className={BLOCK}>
        {children}
        {editing ? null : (
          <div className="@2xl:ps-32">
            <FamilyLink familyId={familyId} />
          </div>
        )}
      </div>
    </Morph>
  );
};

interface UnionProps extends DraftProps {
  personId: string;
  union: Union;
  ask: Ask;
}

const UnionOf = ({ personId, union, draft, patch, ask }: UnionProps) => {
  const { t } = useTranslation("persons");
  const editing = useEditing();
  const labels = useLabels();
  const snapshot = useSnapshot();
  const stepChildren = useMemo(
    () => stepChildrenOf(snapshot, personId, union),
    [snapshot, personId, union]
  );
  // A child with a family of its own elsewhere stands there, not here too:
  // with the step-parent as a step-child, with the parent among the
  // children of that union.
  const [raised, kids, ties] = useMemo(() => {
    const step = raisedIn(union);
    const tied = new Map(
      union.children.flatMap((child) => {
        const tie = raisedTieOf(snapshot, child);
        return tie ? [[child.childId, tie] as const] : [];
      })
    );
    return [
      step.filter((child) => !tied.has(child.childId)),
      union.children.filter(
        (child) => !(step.includes(child) || tied.has(child.childId))
      ),
      step.flatMap((child) => tied.get(child.childId) ?? []),
    ];
  }, [snapshot, union]);
  // In one order, so a row stays where it is when its switch is pressed.
  const stepRows = [
    ...ties.map((tie) => ({ childId: tie.link.childId, tie: tie as StepTie })),
    ...stepChildren.map((childId) => ({
      childId,
      tie: {
        familyId: union.familyId,
        link: null,
        personId,
        viaParentIds: union.partnerId ? [union.partnerId] : [],
      } satisfies StepTie,
    })),
  ].toSorted(
    (a, b) => birthSort(snapshot, a.childId) - birthSort(snapshot, b.childId)
  );
  const raisedWords = useRaisedWords(union.familyId);
  const otherSlot = union.slot === 1 ? 2 : 1;
  const rowId = union.partnerRowId ?? "";
  const left = draft.removedPartnerRows.includes(rowId);
  const partner = union.partnerId
    ? labels.person(union.partnerId, "short")
    : t("family.unknownPartner");
  const { marriage } = union;
  // Children get a row of their own when there are any, or one can be added.
  const showChildren = kids.length > 0 || (editing && !left);
  const linkRow = (child: FamilyChild, below: ReactNode, detail?: string) => {
    const gone = draft.removedChildLinks.includes(child.id);
    const name = labels.person(child.childId);
    return (
      <KinRow
        below={below}
        detail={detail}
        key={child.id}
        morphSlot={`children:${union.familyId}`}
        personId={child.childId}
        end={
          editing ? (
            <StageButton
              onToggle={() => {
                patch({
                  removedChildLinks: toggled(draft.removedChildLinks, child.id),
                });
              }}
              removed={gone}
              removeLabel={t("family.removeChild.label", { name })}
              restoreLabel={t("edit.family.restore", { name })}
            />
          ) : undefined
        }
        removed={gone}
      />
    );
  };
  // A child's relation to the person, and a line where they are the
  // partner's step-child.
  const kidRow = (child: FamilyChild) => {
    const own = relationIn(child, union.slot);
    const stepOfPartner =
      union.partnerId && relationIn(child, otherSlot) === "step" ? (
        <p className="m-0 -mt-1">{t("family.stepOf", { name: partner })}</p>
      ) : null;
    const detail =
      own === "biological" ? undefined : t(`domain:parentRelation.${own}`);
    // The other families of the person this child grew up in, or could have.
    const elsewhere = stepTiesOf(snapshot, child.childId).filter(
      (tie) =>
        tie.familyId !== union.familyId && tie.viaParentIds.includes(personId)
    );
    return linkRow(
      child,
      stepOfPartner || elsewhere.length > 0 ? (
        <>
          {stepOfPartner}
          {elsewhere.map((tie) => (
            <RaisedWith
              childId={child.childId}
              draft={draft}
              key={tie.familyId}
              patch={patch}
              tie={tie}
            />
          ))}
        </>
      ) : null,
      detail
    );
  };
  const adds = left ? null : (
    <div className="flex flex-wrap gap-x-3">
      <Add
        label={t("family.addChild")}
        onAdd={() => {
          ask({ familyId: union.familyId, kind: "child", personId });
        }}
      />
      {union.partnerId ? null : (
        <Add
          label={t("edit.links.partnerInUnion")}
          onAdd={() => {
            ask({ familyId: union.familyId, kind: "partner", personId });
          }}
        />
      )}
    </div>
  );
  const hasNested = showChildren || stepRows.length > 0 || raised.length > 0;
  const evidence = useClaimEvidence(
    left ? null : { id: union.familyId, kind: "family" },
    t("evidence.claim.union", { name: partner })
  );
  const action =
    editing && rowId ? (
      <StageButton
        onToggle={() => {
          patch({
            removedPartnerRows: toggled(draft.removedPartnerRows, rowId),
          });
        }}
        removed={left}
        removeLabel={t("edit.family.leaveUnion", { name: partner })}
        restoreLabel={t("edit.family.restore", { name: partner })}
      />
    ) : null;
  return (
    <UnionBlock familyId={union.familyId}>
      <KinGroup
        action={action}
        evidence={evidence.mark}
        panel={evidence.panel}
        title={t("graph:circle.kin.partner", {
          context: contextOf(sexOf(snapshot, union.partnerId ?? "")),
        })}
      >
        <KinList stacked>
          {union.partnerId ? (
            <KinRow
              below={<UnionLine leads={hasNested} union={union} />}
              morphSlot={`partner:${union.familyId}`}
              personId={union.partnerId}
              removed={left}
            />
          ) : (
            <li className="text-muted-foreground ps-8">
              <span className="record-label">{partner}</span>
              <div className="text-xs">
                <UnionLine leads={false} union={union} />
              </div>
            </li>
          )}
        </KinList>
      </KinGroup>
      {showChildren ? (
        <KinGroup
          foot={editing ? adds : null}
          nested
          title={t("family.children")}
        >
          <KinList stacked={editing || kids.length === 1}>
            {kids.map(kidRow)}
          </KinList>
        </KinGroup>
      ) : null}
      {stepRows.length > 0 || raised.length > 0 ? (
        <KinGroup nested title={t("family.stepChildren")}>
          <KinList stacked>
            {raised.map((child) =>
              linkRow(child, <p className="m-0 -mt-1">{raisedWords}</p>)
            )}
            {stepRows.map(({ childId, tie }) => (
              <KinRow
                below={
                  <>
                    {tie.link ? null : (
                      <ByMarriage childId={childId} marriage={marriage} />
                    )}
                    {left ? null : (
                      <RaisedWith
                        childId={childId}
                        draft={draft}
                        patch={patch}
                        tie={tie}
                      />
                    )}
                  </>
                }
                key={childId}
                morphSlot={`step-children:${union.familyId}`}
                personId={childId}
              />
            ))}
          </KinList>
        </KinGroup>
      ) : null}
    </UnionBlock>
  );
};

/**
 * The nearest relatives of a person, row by row: parents, siblings, and
 * each union with its children. Two persons stand side by side where
 * there is room, so a large family stays short. While editing,
 * links are taken off here and relatives are added through the person
 * search; what adds one stands in one line below. A child of a union is
 * added under that union; once there is one, the line below offers a
 * child from another relationship, in a union of its own.
 */
export const PersonKin = ({
  personId,
  draft,
  patch,
}: DraftProps & { personId: string }) => {
  const { t } = useTranslation("persons");
  const editing = useEditing();
  const snapshot = useSnapshot();
  const [request, setRequest] = useState<LinkRequest | null>(null);
  const families = useMemo(
    // Where the person grew up with a step-parent stands under those.
    () =>
      parentFamiliesOf(snapshot, personId).filter(
        (family) => !raisedTieOf(snapshot, family.link)
      ),
    [snapshot, personId]
  );
  const siblings = useMemo(
    () => siblingGroupsOf(snapshot, personId),
    [snapshot, personId]
  );
  const unions = useMemo(
    () => unionsOf(snapshot, personId),
    [snapshot, personId]
  );
  const stepParents = useMemo(
    () => stepParentsOf(snapshot, personId),
    [snapshot, personId]
  );
  const stepTies = useMemo(
    () => stepTiesOf(snapshot, personId),
    [snapshot, personId]
  );
  const stepSiblings = useMemo(
    () => stepSiblingsOf(snapshot, personId, stepParents, siblings),
    [snapshot, personId, stepParents, siblings]
  );
  // The unions the draft keeps: beside them a child is of another one.
  const kept = unions.filter(
    (union) => !draft.removedPartnerRows.includes(union.partnerRowId ?? "")
  );
  const isEmpty = families.length === 0 && unions.length === 0;
  if (isEmpty && !editing) {
    return null;
  }
  return (
    <RecordSection title={t("family.title")}>
      {isEmpty ? null : (
        <div className="flex min-w-0 flex-col gap-3">
          {families.map((family) => (
            <ParentsOf
              ask={setRequest}
              draft={draft}
              family={family}
              key={family.familyId}
              patch={patch}
              personId={personId}
            />
          ))}
          {siblings.full.length > 0 || siblings.half.length > 0 ? (
            <Siblings {...siblings} />
          ) : null}
          {stepTies.length > 0 || stepSiblings.length > 0 ? (
            <StepRelatives
              draft={draft}
              parents={stepTies}
              patch={patch}
              personId={personId}
              siblings={stepSiblings}
            />
          ) : null}
          {unions.map((union) => (
            <UnionOf
              ask={setRequest}
              draft={draft}
              key={union.familyId}
              patch={patch}
              personId={personId}
              union={union}
            />
          ))}
        </div>
      )}
      {editing ? (
        <div className="flex flex-wrap gap-x-3">
          <Add
            label={t("family.addParent")}
            onAdd={() => {
              setRequest({ kind: "parent", personId });
            }}
            short={t("family.addShort.parent")}
          />
          <Add
            label={t("family.addPartner")}
            onAdd={() => {
              setRequest({ kind: "partner", personId });
            }}
            short={t("family.addShort.partner")}
          />
          <Add
            label={t(
              kept.length === 0 ? "family.addChild" : "family.addChildApart"
            )}
            onAdd={() => {
              setRequest({ kind: "child", personId });
            }}
            short={unions.length === 0 ? t("family.addShort.child") : undefined}
          />
        </div>
      ) : null}
      <FamilyLinkDialog
        onClose={() => {
          setRequest(null);
        }}
        request={request}
      />
    </RecordSection>
  );
};
