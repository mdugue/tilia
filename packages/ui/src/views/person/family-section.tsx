import { familyChildren, familyPartners } from "@tilia/core";
import type { FamilyChild, ParentRelation } from "@tilia/core";
import { confirm } from "@ui-sdk/react/alert-dialog";
import { Button } from "@ui-sdk/react/button";
import {
  Menu,
  MenuContent,
  MenuItem,
  MenuSeparator,
  MenuTrigger,
} from "@ui-sdk/react/menu";
import {
  EllipsisIcon,
  ExternalLinkIcon,
  UnlinkIcon,
  XIcon,
} from "lucide-react";
import { useMemo, useState } from "react";

import { AddRelativeMenu } from "../../components/editors/add-relative-menu";
import { FamilyLinkDialog } from "../../components/editors/family-link-dialog";
import type { LinkRequest } from "../../components/editors/family-plan";
import { freeSlotOf } from "../../components/editors/family-plan";
import { RelationSelect } from "../../components/editors/relation-select";
import { Section } from "../../components/page";
import { PersonChip } from "../../components/person-chip";
import { useTranslation } from "../../i18n";
import { useLabels } from "../../lib/labels";
import { run } from "../../lib/run";
import { mutate, useSnapshot } from "../../state/app";
import { navigate } from "../../state/router";
import { openNewPerson } from "../../state/ui";
import { parentFamiliesOf, siblingGroupsOf, unionsOf } from "./relatives";
import type { ParentFamily, ParentSlot, Union } from "./relatives";

const CARD_CLASS =
  "border-border bg-elevated flex flex-col rounded-lg border p-1";

type RequestLink = (request: LinkRequest) => void;

const confirmUnlink = async (
  title: string,
  description: string,
  confirmLabel: string
): Promise<boolean> => await confirm({ confirmLabel, description, title });

interface FamilyMenuProps {
  familyId: string;
  unlinkLabel: string;
  onUnlink: () => void;
}

const FamilyMenu = ({ familyId, unlinkLabel, onUnlink }: FamilyMenuProps) => {
  const { t } = useTranslation("persons");
  return (
    <Menu>
      <MenuTrigger aria-label={t("family.familyActions")} data-variant="ghost">
        <EllipsisIcon aria-hidden="true" />
      </MenuTrigger>
      <MenuContent>
        <MenuItem
          onSelect={() => {
            navigate({ id: familyId, view: "families" });
          }}
          value="open"
        >
          <ExternalLinkIcon aria-hidden="true" />
          {t("family.openFamily")}
        </MenuItem>
        <MenuSeparator />
        <MenuItem onSelect={onUnlink} value="unlink">
          <UnlinkIcon aria-hidden="true" />
          {unlinkLabel}
        </MenuItem>
      </MenuContent>
    </Menu>
  );
};

interface ParentRowProps {
  link: FamilyChild;
  parent: ParentSlot;
}

const ParentRow = ({ link, parent }: ParentRowProps) => {
  const { t } = useTranslation("persons");
  const labels = useLabels();
  const setRelation = async (relation: ParentRelation) => {
    await run(async () => {
      await mutate((tx) => {
        tx.update(
          familyChildren,
          link.id,
          parent.slot === 1
            ? { relationToPartner1: relation }
            : { relationToPartner2: relation }
        );
      });
    });
  };
  return (
    <li className="flex items-center gap-1">
      <PersonChip className="flex-1" personId={parent.personId} />
      <RelationSelect
        label={t("family.relationTo", {
          name: labels.person(parent.personId),
        })}
        onChange={(relation) => {
          void setRelation(relation);
        }}
        value={parent.relation}
      />
    </li>
  );
};

interface ParentFamilyCardProps {
  personId: string;
  family: ParentFamily;
  onLink: RequestLink;
}

