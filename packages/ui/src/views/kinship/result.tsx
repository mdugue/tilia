import {
  findRelations,
  MAX_KINSHIP_STEPS,
  relationFacts,
  relationKey,
  relationKind,
  relationTerm,
  reversePath,
  sharedDescent,
} from "@tilia/core";
import type { Relation } from "@tilia/core";
import { Button } from "@ui-sdk/react/button";
import { Toggle, ToggleGroup } from "@ui-sdk/react/toggle";
import { FileTextIcon, NetworkIcon, UnlinkIcon } from "lucide-react";
import { useMemo, useState } from "react";

import { openPerson } from "../../components/morph";
import { EmptyState, Section } from "../../components/page";
import { PersonChip } from "../../components/person-chip";
import { useLocale, useTranslation } from "../../i18n";
import { useLabels } from "../../lib/labels";
import { useSnapshot } from "../../state/app";
import { showInTree } from "../tree/root";
import { PathDiagramView } from "./path-diagram";

interface Pair {
  fromId: string;
  toId: string;
}

const Headline = ({
  relation,
  fromId,
  toId,
}: Pair & { relation: Relation }) => {
  const { t } = useTranslation("kinship");
  const labels = useLabels();
  const locale = useLocale();
  const nameA = labels.person(fromId);
  const nameB = labels.person(toId);
  return (
    <div className="border-border bg-elevated flex flex-col gap-1 rounded-lg border p-4">
      <p className="text-lg font-semibold text-balance">
        {t("headline", {
          a: nameA,
          b: nameB,
          term: relationTerm(relation.path, locale),
        })}
      </p>
      <p className="text-muted-foreground text-sm text-balance">
        {t("headline", {
          a: nameB,
          b: nameA,
          term: relationTerm(reversePath(relation), locale),
        })}
      </p>
    </div>
  );
};

interface RelationshipListProps {
  relations: Relation[];
  selectedKey: string;
  onSelect: (key: string) => void;
}

const RelationshipList = ({
  relations,
  selectedKey,
  onSelect,
}: RelationshipListProps) => {
  const { t } = useTranslation("kinship");
  const locale = useLocale();
  return (
    <Section title={t("relationships.title", { count: relations.length })}>
      <ToggleGroup
        aria-label={t("relationships.label")}
        className="flex flex-col items-stretch gap-1"
        onValueChange={(value: string[]) => {
          const next = value.find((key) => key !== selectedKey);
          if (next) {
            onSelect(next);
          }
        }}
        orientation="vertical"
        value={[selectedKey]}
      >
        {relations.map((relation) => {
          const key = relationKey(relation);
          const { up, down } = relation.metrics;
          return (
            <Toggle
              className="h-auto min-h-11 justify-between gap-3 py-1.5 text-start"
              key={key}
              value={key}
            >
              <span className="min-w-0 font-medium">
                {relationTerm(relation.path, locale)}
              </span>
              <span className="text-muted-foreground shrink-0 text-xs tabular-nums">
                {t(`facts.kind.${relationKind(relation)}`)}
                {up + down > 0
                  ? ` · ${t("relationships.distance", { down, up })}`
                  : ""}
              </span>
            </Toggle>
          );
        })}
      </ToggleGroup>
    </Section>
  );
};

const Fact = ({ label, value }: { label: string; value: string }) => (
  <div className="flex items-baseline justify-between gap-3 py-1">
    <dt className="text-muted-foreground">{label}</dt>
    <dd className="text-end font-medium tabular-nums">{value}</dd>
  </div>
);

const Facts = ({ relation, share }: { relation: Relation; share: number }) => {
  const { t } = useTranslation("kinship");
  const locale = useLocale();
  const facts = relationFacts(relation);
  const hasLine = facts.up + facts.down > 0;
  const percent = new Intl.NumberFormat(locale, {
    maximumFractionDigits: 2,
    style: "percent",
  }).format(share);
  return (
    <div className="flex flex-col gap-3">
      <dl className="border-border bg-elevated divide-border divide-y rounded-lg border px-3 text-sm">
        <Fact label={t("facts.type")} value={t(`facts.kind.${facts.kind}`)} />
        {hasLine ? (
          <>
            <Fact label={t("facts.up")} value={String(facts.up)} />
            <Fact label={t("facts.down")} value={String(facts.down)} />
          </>
        ) : null}
        {facts.degree === null ? null : (
          <Fact label={t("facts.degree")} value={String(facts.degree)} />
        )}
        {share > 0 ? <Fact label={t("facts.share")} value={percent} /> : null}
      </dl>
      {facts.half ? (
        <p className="text-muted-foreground text-xs">{t("facts.half")}</p>
      ) : null}
      {facts.nonBiological ? (
        <p className="text-warning text-xs">{t("facts.nonBiological")}</p>
      ) : null}
      {facts.commonAncestorIds.length > 0 ? (
        <div className="flex flex-col gap-1">
          <p className="text-muted-foreground text-xs">
            {t("facts.commonAncestors")}
          </p>
          <ul className="border-border bg-elevated flex flex-col rounded-lg border p-1">
            {facts.commonAncestorIds.map((personId) => (
              <li key={personId}>
                <PersonChip
                  className="w-full"
                  morphSlot="kinship-common"
                  personId={personId}
                />
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
};

const PersonActions = ({ personId }: { personId: string }) => {
  const { t } = useTranslation("kinship");
  const labels = useLabels();
  const name = labels.person(personId, "short");
  return (
    <>
      <Button
        onClick={() => {
          showInTree(personId, "graph");
        }}
      >
        <NetworkIcon aria-hidden="true" />
        {t("actions.showInGraph", { name })}
      </Button>
      <Button
        onClick={() => {
          openPerson(personId, "kinship-path");
        }}
      >
        <FileTextIcon aria-hidden="true" />
        {t("actions.open", { name })}
      </Button>
    </>
  );
};

const Actions = ({ fromId, toId }: Pair) => (
  <div className="flex flex-wrap gap-2">
    <PersonActions personId={fromId} />
    {toId === fromId ? null : <PersonActions personId={toId} />}
  </div>
);

/** Result for one pair; mount with a key so the selection resets. */
export const KinshipResult = ({ fromId, toId }: Pair) => {
  const { t } = useTranslation("kinship");
  const snapshot = useSnapshot();
  const relations = useMemo(
    () => findRelations(snapshot, fromId, toId),
    [snapshot, fromId, toId]
  );
  const share = useMemo(
    () => sharedDescent(snapshot, fromId, toId),
    [snapshot, fromId, toId]
  );
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const selected =
    relations.find((relation) => relationKey(relation) === selectedKey) ??
    relations[0];

  if (!selected) {
    return (
      <div className="flex flex-col items-center gap-2">
        <EmptyState
          description={`${t("notRelated.description", { count: MAX_KINSHIP_STEPS })} ${t("notRelated.hint")}`}
          icon={<UnlinkIcon />}
          title={t("notRelated.title")}
        />
        <Actions fromId={fromId} toId={toId} />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <Headline fromId={fromId} relation={selected} toId={toId} />
      {relations.length > 1 ? (
        <RelationshipList
          onSelect={setSelectedKey}
          relations={relations}
          selectedKey={relationKey(selected)}
        />
      ) : null}
      <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_16rem]">
        <Section title={t("path.title")}>
          <PathDiagramView relation={selected} />
        </Section>
        <Section title={t("facts.title")}>
          <Facts relation={selected} share={share} />
        </Section>
      </div>
      <Actions fromId={fromId} toId={toId} />
    </div>
  );
};
