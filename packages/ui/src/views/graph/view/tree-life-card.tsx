import { Button } from "@ui-sdk/react/button";
import { marriageOf } from "@urahn/core";
import { XIcon } from "lucide-react";

import { useFamilyLabel } from "../../../components/editors/family-label";
import { IconButton } from "../../../components/icon-button";
import { useTranslation } from "../../../i18n";
import { useSnapshot } from "../../../state/app";
import { navigate } from "../../../state/router";
import { LifeCard } from "../../tree/life-card";
import { EventFact, FACTS, TOUCH } from "../../tree/life-card-parts";
import { useTreeEditing } from "../../tree/root";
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
  const editing = useTreeEditing();
  const marriage = marriageOf(snapshot, familyId);
  return (
    <div className="flex flex-col gap-3 px-1 pb-1">
      <div className="flex items-start gap-2">
        <h2 className="min-w-0 flex-1 text-base leading-snug font-semibold">
          {t(`domain:familyTitle.${family?.type ?? "unknown"}`)}
        </h2>
        <IconButton
          label={t("common:actions.close")}
          className="max-md:hidden"
          onClick={() => {
            selectUnion(null);
          }}
        >
          <XIcon aria-hidden="true" />
        </IconButton>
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
  );
};

const closeSheet = (): void => {
  selectUnion(null);
  setDetailsOpen(null);
};

/** The legend stands top left on the graph. */
const GRAPH_CORNERS = ["bottom-end", "top-end"] as const;

/**
 * Over the tree: the life card of the person it is built around, or the
 * union that was pressed. The partners and children of a union stand in
 * the tree beside it and are not repeated.
 */
export const TreeLifeCard = ({
  hasUnions,
  rootId,
}: {
  /** The tree shows unions that can be pressed. */
  hasUnions: boolean;
  rootId: string | null;
}) => {
  const snapshot = useSnapshot();
  const familyLabel = useFamilyLabel();
  const selected = useSelectedUnion();
  const detailsOpen = useGraphView(
    (state) => rootId !== null && state.detailsOf === rootId
  );
  const unionId =
    hasUnions && selected !== null && snapshot.families.has(selected)
      ? selected
      : null;
  return (
    <LifeCard
      corners={GRAPH_CORNERS}
      onClose={closeSheet}
      onOpen={() => {
        setDetailsOpen(rootId);
      }}
      open={unionId !== null || detailsOpen}
      personId={rootId}
      title={unionId === null ? undefined : familyLabel(unionId)}
    >
      {unionId === null ? null : <UnionDetails familyId={unionId} />}
    </LifeCard>
  );
};
