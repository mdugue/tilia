import { DEFAULT_MAX_GENERATIONS, describeKinship } from "@tilia/core";
import type { Kinship } from "@tilia/core";
import { Button } from "@ui-sdk/react/button";
import { Toggle, ToggleGroup } from "@ui-sdk/react/toggle";
import { FileTextIcon, NetworkIcon, UnlinkIcon } from "lucide-react";
import { useMemo, useState } from "react";

import { EmptyState, Section } from "../../components/page";
import { PersonChip } from "../../components/person-chip";
import { useLocale, useTranslation } from "../../i18n";
import { useLabels } from "../../lib/labels";
import { setFocusPerson, useSnapshot } from "../../state/app";
import { navigate } from "../../state/router";
import {
  civilDegree,
  collectKinships,
  kinshipKey,
  relatedness,
  reverseKinship,
} from "./model";
import { PathDiagramView } from "./path-diagram";

interface Pair {
  fromId: string;
  toId: string;
}

const Headline = ({ kinship, fromId, toId }: Pair & { kinship: Kinship }) => {
  const { t } = useTranslation("kinship");
  const snapshot = useSnapshot();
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
          term: describeKinship(kinship, snapshot, locale),
        })}
      </p>
      <p className="text-muted-foreground text-sm text-balance">
        {t("headline", {
          a: nameB,
          b: nameA,
          term: describeKinship(
            reverseKinship(kinship, fromId),
            snapshot,
            locale
          ),
        })}
      </p>
    </div>
  );
};

interface RelationshipListProps {
  kinships: Kinship[];
  selectedKey: string;
  onSelect: (key: string) => void;
}

const RelationshipList = ({
  kinships,
  selectedKey,
  onSelect,
}: RelationshipListProps) => {
  const { t } = useTranslation("kinship");
  const snapshot = useSnapshot();
  const locale = useLocale();
  return (
    <Section title={t("relationships.title", { count: kinships.length })}>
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
        {kinships.map((kinship) => (
          <Toggle
            className="h-auto min-h-11 justify-between gap-3 py-1.5 text-start"
            key={kinshipKey(kinship)}
            value={kinshipKey(kinship)}
          >
            <span className="min-w-0 font-medium">
              {describeKinship(kinship, snapshot, locale)}
            </span>
            <span className="text-muted-foreground shrink-0 text-xs tabular-nums">
              {t(`facts.kind.${kinship.kind}`)}
              {kinship.kind === "blood"
                ? ` · ${t("relationships.distance", { down: kinship.down, up: kinship.up })}`
                : ""}
            </span>
          </Toggle>
        ))}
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

const Facts = ({ kinship, all }: { kinship: Kinship; all: Kinship[] }) => {
  const { t } = useTranslation("kinship");
  const locale = useLocale();
  const degree = civilDegree(kinship);
  const share = relatedness(all);
  const hasLine = kinship.up + kinship.down > 0;
  const percent = new Intl.NumberFormat(locale, {
    maximumFractionDigits: 2,
    style: "percent",
  }).format(share);
  return (
    <div className="flex flex-col gap-3">
      <dl className="border-border bg-elevated divide-border divide-y rounded-lg border px-3 text-sm">
        <Fact label={t("facts.type")} value={t(`facts.kind.${kinship.kind}`)} />
        {hasLine ? (
          <>
            <Fact label={t("facts.up")} value={String(kinship.up)} />
            <Fact label={t("facts.down")} value={String(kinship.down)} />
          </>
        ) : null}
        {degree === null ? null : (
          <Fact label={t("facts.degree")} value={String(degree)} />
        )}
        {share > 0 ? <Fact label={t("facts.share")} value={percent} /> : null}
      </dl>
      {kinship.half ? (
        <p className="text-muted-foreground text-xs">{t("facts.half")}</p>
      ) : null}
      {kinship.nonBiological ? (
        <p className="text-warning text-xs">{t("facts.nonBiological")}</p>
      ) : null}
      {kinship.commonAncestorIds.length > 0 ? (
        <div className="flex flex-col gap-1">
          <p className="text-muted-foreground text-xs">
            {t("facts.commonAncestors")}
          </p>
          <ul className="border-border bg-elevated flex flex-col rounded-lg border p-1">
            {kinship.commonAncestorIds.map((personId) => (
              <li key={personId}>
                <PersonChip className="w-full" personId={personId} />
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
          setFocusPerson(personId);
          navigate({ id: personId, view: "graph" });
        }}
      >
        <NetworkIcon aria-hidden="true" />
        {t("actions.showInGraph", { name })}
      </Button>
      <Button
        onClick={() => {
          navigate({ id: personId, view: "person" });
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
  const kinships = useMemo(
    () => collectKinships(snapshot, fromId, toId),
    [snapshot, fromId, toId]
  );
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const selected =
    kinships.find((kinship) => kinshipKey(kinship) === selectedKey) ??
    kinships[0];

  if (!selected) {
    return (
      <div className="flex flex-col items-center gap-2">
        <EmptyState
          description={`${t("notRelated.description", { count: DEFAULT_MAX_GENERATIONS })} ${t("notRelated.hint")}`}
          icon={<UnlinkIcon />}
          title={t("notRelated.title")}
        />
        <Actions fromId={fromId} toId={toId} />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <Headline fromId={fromId} kinship={selected} toId={toId} />
      {kinships.length > 1 ? (
        <RelationshipList
          kinships={kinships}
          onSelect={setSelectedKey}
          selectedKey={kinshipKey(selected)}
        />
      ) : null}
      <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_16rem]">
        <Section title={t("path.title")}>
          <PathDiagramView fromId={fromId} kinship={selected} toId={toId} />
        </Section>
        <Section title={t("facts.title")}>
          <Facts all={kinships} kinship={selected} />
        </Section>
      </div>
      <Actions fromId={fromId} toId={toId} />
    </div>
  );
};
