import { familyPartners } from "@tilia/core";
import type { FamilyPartner } from "@tilia/core";
import { Button } from "@ui-sdk/react/button";
import { Menu, MenuContent, MenuItem, MenuTrigger } from "@ui-sdk/react/menu";
import {
  ArrowUpDownIcon,
  EllipsisIcon,
  ReplaceIcon,
  UnlinkIcon,
} from "lucide-react";
import { useMemo, useState } from "react";

import { AddRelativeMenu } from "../../components/editors/add-relative-menu";
import type { LinkRequest } from "../../components/editors/family-plan";
import {
  replacePartner,
  swapPartners,
} from "../../components/editors/family-plan";
import { LinkPersonDialog } from "../../components/editors/link-person-dialog";
import { PersonChip } from "../../components/person-chip";
import { useTranslation } from "../../i18n";
import { confirm } from "../../lib/confirm";
import { useLabels } from "../../lib/labels";
import { run } from "../../lib/run";
import { mutate, useSnapshot } from "../../state/app";
import { openNewPerson } from "../../state/ui";

const SLOTS = [1, 2] as const;

interface PartnerRowProps {
  partner: FamilyPartner;
  onReplace: (partner: FamilyPartner) => void;
}

const PartnerRow = ({ partner, onReplace }: PartnerRowProps) => {
  const { t } = useTranslation("families");
  const labels = useLabels();
  const name = labels.person(partner.personId);
  const remove = async () => {
    const agreed = await confirm({
      confirmLabel: t("common:actions.remove"),
      description: t("detail.removePartner.description"),
      destructive: true,
      title: t("detail.removePartner.title", { name }),
    });
    if (agreed) {
      await run(async () => {
        await mutate((tx) => {
          tx.remove(familyPartners, partner.id);
        });
      });
    }
  };
  return (
    <>
      <PersonChip
        className="flex-1"
        morphSlot="partner"
        personId={partner.personId}
      />
      <Menu>
        <MenuTrigger
          aria-label={t("detail.partnerActions", { name })}
          data-variant="ghost"
        >
          <EllipsisIcon aria-hidden="true" />
        </MenuTrigger>
        <MenuContent>
          <MenuItem
            onSelect={() => {
              onReplace(partner);
            }}
            value="replace"
          >
            <ReplaceIcon aria-hidden="true" />
            {t("detail.replacePartner")}
          </MenuItem>
          <MenuItem
            onSelect={() => {
              void remove();
            }}
            value="remove"
          >
            <UnlinkIcon aria-hidden="true" />
            {t("common:actions.remove")}
          </MenuItem>
        </MenuContent>
      </Menu>
    </>
  );
};

interface PartnersCardProps {
  familyId: string;
  onLink: (request: LinkRequest) => void;
}

/** The two partner slots: add, replace, remove and swap. */
export const PartnersCard = ({ familyId, onLink }: PartnersCardProps) => {
  const { t } = useTranslation("families");
  const snapshot = useSnapshot();
  const partners = snapshot.partnersByFamily.get(familyId) ?? [];
  const [replacing, setReplacing] = useState<FamilyPartner | null>(null);
  const exclude = useMemo(
    () => [
      ...(snapshot.partnersByFamily.get(familyId) ?? []).map(
        (partner) => partner.personId
      ),
      ...(snapshot.childrenByFamily.get(familyId) ?? []).map(
        (child) => child.childId
      ),
    ],
    [snapshot, familyId]
  );

  const replace = async (personId: string) => {
    const target = replacing;
    setReplacing(null);
    if (target) {
      await run(async () => {
        await mutate((tx) =>
          replacePartner(tx, snapshot, familyId, target.id, personId)
        );
      });
    }
  };

  return (
    <div className="border-border bg-elevated flex flex-col rounded-lg border p-1">
      <ul className="flex flex-col">
        {SLOTS.map((slot) => {
          const partner = partners.find((entry) =>
            slot === 1 ? entry.slot === 1 : entry.slot !== 1
          );
          return (
            <li className="flex min-h-9 items-center gap-1" key={slot}>
              {partner ? (
                <PartnerRow onReplace={setReplacing} partner={partner} />
              ) : (
                <>
                  <span className="text-muted-foreground flex-1 px-2">
                    {t("unknownPartner")}
                  </span>
                  <AddRelativeMenu
                    label={t("detail.addPartner")}
                    onExisting={() => {
                      onLink({ familyId, kind: "family-partner" });
                    }}
                    onNew={() => {
                      openNewPerson({ familyId, kind: "partner-in-family" });
                    }}
                  />
                </>
              )}
            </li>
          );
        })}
      </ul>
      {partners.length > 0 ? (
        <div>
          <Button
            data-variant="ghost"
            onClick={async () => {
              await run(async () => {
                await mutate((tx) => {
                  swapPartners(tx, snapshot, familyId);
                });
              });
            }}
          >
            <ArrowUpDownIcon aria-hidden="true" />
            {t("detail.swapPartners")}
          </Button>
        </div>
      ) : null}
      <LinkPersonDialog
        exclude={exclude}
        onOpenChange={(open) => {
          if (!open) {
            setReplacing(null);
          }
        }}
        onPick={(personId) => {
          void replace(personId);
        }}
        open={replacing !== null}
        title={t("detail.replacePartner")}
      />
    </div>
  );
};