const ParentFamilyCard = ({
  personId,
  family,
  onLink,
}: ParentFamilyCardProps) => {
  const { t } = useTranslation("persons");
  const snapshot = useSnapshot();
  const hasFreeSlot = freeSlotOf(snapshot, family.familyId) !== null;

  const unlink = async () => {
    const agreed = await confirmUnlink(
      t("family.leaveParents.title"),
      t("family.leaveParents.description"),
      t("family.leaveParents.confirm")
    );
    if (agreed) {
      await run(async () => {
        await mutate((tx) => {
          tx.remove(familyChildren, family.link.id);
        });
      });
    }
  };

  return (
    <div className={CARD_CLASS}>
      <ul className="flex flex-col">
        {family.parents.map((parent) => (
          <ParentRow key={parent.personId} link={family.link} parent={parent} />
        ))}
      </ul>
      <div className="flex items-center justify-between">
        {hasFreeSlot ? (
          <AddRelativeMenu
            label={t("family.addParent")}
            onExisting={() => {
              onLink({ familyId: family.familyId, kind: "parent", personId });
            }}
            onNew={() => {
              openNewPerson({
                familyId: family.familyId,
                kind: "partner-in-family",
              });
            }}
          />
        ) : (
          <span />
        )}
        <FamilyMenu
          familyId={family.familyId}
          onUnlink={() => {
            void unlink();
          }}
          unlinkLabel={t("family.leaveParents.confirm")}
        />
      </div>
    </div>
  );
};

interface BlockProps {
  personId: string;
  onLink: RequestLink;
}

const ParentsBlock = ({ personId, onLink }: BlockProps) => {
  const { t } = useTranslation("persons");
  const snapshot = useSnapshot();
  const families = useMemo(
    () => parentFamiliesOf(snapshot, personId),
    [snapshot, personId]
  );
  const openSlot = families.find(
    (family) => freeSlotOf(snapshot, family.familyId) !== null
  );
  return (
    <Section
      actions={
        <AddRelativeMenu
          iconOnly
          label={t("family.addParent")}
          onExisting={() => {
            onLink({ kind: "parent", personId });
          }}
          onNew={() => {
            openNewPerson(
              openSlot
                ? { familyId: openSlot.familyId, kind: "partner-in-family" }
                : { childId: personId, kind: "parent-of" }
            );
          }}
        />
      }
      title={t("family.parents")}
    >
      {families.length === 0 ? (
        <p className="text-muted-foreground px-2 text-sm">
          {t("family.noParents")}
        </p>
      ) : null}
      {families.map((family) => (
        <ParentFamilyCard
          family={family}
          key={family.familyId}
          onLink={onLink}
          personId={personId}
        />
      ))}
    </Section>
  );
};

const SiblingsBlock = ({ personId }: { personId: string }) => {
  const { t } = useTranslation("persons");
  const snapshot = useSnapshot();
  const labels = useLabels();
  const groups = useMemo(
    () => siblingGroupsOf(snapshot, personId),
    [snapshot, personId]
  );
  if (groups.full.length === 0 && groups.half.length === 0) {
    return null;
  }
  return (
    <Section title={t("family.siblings")}>
      <ul className={CARD_CLASS}>
        {groups.full.map((siblingId) => (
          <li key={siblingId}>
            <PersonChip className="w-full" personId={siblingId} />
          </li>
        ))}
        {groups.half.map((sibling) => (
          <li key={sibling.personId}>
            <PersonChip
              className="w-full"
              detail={t("family.halfVia", {
                name: sibling.sharedParentIds
                  .map((parentId) => labels.person(parentId, "short"))
                  .join(", "),
              })}
              personId={sibling.personId}
            />
          </li>
        ))}
      </ul>
    </Section>
  );
};

interface ChildRowProps {
  child: FamilyChild;
}

const ChildRow = ({ child }: ChildRowProps) => {
  const { t } = useTranslation("persons");
  const labels = useLabels();
  const name = labels.person(child.childId);
  const unlink = async () => {
    const agreed = await confirmUnlink(
      t("family.removeChild.title", { name }),
      t("family.removeChild.description"),
      t("common:actions.remove")
    );
    if (agreed) {
      await run(async () => {
        await mutate((tx) => {
          tx.remove(familyChildren, child.id);
        });
      });
    }
  };
  return (
    <li className="flex items-center gap-1">
      <PersonChip className="flex-1" personId={child.childId} />
      <Button
        aria-label={t("family.removeChild.label", { name })}
        data-variant="ghost"
        onClick={() => {
          void unlink();
        }}
      >
        <XIcon aria-hidden="true" />
      </Button>
    </li>
  );
};

