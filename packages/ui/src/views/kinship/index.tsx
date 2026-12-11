import { Button } from "@ui-sdk/react/button";
import { META_KEYS } from "@urahn/core";
import { NetworkIcon, UsersIcon } from "lucide-react";
import { useState } from "react";

import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "../../components/empty";
import { ActionLabel, Page } from "../../components/page";
import { useTranslation } from "../../i18n";
import { useSnapshot } from "../../state/app";
import { navigate, useRoute } from "../../state/router";
import { showInTree } from "../tree/root";
import { KinshipResult } from "./result";

/** Relationship calculator; the pair lives in the route, so it is linkable. */
export const KinshipView = () => {
  const { t } = useTranslation("kinship");
  const route = useRoute();
  const snapshot = useSnapshot();
  // Starts from the project's home person; never from what happens to be
  // open elsewhere in the app.
  const focusId = snapshot.meta.get(META_KEYS.homePersonId) ?? null;
  // B before A is chosen cannot be expressed in the route.
  const [pendingB, setPendingB] = useState<string | null>(null);

  const known = (personId: string | null | undefined): string | null =>
    personId && snapshot.persons.has(personId) ? personId : null;
  const routed = route.view === "kinship" ? route : null;
  const fromId = known(routed?.id) ?? known(focusId);
  const toId = known(routed?.other) ?? known(pendingB);

  const update = (nextFrom: string | null, nextTo: string | null) => {
    setPendingB(nextTo);
    navigate(
      nextFrom
        ? { id: nextFrom, other: nextTo ?? undefined, view: "kinship" }
        : { view: "kinship" },
      { replace: true }
    );
  };

  const pair = fromId && toId && fromId !== toId ? { fromId, toId } : null;

  if (snapshot.persons.size === 0) {
    return (
      <Page title={t("title")}>
        <Empty>
          <EmptyHeader>
            <EmptyMedia>
              <UsersIcon />
            </EmptyMedia>
            <EmptyTitle>{t("empty.noPersons")}</EmptyTitle>
            <EmptyDescription>{t("empty.noPersonsHint")}</EmptyDescription>
          </EmptyHeader>
        </Empty>
      </Page>
    );
  }

  const actions = fromId ? (
    <Button
      onClick={() => {
        showInTree(fromId, "graph");
      }}
    >
      <NetworkIcon aria-hidden="true" />
      <ActionLabel>{t("actions.showInTree")}</ActionLabel>
    </Button>
  ) : null;

  return (
    <Page actions={actions} subtitle={t("subtitle")} title={t("title")}>
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-8 md:pt-2">
        <KinshipResult
          fromId={fromId}
          pair={pair}
          toId={toId}
          update={update}
        />
      </div>
    </Page>
  );
};
