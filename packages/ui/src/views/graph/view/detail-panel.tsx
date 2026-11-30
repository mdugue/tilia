import { Button } from "@ui-sdk/react/button";
import {
  Drawer,
  DrawerBackdrop,
  DrawerContent,
  DrawerTitle,
} from "@ui-sdk/react/drawer";
import { XIcon } from "lucide-react";
import type { ReactNode } from "react";

import { useTranslation } from "../../../i18n";
import { useLabels } from "../../../lib/labels";
import { useIsMobile } from "../../../lib/use-media-query";
import { useSnapshot } from "../../../state/app";
import type { GraphModel } from "../model/types";
import { PersonDetails, UnionDetails } from "./detail-cards";
import { selectInGraph, useGraphView } from "./state";
import type { GraphSelection } from "./state";

interface Detail {
  title: string;
  body: ReactNode;
}

interface DetailPanelProps {
  model: GraphModel;
  focusId: string;
  onFocusPerson: (personId: string) => void;
}

/** Title and body for the selection, or `null` when it no longer exists. */
const useDetail = (
  selection: GraphSelection | null,
  { model, focusId, onFocusPerson }: DetailPanelProps
): Detail | null => {
  const { t } = useTranslation("graph");
  const snapshot = useSnapshot();
  const labels = useLabels();
  if (selection?.kind === "person") {
    const { personId } = selection;
    if (!snapshot.persons.has(personId)) {
      return null;
    }
    return {
      body: (
        <PersonDetails
          personId={personId}
          node={model.persons.find((person) => person.personId === personId)}
          isFocus={personId === focusId}
          onFocusPerson={onFocusPerson}
        />
      ),
      title: labels.person(personId),
    };
  }
  const family = selection ? snapshot.families.get(selection.familyId) : null;
  if (!family) {
    return null;
  }
  return {
    body: <UnionDetails familyId={family.id} />,
    title: t(`domain:familyType.${family.type}`),
  };
};

const close = (): void => {
  selectInGraph(null);
};

/** Desktop: column on the right of the canvas. Phone: bottom sheet. */
export const DetailPanel = (props: DetailPanelProps) => {
  const { t } = useTranslation("graph");
  const mobile = useIsMobile();
  const selection = useGraphView((state) => state.selection);
  const detail = useDetail(selection, props);
  if (mobile) {
    return (
      <Drawer
        open={detail !== null}
        onOpenChange={(open) => {
          if (!open) {
            close();
          }
        }}
      >
        <DrawerBackdrop className="bg-black/30" />
        <DrawerContent initialFocus="content">
          <div data-slot="grip" aria-hidden="true" />
          <DrawerTitle>{detail?.title}</DrawerTitle>
          <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto pb-2">
            {detail?.body}
          </div>
        </DrawerContent>
      </Drawer>
    );
  }
  if (!detail) {
    return null;
  }
  return (
    <aside
      aria-label={detail.title}
      className="border-border bg-elevated tilia-scroll flex w-80 shrink-0 flex-col gap-3 border-l p-4"
    >
      <div className="flex items-start gap-2">
        <h2 className="min-w-0 flex-1 text-base leading-snug font-semibold">
          {detail.title}
        </h2>
        <Button
          aria-label={t("common:actions.close")}
          data-variant="ghost"
          onClick={close}
        >
          <XIcon aria-hidden="true" />
        </Button>
      </div>
      {detail.body}
    </aside>
  );
};
