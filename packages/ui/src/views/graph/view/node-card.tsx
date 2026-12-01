import { birthOf, deathOf } from "@tilia/core";
import type { LifeEvent } from "@tilia/core";
import { Button } from "@ui-sdk/react/button";
import {
  createPopoverController,
  Popover,
  PopoverContent,
  PopoverTitle,
} from "@ui-sdk/react/popover";
import {
  BabyIcon,
  FileTextIcon,
  HeartIcon,
  LocateFixedIcon,
  UsersIcon,
} from "lucide-react";

import { markMorph, treeSlot } from "../../../components/morph";
import { useTranslation } from "../../../i18n";
import { useLabels } from "../../../lib/labels";
import { useSnapshot } from "../../../state/app";
import { navigate } from "../../../state/router";
import { openNewPerson } from "../../../state/ui";
import type { GraphNode } from "../layout/scene";
import type { GraphPerson } from "../model/types";

/**
 * The card of the node that was pressed. Every node is a trigger of this
 * one popover, so the card sits at the person and moves on to the next.
 */
export const nodeCard = createPopoverController<GraphNode>();

const TOUCH = "max-md:min-h-11";
const EMPTY: readonly never[] = [];
const CARD_GAP = 10;

const closeCard = (): void => {
  nodeCard.close();
};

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

const AddRow = ({ personId }: { personId: string }) => {
  const { t } = useTranslation("graph");
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="text-muted-foreground mb-2 text-xs font-medium">
        {t("card.add")}
      </legend>
      <div className="flex flex-wrap gap-2">
        <Button
          className={TOUCH}
          onClick={() => {
            closeCard();
            openNewPerson({ childId: personId, kind: "parent-of" });
          }}
        >
          <UsersIcon aria-hidden="true" />
          {t("card.addParent")}
        </Button>
        <Button
          className={TOUCH}
          onClick={() => {
            closeCard();
            openNewPerson({ kind: "partner-of", personId });
          }}
        >
          <HeartIcon aria-hidden="true" />
          {t("card.addPartner")}
        </Button>
        <Button
          className={TOUCH}
          onClick={() => {
            closeCard();
            openNewPerson({ kind: "child-of-person", parentId: personId });
          }}
        >
          <BabyIcon aria-hidden="true" />
          {t("card.addChild")}
        </Button>
      </div>
    </fieldset>
  );
};

const PersonCard = ({
  person,
  onFocusPerson,
}: {
  person: GraphPerson;
  onFocusPerson: (personId: string) => void;
}) => {
  const { t } = useTranslation("graph");
  const snapshot = useSnapshot();
  const { personId } = person;
  return (
    <>
      <PopoverTitle>{person.name || t("common:unnamed")}</PopoverTitle>
      <dl className={FACTS}>
        <Fact label={t("card.born")} event={birthOf(snapshot, personId)} />
        <Fact label={t("card.died")} event={deathOf(snapshot, personId)} />
      </dl>
      <div className="flex flex-wrap gap-2">
        <Button
          className={TOUCH}
          data-variant="solid"
          onClick={() => {
            markMorph(personId, treeSlot(person.id));
            navigate({ id: personId, view: "person" });
          }}
        >
          <FileTextIcon aria-hidden="true" />
          {t("card.openPerson")}
        </Button>
        {person.isFocus ? null : (
          <Button
            className={TOUCH}
            onClick={() => {
              closeCard();
              onFocusPerson(personId);
            }}
          >
            <LocateFixedIcon aria-hidden="true" />
            {t("card.focusHere")}
          </Button>
        )}
      </div>
      <AddRow personId={personId} />
    </>
  );
};

const UnionCard = ({ familyId }: { familyId: string }) => {
  const { t } = useTranslation("graph");
  const snapshot = useSnapshot();
  const family = snapshot.families.get(familyId);
  const marriage = (snapshot.eventsByFamily.get(familyId) ?? EMPTY).find(
    (event) => event.type === "marriage"
  );
  return (
    <>
      <PopoverTitle>
        {t(`domain:familyType.${family?.type ?? "unknown"}`)}
      </PopoverTitle>
      <dl className={FACTS}>
        <Fact label={t("card.married")} event={marriage} />
      </dl>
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

/**
 * The card at the pressed node: where to go from here and what to add.
 * On a phone it comes up as a sheet.
 */
export const NodeCard = ({
  onFocusPerson,
}: {
  onFocusPerson: (personId: string) => void;
}) => (
  <Popover controller={nodeCard} presentation="auto">
    <PopoverContent<GraphNode>
      align="start"
      collisionPadding={12}
      side="right"
      sideOffset={CARD_GAP}
    >
      {({ payload }) => {
        if (!payload) {
          return null;
        }
        return payload.kind === "person" ? (
          <PersonCard onFocusPerson={onFocusPerson} person={payload.person} />
        ) : (
          <UnionCard familyId={payload.union.familyId} />
        );
      }}
    </PopoverContent>
  </Popover>
);
