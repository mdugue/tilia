import { birthOf, deathOf, parentsOf } from "@tilia/core";
import type { LifeEvent, ParentRelation } from "@tilia/core";
import { Button } from "@ui-sdk/react/button";
import {
  BabyIcon,
  FileTextIcon,
  HeartIcon,
  LocateFixedIcon,
  UsersIcon,
} from "lucide-react";
import type { ReactNode } from "react";

import { markMorph, treeSlot } from "../../../components/morph";
import { Section } from "../../../components/page";
import { PersonChip } from "../../../components/person-chip";
import { SexDot } from "../../../components/person-text";
import { useTranslation } from "../../../i18n";
import { useLabels } from "../../../lib/labels";
import { useSnapshot } from "../../../state/app";
import { navigate } from "../../../state/router";
import { openNewPerson } from "../../../state/ui";
import type { BranchDirection, GraphPerson } from "../model/types";
import { selectInGraph, setBranch } from "./state";
import { UnionGlyph } from "./union-node";

const TOUCH = "max-md:min-h-11";
const EMPTY: readonly never[] = [];

const selectPerson = (personId: string): void => {
  selectInGraph({ kind: "person", personId });
};

const Fact = ({
  label,
  event,
}: {
  label: string;
  event: LifeEvent | undefined;
}) => {
  const { t } = useTranslation("graph");
  const labels = useLabels();
  const text = [labels.date(event?.dateValue), labels.place(event?.placeId, 2)]
    .filter(Boolean)
    .join(" · ");
  return (
    <>
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="min-w-0">{text || t("common:none")}</dd>
    </>
  );
};

/** Only non-biological relations are worth a remark. */
const useRelationDetail = (): ((
  relation: ParentRelation
) => string | undefined) => {
  const { t } = useTranslation("graph");
  return (relation) =>
    relation === "biological"
      ? undefined
      : t(`domain:parentRelation.${relation}`);
};

interface BranchToggleProps {
  direction: BranchDirection;
  person: GraphPerson;
  hidden: boolean;
  expanded: boolean;
  labels: { show: string; hide: string };
}

const BranchToggle = ({
  direction,
  person,
  hidden,
  expanded,
  labels,
}: BranchToggleProps) => {
  if (!hidden && !expanded) {
    return null;
  }
  return (
    <Button
      className={TOUCH}
      onClick={() => {
        setBranch(direction, person.personId, hidden);
      }}
    >
      {hidden ? labels.show : labels.hide}
    </Button>
  );
};

const AddButtons = ({ personId }: { personId: string }) => {
  const { t } = useTranslation("graph");
  return (
    <Section title={t("card.add")}>
      <div className="flex flex-wrap gap-2">
        <Button
          className={TOUCH}
          onClick={() => {
            openNewPerson({ childId: personId, kind: "parent-of" });
          }}
        >
          <UsersIcon aria-hidden="true" />
          {t("card.addParent")}
        </Button>
        <Button
          className={TOUCH}
          onClick={() => {
            openNewPerson({ kind: "partner-of", personId });
          }}
        >
          <HeartIcon aria-hidden="true" />
          {t("card.addPartner")}
        </Button>
        <Button
          className={TOUCH}
          onClick={() => {
            openNewPerson({ kind: "child-of-person", parentId: personId });
          }}
        >
          <BabyIcon aria-hidden="true" />
          {t("card.addChild")}
        </Button>
      </div>
    </Section>
  );
};

const ParentList = ({ personId }: { personId: string }) => {
  const { t } = useTranslation("graph");
  const snapshot = useSnapshot();
  const relationDetail = useRelationDetail();
  const parents = parentsOf(snapshot, personId);
  if (parents.length === 0) {
    return null;
  }
  return (
    <Section title={t("card.parents")}>
      <ul className="-mx-2 flex flex-col">
        {parents.map((link) => (
          <li key={`${link.familyId}:${link.parentId}`}>
            <PersonChip
              className={`w-full ${TOUCH}`}
              personId={link.parentId}
              detail={relationDetail(link.relation)}
              onSelect={selectPerson}
            />
          </li>
        ))}
      </ul>
    </Section>
  );
};

interface PersonDetailsProps {
  personId: string;
  /** The node in the current graph, when the person is shown. */
  node: GraphPerson | undefined;
  isFocus: boolean;
  onFocusPerson: (personId: string) => void;
}

