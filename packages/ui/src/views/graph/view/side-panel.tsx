import type { ParentRelation } from "@tilia/core";
import { Button } from "@ui-sdk/react/button";
import { XIcon } from "lucide-react";

import { Section } from "../../../components/page";
import { useTranslation } from "../../../i18n";
import { useSnapshot } from "../../../state/app";
import { navigate } from "../../../state/router";
import { marriageOf } from "../../person/relatives";
import { useTreeEditing } from "../../tree/root";
import {
  EventFact,
  FACTS,
  PersonPanel,
  Relative,
  RelativeList,
  TOUCH,
  TreeDetails,
} from "../../tree/side-panel";
import { EMPTY } from "../model/types";
import {
  selectUnion,
  setDetailsOpen,
  useGraphView,
  useSelectedUnion,
} from "./state";

const UnionDetails = ({ familyId }: { familyId: string }) => {
  const { t } = useTranslation("graph");
  const snapshot = useSnapshot();
  const family = snapshot.families.get(familyId);
  const partners = snapshot.partnersByFamily.get(familyId) ?? EMPTY;
  const children = snapshot.childrenByFamily.get(familyId) ?? EMPTY;
  const editing = useTreeEditing();
  const marriage = marriageOf(snapshot, familyId);
  const relationDetail = (relation: ParentRelation): string | undefined =>
    relation === "biological"
      ? undefined
      : t(`domain:parentRelation.${relation}`);
  return (
    <>
      <div className="flex flex-col gap-3">
        <div className="flex items-start gap-2">
          <h2 className="min-w-0 flex-1 text-base leading-snug font-semibold">
            {t(`domain:familyType.${family?.type ?? "unknown"}`)}
          </h2>
          <Button
            aria-label={t("common:actions.close")}
            className="max-md:hidden"
            data-variant="ghost"
            onClick={() => {
              selectUnion(null);
            }}
          >
            <XIcon aria-hidden="true" />
          </Button>
        </div>
        <dl className={FACTS}>
          <EventFact event={marriage} label={t("card.married")} />
        </dl>
        <div>
          <Button
            className={TOUCH}
            data-variant="solid"
            onClick={() => {
              navigate({ edit: editing, id: familyId, view: "families" });
            }}
          >
            {editing ? t("card.editFamily") : t("persons:family.openFamily")}
          </Button>
        </div>
      </div>
      {partners.length === 0 ? null : (
        <Section title={t("persons:family.partners")}>
          <RelativeList>
            {partners.map((partner) => (
              <Relative key={partner.personId} personId={partner.personId} />
            ))}
          </RelativeList>
        </Section>
      )}
      {children.length === 0 ? null : (
        <Section title={t("persons:family.children")}>
          <RelativeList>
            {children.map((child) => (
              <Relative
                detail={relationDetail(
                  child.relationToPartner1 === "biological"
                    ? child.relationToPartner2
                    : child.relationToPartner1
                )}
                key={child.childId}
                personId={child.childId}
              />
            ))}
          </RelativeList>
        </Section>
      )}
    </>
  );
};

const closeSheet = (): void => {
  selectUnion(null);
  setDetailsOpen(null);
};

/**
 * Beside the tree: the person it is built around, or the union that was
 * pressed. On a phone the same comes up as a sheet, for a union or when
 * the details are asked for.
 */
export const SidePanel = ({ focusId }: { focusId: string }) => {
  const snapshot = useSnapshot();
  const selected = useSelectedUnion();
  const detailsOpen = useGraphView((state) => state.detailsOf === focusId);
  const unionId =
    selected !== null && snapshot.families.has(selected) ? selected : null;
  return (
    <TreeDetails onClose={closeSheet} open={unionId !== null || detailsOpen}>
      {unionId === null ? (
        <PersonPanel personId={focusId} />
      ) : (
        <UnionDetails familyId={unionId} />
      )}
    </TreeDetails>
  );
};
