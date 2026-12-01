import { birthOf, deathOf } from "@tilia/core";
import type { LifeEvent, ParentRelation } from "@tilia/core";
import { Button } from "@ui-sdk/react/button";
import {
  Drawer,
  DrawerBackdrop,
  DrawerContent,
  DrawerTitle,
} from "@ui-sdk/react/drawer";
import {
  BabyIcon,
  FileTextIcon,
  HeartIcon,
  UsersIcon,
  XIcon,
} from "lucide-react";
import type { ReactNode } from "react";

import { openPerson } from "../../../components/morph";
import { Section } from "../../../components/page";
import { PersonAvatar } from "../../../components/person-avatar";
import { PersonChip } from "../../../components/person-chip";
import { PersonDates } from "../../../components/person-text";
import { useTranslation } from "../../../i18n";
import { useLabels } from "../../../lib/labels";
import { useIsMobile } from "../../../lib/use-media-query";
import { useSnapshot } from "../../../state/app";
import { navigate } from "../../../state/router";
import { openNewPerson } from "../../../state/ui";
import { showInTree } from "../../tree/root";
import { selectUnion, setDetailsOpen, useGraphView } from "./state";

const TOUCH = "max-md:min-h-11";
const EMPTY: readonly never[] = [];
const PANEL_SLOT = "tree-panel";

const Fact = ({
  label,
  event,
}: {
  label: string;
  event: LifeEvent | undefined;
}) => {
  const labels = useLabels();
  const text = [labels.date(event?.dateValue), labels.place(event?.placeId, 2)]
    .filter(Boolean)
    .join(" · ");
  if (!text) {
    return null;
  }
  return (
    <>
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="min-w-0">{text}</dd>
    </>
  );
};

const FACTS = "grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm empty:hidden";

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

/** The person the tree is built around: who they are and what to do next. */
const PersonDetails = ({ personId }: { personId: string }) => {
  const { t } = useTranslation("graph");
  const snapshot = useSnapshot();
  const labels = useLabels();
  return (
    <>
      <div className="flex items-center gap-3">
        <PersonAvatar
          morph={{ slot: PANEL_SLOT }}
          personId={personId}
          size="lg"
        />
        <div className="flex min-w-0 flex-col">
          <h2 className="text-base leading-snug font-semibold text-balance">
            {labels.person(personId)}
          </h2>
          <PersonDates personId={personId} />
        </div>
      </div>
      <dl className={FACTS}>
        <Fact label={t("card.born")} event={birthOf(snapshot, personId)} />
        <Fact label={t("card.died")} event={deathOf(snapshot, personId)} />
      </dl>
      <div>
        <Button
          className={TOUCH}
          data-variant="solid"
          onClick={() => {
            openPerson(personId, PANEL_SLOT);
          }}
        >
          <FileTextIcon aria-hidden="true" />
          {t("card.openPerson")}
        </Button>
      </div>
      <AddButtons personId={personId} />
    </>
  );
};

/** A press on a relative makes them the person the tree is built around. */
const ChipList = ({ children }: { children: ReactNode }) => (
  <ul className="-mx-2 flex flex-col">{children}</ul>
);

const UnionDetails = ({ familyId }: { familyId: string }) => {
  const { t } = useTranslation("graph");
  const snapshot = useSnapshot();
  const family = snapshot.families.get(familyId);
  const partners = snapshot.partnersByFamily.get(familyId) ?? EMPTY;
  const children = snapshot.childrenByFamily.get(familyId) ?? EMPTY;
  const marriage = (snapshot.eventsByFamily.get(familyId) ?? EMPTY).find(
    (event) => event.type === "marriage"
  );
  const relationDetail = (relation: ParentRelation): string | undefined =>
    relation === "biological"
      ? undefined
      : t(`domain:parentRelation.${relation}`);
  return (
    <>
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
        <Fact label={t("card.married")} event={marriage} />
      </dl>
      {partners.length === 0 ? null : (
        <Section title={t("card.partners")}>
          <ChipList>
            {partners.map((partner) => (
              <li key={partner.personId}>
                <PersonChip
                  className={`w-full ${TOUCH}`}
                  onSelect={showInTree}
                  personId={partner.personId}
                />
              </li>
            ))}
          </ChipList>
        </Section>
      )}
      {children.length === 0 ? null : (
        <Section title={t("card.children")}>
          <ChipList>
            {children.map((child) => (
              <li key={child.childId}>
                <PersonChip
                  className={`w-full ${TOUCH}`}
                  detail={relationDetail(
                    child.relationToPartner1 === "biological"
                      ? child.relationToPartner2
                      : child.relationToPartner1
                  )}
                  onSelect={showInTree}
                  personId={child.childId}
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

const closeSheet = (): void => {
  selectUnion(null);
  setDetailsOpen(false);
};

/**
 * Beside the tree: the person it is built around, or the union that was
 * pressed. On a phone the same comes up as a sheet, for a union or when
 * the details are asked for.
 */
export const SidePanel = ({ focusId }: { focusId: string }) => {
  const { t } = useTranslation("graph");
  const mobile = useIsMobile();
  const snapshot = useSnapshot();
  const selected = useGraphView((state) => state.unionId);
  const detailsOpen = useGraphView((state) => state.detailsOpen);
  const unionId =
    selected !== null && snapshot.families.has(selected) ? selected : null;
  const body =
    unionId === null ? (
      <PersonDetails personId={focusId} />
    ) : (
      <UnionDetails familyId={unionId} />
    );
  if (mobile) {
    return (
      <Drawer
        onOpenChange={(open) => {
          if (!open) {
            closeSheet();
          }
        }}
        open={unionId !== null || detailsOpen}
      >
        <DrawerBackdrop className="bg-black/30" />
        <DrawerContent initialFocus="content">
          <div aria-hidden="true" data-slot="grip" />
          <DrawerTitle className="sr-only">{t("panel.title")}</DrawerTitle>
          <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto pb-2">
            {body}
          </div>
        </DrawerContent>
      </Drawer>
    );
  }
  return (
    <aside
      aria-label={t("panel.title")}
      className="border-border tilia-scroll flex w-72 shrink-0 flex-col gap-4 border-s p-4"
    >
      {body}
    </aside>
  );
};
