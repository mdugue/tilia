import { Button } from "@ui-sdk/react/button";
import { useMemo } from "react";

import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "../../components/empty";
import { useLocale, useTranslation } from "../../i18n";
import { useSnapshot } from "../../state/app";
import { usePicture } from "../tree/picture/use-picture";
import type { PictureSource } from "../tree/picture/use-picture";
import { useTreeEditing } from "../tree/root";
import { graphModelOf } from "./model/remember";
import { useRelatives } from "./view/relatives";
import { graphOptions, useGraphLook } from "./view/state";
import { useGraphLayout } from "./view/use-graph-layout";
import type { LayoutStatus } from "./view/use-graph-layout";

const StatusNote = ({
  status,
  onRetry,
}: {
  status: LayoutStatus;
  onRetry: () => void;
}) => {
  const { t } = useTranslation("graph");
  if (status === "ready") {
    return null;
  }
  if (status === "computing") {
    return (
      <output className="urahn-late border-border bg-elevated text-muted-foreground absolute bottom-3 left-1/2 z-10 -translate-x-1/2 rounded-full border px-3 py-1 text-xs shadow-sm">
        {t("status.computing")}
      </output>
    );
  }
  return (
    <div
      role="alert"
      className="bg-background/80 absolute inset-0 z-20 flex items-center justify-center"
    >
      <Empty>
        <EmptyHeader>
          <EmptyTitle>{t("status.failed")}</EmptyTitle>
          <EmptyDescription>{t("status.failedHint")}</EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <Button onClick={onRetry}>{t("status.retry")}</Button>
        </EmptyContent>
      </Empty>
    </div>
  );
};

/** The relatives around one person: ancestors, partners, descendants. */
export const RelativesSource = ({ onPicture, rootId }: PictureSource) => {
  const snapshot = useSnapshot();
  const locale = useLocale();
  const { expanded, includeSiblings, includePartners } = useGraphLook();
  const editing = useTreeEditing();
  const model = useMemo(
    () =>
      graphModelOf(
        snapshot,
        graphOptions(
          rootId,
          { expanded, includePartners, includeSiblings },
          editing,
          locale
        )
      ),
    [
      snapshot,
      rootId,
      expanded,
      includeSiblings,
      includePartners,
      editing,
      locale,
    ]
  );
  const { graph, status, retry } = useGraphLayout(model);
  usePicture(useRelatives(graph), onPicture);
  return <StatusNote onRetry={retry} status={status} />;
};