interface UnionCardProps extends BlockProps {
  union: Union;
}

const UnionCard = ({ personId, union, onLink }: UnionCardProps) => {
  const { t } = useTranslation("persons");
  const labels = useLabels();
  const { familyId, marriage, partnerId, partnerRowId } = union;
  const facts = [
    t(`domain:familyType.${union.type}`),
    marriage ? `∞ ${labels.date(marriage.dateValue, "short")}`.trim() : "",
    marriage ? labels.place(marriage.placeId, 1) : "",
  ].filter(Boolean);

  const unlink = async () => {
    const agreed = await confirmUnlink(
      t("family.leaveUnion.title"),
      t("family.leaveUnion.description"),
      t("family.leaveUnion.confirm")
    );
    if (agreed && partnerRowId) {
      await run(async () => {
        await mutate((tx) => {
          tx.remove(familyPartners, partnerRowId);
        });
      });
    }
  };

  return (
    <div className={CARD_CLASS}>
      <div className="flex items-center gap-1">
        {partnerId ? (
          <PersonChip className="flex-1" personId={partnerId} />
        ) : (
          <span className="text-muted-foreground flex-1 px-2 py-1">
            {t("family.unknownPartner")}
          </span>
        )}
        {partnerId ? null : (
          <AddRelativeMenu
            iconOnly
            label={t("family.addPartner")}
            onExisting={() => {
              onLink({ familyId, kind: "partner", personId });
            }}
            onNew={() => {
              openNewPerson({ familyId, kind: "partner-in-family" });
            }}
          />
        )}
        <FamilyMenu
          familyId={familyId}
          onUnlink={() => {
            void unlink();
          }}
          unlinkLabel={t("family.leaveUnion.confirm")}
        />
      </div>
      <p className="text-muted-foreground px-2 pb-1 text-xs">
        {facts.join(" · ")}
      </p>
      {union.children.length > 0 ? (
        <ul className="border-border ms-3 flex flex-col border-s ps-1">
          {union.children.map((child) => (
            <ChildRow child={child} key={child.id} />
          ))}
        </ul>
      ) : null}
      <div>
        <AddRelativeMenu
          label={t("family.addChild")}
          onExisting={() => {
            onLink({ familyId, kind: "child", personId });
          }}
          onNew={() => {
            openNewPerson({ familyId, kind: "child-of-family" });
          }}
        />
      </div>
    </div>
  );
};

const UnionsBlock = ({ personId, onLink }: BlockProps) => {
  const { t } = useTranslation("persons");
  const snapshot = useSnapshot();
  const unions = useMemo(
    () => unionsOf(snapshot, personId),
    [snapshot, personId]
  );
  return (
    <Section
      actions={
        <AddRelativeMenu
          iconOnly
          label={t("family.addPartner")}
          onExisting={() => {
            onLink({ kind: "partner", personId });
          }}
          onNew={() => {
            openNewPerson({ kind: "partner-of", personId });
          }}
        />
      }
      title={t("family.unions")}
    >
      {unions.map((union) => (
        <UnionCard
          key={union.familyId}
          onLink={onLink}
          personId={personId}
          union={union}
        />
      ))}
      {unions.length === 0 ? (
        <div className="flex flex-wrap items-center gap-x-2">
          <p className="text-muted-foreground px-2 text-sm">
            {t("family.noUnions")}
          </p>
          <AddRelativeMenu
            label={t("family.addChild")}
            onExisting={() => {
              onLink({ kind: "child", personId });
            }}
            onNew={() => {
              openNewPerson({ kind: "child-of-person", parentId: personId });
            }}
          />
        </div>
      ) : null}
    </Section>
  );
};

/**
 * Parents (with the relation to each), siblings, and the person's unions
 * with their children. Everything can be linked, added and unlinked here.
 */
export const FamilySection = ({ personId }: { personId: string }) => {
  const [request, setRequest] = useState<LinkRequest | null>(null);
  return (
    <>
      <ParentsBlock onLink={setRequest} personId={personId} />
      <SiblingsBlock personId={personId} />
      <UnionsBlock onLink={setRequest} personId={personId} />
      <FamilyLinkDialog
        onClose={() => {
          setRequest(null);
        }}
        request={request}
      />
    </>
  );
};
