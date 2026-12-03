import { Button } from "@ui-sdk/react/button";
import { META_KEYS } from "@urahn/core";
import {
  ArrowLeftRightIcon,
  GitCompareArrowsIcon,
  UsersIcon,
} from "lucide-react";
import { useState } from "react";

import { EmptyState, Page } from "../../components/page";
import { PersonPicker } from "../../components/person-picker/field";
import { useTranslation } from "../../i18n";
import { useSnapshot } from "../../state/app";
import { navigate, useRoute } from "../../state/router";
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

  let result = (
    <EmptyState
      description={t("empty.pickHint")}
      icon={<GitCompareArrowsIcon />}
      title={t("empty.pick")}
    />
  );
  if (fromId && toId && fromId === toId) {
    result = (
      <EmptyState
        description={t("empty.sameHint")}
        icon={<GitCompareArrowsIcon />}
        title={t("empty.same")}
      />
    );
  } else if (fromId && toId) {
    result = (
      <KinshipResult fromId={fromId} key={`${fromId}:${toId}`} toId={toId} />
    );
  }

  if (snapshot.persons.size === 0) {
    return (
      <Page title={t("title")}>
        <EmptyState
          description={t("empty.noPersonsHint")}
          icon={<UsersIcon />}
          title={t("empty.noPersons")}
        />
      </Page>
    );
  }

  return (
    <Page subtitle={t("subtitle")} title={t("title")}>
      <div className="mx-auto flex max-w-4xl flex-col gap-6">
        <div className="border-border bg-elevated grid items-end gap-3 rounded-lg border p-4 md:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]">
          <PersonPicker
            label={t("personA")}
            clearable={!known(focusId)}
            exclude={toId ? [toId] : undefined}
            onChange={(personId) => {
              update(personId, toId);
            }}
            value={fromId}
          />
          <Button
            aria-label={t("swap")}
            className="justify-self-center"
            disabled={!(fromId && toId)}
            onClick={() => {
              update(toId, fromId);
            }}
          >
            <ArrowLeftRightIcon aria-hidden="true" />
          </Button>
          <PersonPicker
            label={t("personB")}
            exclude={fromId ? [fromId] : undefined}
            onChange={(personId) => {
              update(fromId, personId);
            }}
            value={toId}
          />
        </div>
        {result}
      </div>
    </Page>
  );
};
