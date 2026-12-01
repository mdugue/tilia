import { familyChildren } from "@tilia/core";
import type { FamilyChild, FamilyPartner, ParentRelation } from "@tilia/core";
import { Button } from "@ui-sdk/react/button";
import { ArrowDownIcon, ArrowUpIcon, XIcon } from "lucide-react";

import { AddRelativeMenu } from "../../components/editors/add-relative-menu";
import type { LinkRequest } from "../../components/editors/family-plan";
import { reorderChildren } from "../../components/editors/family-plan";
import { RelationSelect } from "../../components/editors/relation-select";
import { PersonChip } from "../../components/person-chip";
import { useTranslation } from "../../i18n";
import { confirm } from "../../lib/confirm";
import { useLabels } from "../../lib/labels";
import { run } from "../../lib/run";
import { mutate, useSnapshot } from "../../state/app";
import { openNewPerson } from "../../state/ui";

interface ChildRowProps {
  child: FamilyChild;
  partners: readonly FamilyPartner[];
  isFirst: boolean;
  isLast: boolean;
  onMove: (childId: string, direction: -1 | 1) => void;
}

const ChildRow = ({
  child,
  partners,
  isFirst,
  isLast,
  onMove,
}: ChildRowProps) => {
  const { t } = useTranslation("families");
  const labels = useLabels();
  const name = labels.person(child.childId);

  const setRelation = async (slot: number, relation: ParentRelation) => {
    await run(async () => {
      await mutate((tx) => {
        tx.update(
          familyChildren,
          child.id,
          slot === 1
            ? { relationToPartner1: relation }
            : { relationToPartner2: relation }
        );
      });
    });
  };

  const remove = async () => {
    const agreed = await confirm({
      confirmLabel: t("common:actions.remove"),
      description: t("detail.removeChild.description"),
      destructive: true,
      title: t("detail.removeChild.title", { name }),
    });
    if (agreed) {
      await run(async () => {
        await mutate((tx) => {
          tx.remove(familyChildren, child.id);
        });
      });
    }
  };

  return (
    <li className="flex flex-col py-0.5">
      <div className="flex items-center gap-0.5">
        <PersonChip
          className="flex-1"
          morphSlot="child"
          personId={child.childId}
        />
        <Button
          aria-label={t("detail.moveUp", { name })}
          data-variant="ghost"
          disabled={isFirst}
          onClick={() => {
            onMove(child.childId, -1);
          }}
        >
          <ArrowUpIcon aria-hidden="true" />
        </Button>
        <Button
          aria-label={t("detail.moveDown", { name })}
          data-variant="ghost"
          disabled={isLast}
          onClick={() => {
            onMove(child.childId, 1);
          }}
        >
          <ArrowDownIcon aria-hidden="true" />
        </Button>
        <Button
          aria-label={t("detail.removeChild.label", { name })}
          data-variant="ghost"
          onClick={() => {
            void remove();
          }}
        >
          <XIcon aria-hidden="true" />
        </Button>
      </div>
      {partners.length > 0 ? (
        <div className="text-muted-foreground flex flex-wrap items-center gap-x-3 ps-6 text-xs">
          {partners.map((partner) => (
            <span className="flex items-center gap-1.5" key={partner.id}>
              {labels.person(partner.personId, "short")}
              <RelationSelect
                label={t("detail.relationTo", {
                  child: name,
                  parent: labels.person(partner.personId),
                })}
                onChange={(relation) => {
                  void setRelation(partner.slot, relation);
                }}
                value={
                  partner.slot === 1
                    ? child.relationToPartner1
                    : child.relationToPartner2
                }
              />
            </span>
          ))}
        </div>
      ) : null}
    </li>
  );
};

interface ChildrenCardProps {
  familyId: string;
  onLink: (request: LinkRequest) => void;
}

/** Children in family order, with the relation to each parent. */
export const ChildrenCard = ({ familyId, onLink }: ChildrenCardProps) => {
  const { t } = useTranslation("families");
  const snapshot = useSnapshot();
  const children = snapshot.childrenByFamily.get(familyId) ?? [];
  const partners = snapshot.partnersByFamily.get(familyId) ?? [];

  const move = async (childId: string, direction: -1 | 1) => {
    const changes = reorderChildren(children, childId, direction);
    if (changes.length > 0) {
      await run(async () => {
        await mutate((tx) => {
          for (const change of changes) {
            tx.update(familyChildren, change.id, {
              sortOrder: change.sortOrder,
            });
          }
        });
      });
    }
  };

  return (
    <div className="border-border bg-elevated flex flex-col rounded-lg border p-1">
      {children.length === 0 ? (
        <p className="text-muted-foreground px-2 py-1 text-sm">
          {t("detail.noChildren")}
        </p>
      ) : (
        <ol className="divide-border flex flex-col divide-y">
          {children.map((child, index) => (
            <ChildRow
              child={child}
              isFirst={index === 0}
              isLast={index === children.length - 1}
              key={child.id}
              onMove={(childId, direction) => {
                void move(childId, direction);
              }}
              partners={partners}
            />
          ))}
        </ol>
      )}
      <div>
        <AddRelativeMenu
          label={t("detail.addChild")}
          onExisting={() => {
            onLink({ familyId, kind: "family-child" });
          }}
          onNew={() => {
            openNewPerson({ familyId, kind: "child-of-family" });
          }}
        />
      </div>
    </div>
  );
};
