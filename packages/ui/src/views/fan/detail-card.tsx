import { birthOf, deathOf, describeKinship, findKinship } from "@tilia/core";
import type { LifeEvent, TreeSnapshot } from "@tilia/core";
import { Button } from "@ui-sdk/react/button";
import { CrosshairIcon, FileTextIcon, NetworkIcon } from "lucide-react";
import { useMemo } from "react";

import { markMorph, Morph } from "../../components/morph";
import { PersonAvatar } from "../../components/person-avatar";
import { useLocale, useTranslation } from "../../i18n";
import type { Locale } from "../../i18n";
import { useLabels } from "../../lib/labels";
import { useSnapshot } from "../../state/app";
import { navigate } from "../../state/router";
import { showInTree } from "../tree/root";
import { slotGeneration } from "./layout";
import { ancestorTerm } from "./model";

const CARD_SLOT = "chart-card";

export interface Selection {
  personId: string;
  sosa: number;
  /** Every Sosa number the person holds, ascending. */
  occurrences: number[];
}

/** Relationship of the selected ancestor to the root, in the UI language. */
const relationTo = (
  snapshot: TreeSnapshot,
  rootId: string,
  selection: Selection,
  locale: Locale
): string => {
  const kinship = findKinship(snapshot, rootId, selection.personId);
  if (kinship && kinship.kind !== "partner") {
    return describeKinship(kinship, snapshot, locale);
  }
  const sex = snapshot.persons.get(selection.personId)?.sex ?? "U";
  return ancestorTerm(slotGeneration(selection.sosa), sex, locale);
};

const Fact = ({ label, value }: { label: string; value: string }) => (
  <div className="flex gap-2 text-sm">
    <dt className="text-muted-foreground w-24 shrink-0">{label}</dt>
    <dd className="min-w-0 flex-1">{value}</dd>
  </div>
);

interface DetailCardProps {
  rootId: string;
  selection: Selection;
}

/** Facts and actions for the ancestor selected in a chart. */
export const DetailCard = ({ rootId, selection }: DetailCardProps) => {
  const { t } = useTranslation("fan");
  const snapshot = useSnapshot();
  const labels = useLabels();
  const locale = useLocale();
  const { personId, sosa, occurrences } = selection;
  const person = snapshot.persons.get(personId);
  const relation = useMemo(
    () => relationTo(snapshot, rootId, selection, locale),
    [snapshot, rootId, selection, locale]
  );
  if (!person) {
    return null;
  }
  const eventLine = (event: LifeEvent | undefined): string =>
    event
      ? [labels.date(event.dateValue), labels.place(event.placeId)]
          .filter(Boolean)
          .join(", ")
      : "";
  const birth = eventLine(birthOf(snapshot, personId));
  const death = eventLine(deathOf(snapshot, personId));
  const isRoot = personId === rootId;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-start gap-2">
        <PersonAvatar
          morph={{ slot: CARD_SLOT }}
          personId={personId}
          size="md"
        />
        <div className="min-w-0 flex-1">
          <Morph id={personId} kind="person" part="name" slot={CARD_SLOT}>
            <p className="font-semibold text-balance">
              {labels.person(personId)}
            </p>
          </Morph>
          <p className="text-muted-foreground text-xs tabular-nums">
            {labels.lifespan(personId)}
          </p>
        </div>
      </div>
      <dl className="flex flex-col gap-1">
        <Fact label={t("detail.sosa")} value={String(sosa)} />
        <Fact
          label={t("detail.relation")}
          value={isRoot ? t("detail.root") : relation}
        />
        {birth ? (
          <Fact label={t("domain:eventType.birth")} value={birth} />
        ) : null}
        {death ? (
          <Fact label={t("domain:eventType.death")} value={death} />
        ) : null}
      </dl>
      {occurrences.length > 1 ? (
        <p className="bg-warning-soft text-warning rounded-md px-2 py-1.5 text-xs">
          {t("detail.occurrences", {
            count: occurrences.length,
            numbers: occurrences.join(", "),
          })}
        </p>
      ) : null}
      <div className="flex flex-col gap-2">
        <Button
          data-variant="solid"
          onClick={() => {
            markMorph("person", personId, CARD_SLOT);
            navigate({ id: personId, view: "person" });
          }}
        >
          <FileTextIcon aria-hidden="true" />
          {t("detail.open")}
        </Button>
        {isRoot ? null : (
          <Button
            onClick={() => {
              showInTree(personId);
            }}
          >
            <CrosshairIcon aria-hidden="true" />
            {t("detail.makeRoot")}
          </Button>
        )}
        <Button
          onClick={() => {
            showInTree(personId, "graph");
          }}
        >
          <NetworkIcon aria-hidden="true" />
          {t("detail.showInGraph")}
        </Button>
      </div>
    </div>
  );
};