export const PersonDetails = ({
  personId,
  node,
  isFocus,
  onFocusPerson,
}: PersonDetailsProps) => {
  const { t } = useTranslation("graph");
  const snapshot = useSnapshot();
  const labels = useLabels();
  const sex = snapshot.persons.get(personId)?.sex ?? "U";
  const summary = [
    t(`domain:sex.${sex}`),
    labels.lifespan(personId),
    isFocus ? t("card.isFocus") : "",
  ].filter(Boolean);
  return (
    <>
      <p className="text-muted-foreground flex items-center gap-2 text-sm">
        <SexDot sex={sex} />
        {summary.join(" · ")}
      </p>
      <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">
        <Fact label={t("card.born")} event={birthOf(snapshot, personId)} />
        <Fact label={t("card.died")} event={deathOf(snapshot, personId)} />
      </dl>
      <div className="flex flex-wrap gap-2">
        <Button
          className={TOUCH}
          data-variant="solid"
          onClick={() => {
            if (node) {
              markMorph(personId, treeSlot(node.id));
            }
            navigate({ id: personId, view: "person" });
          }}
        >
          <FileTextIcon aria-hidden="true" />
          {t("card.openPerson")}
        </Button>
        <Button
          className={TOUCH}
          disabled={isFocus}
          focusableWhenDisabled
          onClick={() => {
            onFocusPerson(personId);
          }}
        >
          <LocateFixedIcon aria-hidden="true" />
          {t("card.focusHere")}
        </Button>
        {node ? (
          <>
            <BranchToggle
              direction="up"
              person={node}
              hidden={node.hasHiddenParents}
              expanded={node.parentsExpanded}
              labels={{
                hide: t("card.collapseParents"),
                show: t("card.expandParents"),
              }}
            />
            <BranchToggle
              direction="down"
              person={node}
              hidden={node.hasHiddenChildren}
              expanded={node.childrenExpanded}
              labels={{
                hide: t("card.collapseChildren"),
                show: t("card.expandChildren"),
              }}
            />
          </>
        ) : null}
      </div>
      <ParentList personId={personId} />
      <AddButtons personId={personId} />
    </>
  );
};

const ChipList = ({ children }: { children: ReactNode }) => (
  <ul className="-mx-2 flex flex-col">{children}</ul>
);

export const UnionDetails = ({ familyId }: { familyId: string }) => {
  const { t } = useTranslation("graph");
  const snapshot = useSnapshot();
  const relationDetail = useRelationDetail();
  const family = snapshot.families.get(familyId);
  const partners = snapshot.partnersByFamily.get(familyId) ?? EMPTY;
  const children = snapshot.childrenByFamily.get(familyId) ?? EMPTY;
  const marriage = (snapshot.eventsByFamily.get(familyId) ?? EMPTY).find(
    (event) => event.type === "marriage"
  );
  return (
    <>
      <p className="text-muted-foreground flex items-center gap-2 text-sm">
        <UnionGlyph type={family?.type ?? "unknown"} />
        {t("card.unionTitle")}
      </p>
      <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">
        <Fact label={t("card.married")} event={marriage} />
      </dl>
      <Section title={t("card.partners")}>
        {partners.length === 0 ? (
          <p className="text-muted-foreground text-sm">
            {t("card.noPartners")}
          </p>
        ) : (
          <ChipList>
            {partners.map((partner) => (
              <li key={partner.personId}>
                <PersonChip
                  className={`w-full ${TOUCH}`}
                  personId={partner.personId}
                  onSelect={selectPerson}
                />
              </li>
            ))}
          </ChipList>
        )}
      </Section>
      {children.length === 0 ? null : (
        <Section title={t("card.children")}>
          <ChipList>
            {children.map((child) => (
              <li key={child.childId}>
                <PersonChip
                  className={`w-full ${TOUCH}`}
                  personId={child.childId}
                  detail={relationDetail(
                    child.relationToPartner1 === "biological"
                      ? child.relationToPartner2
                      : child.relationToPartner1
                  )}
                  onSelect={selectPerson}
                />
              </li>
            ))}
          </ChipList>
        </Section>
      )}
      <div>
        <Button
          className={TOUCH}
          data-variant="solid"
          onClick={() => {
            navigate({ id: familyId, view: "families" });
          }}
        >
          {t("card.openFamily")}
        </Button>
      </div>
    </>
  );
};
