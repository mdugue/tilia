import { Button } from "@ui-sdk/react/button";
import {
  Collapsible,
  CollapsiblePanel,
  CollapsibleTrigger,
} from "@ui-sdk/react/collapsible";
import { ChevronRightIcon, XIcon } from "lucide-react";

import { OptionSelect } from "../../components/editors/form-parts";
import { useTranslation } from "../../i18n";
import { useLabels } from "../../lib/labels";
import { INCLUDE_KEYS } from "./include";
import type { IncludeCounts } from "./include";
import type { PosterLayout } from "./layout";
import type { PosterLook } from "./look";
import { SectionTitle, SwitchRow } from "./section-title";

/** The degrees of kinship a poster can be held to; 0 stands for all. */
const REACHES = [0, 1, 2, 3, 4, 5, 6] as const;

export interface Scope {
  /** Only relatives this many degrees away; null: all. */
  reach: number | null;
  onReach: (reach: number | null) => void;
  /** Persons whose branch is cut off. */
  cut: readonly string[];
  onRestore: (personId: string) => void;
  /** The poster as laid out: who the reach and the switches leave out. */
  laid: PosterLayout | undefined;
  look: PosterLook;
  onLook: (change: Partial<PosterLook>) => void;
}

/**
 * Who comes on besides the line of blood, folded away: earlier partners,
 * in-laws' forebears, step children, infants, the unnamed, and whether the
 * living show their years. A switch that is about no one is left out.
 */
const IncludeChoice = ({
  counts,
  look,
  onLook,
}: {
  counts: IncludeCounts | undefined;
  look: PosterLook;
  onLook: (change: Partial<PosterLook>) => void;
}) => {
  const { t } = useTranslation("poster");
  return (
    <Collapsible className="flex flex-col gap-2">
      <CollapsibleTrigger
        className="justify-start px-0"
        data-variant="ghost"
        render={<Button />}
      >
        <ChevronRightIcon aria-hidden="true" className="urahn-disclosure" />
        {t("include.title")}
      </CollapsibleTrigger>
      <CollapsiblePanel className="flex flex-col gap-2">
        {INCLUDE_KEYS.filter((key) => (counts?.[key] ?? 0) > 0).map((key) => (
          <SwitchRow
            checked={look[key]}
            key={key}
            onChange={(next) => {
              onLook({ [key]: next });
            }}
          >
            <span className="flex-1">{t(`include.${key}`)}</span>
            <span className="text-muted-foreground tabular-nums">
              {counts?.[key]}
            </span>
          </SwitchRow>
        ))}
        <SwitchRow
          checked={look.livingDates}
          onChange={(next) => {
            onLook({ livingDates: next });
          }}
        >
          {t("include.livingDates")}
        </SwitchRow>
        <p className="text-muted-foreground m-0 text-xs">{t("include.hint")}</p>
      </CollapsiblePanel>
    </Collapsible>
  );
};

/**
 * How far a poster reaches, the same for every kind: a degree of kinship
 * for the whole, and the branches cut by hand, each with its way back.
 */
export const ReachChoice = ({
  scope: { reach, onReach, cut, onRestore, laid, look, onLook },
}: {
  scope: Scope;
}) => {
  const { t } = useTranslation("poster");
  const labels = useLabels();
  const left = laid?.left;
  return (
    <>
      <OptionSelect
        label={t("reach.label")}
        onChange={(next) => {
          onReach(next === "0" ? null : Number(next));
        }}
        options={REACHES.map((value) => ({
          label: value === 0 ? t("reach.all") : t(`reach.d${value}`),
          value: String(value),
        }))}
        value={String(reach ?? 0)}
      />
      <p className="text-muted-foreground m-0 text-xs">
        {reach === null || !left
          ? t("reach.hint")
          : t("reach.left", { count: left })}
      </p>
      <IncludeChoice counts={laid?.included} look={look} onLook={onLook} />
      <SectionTitle>{t("cut.title")}</SectionTitle>
      {cut.length === 0 ? (
        <p className="text-muted-foreground m-0 text-xs">{t("cut.hint")}</p>
      ) : (
        <ul className="m-0 flex list-none flex-wrap gap-1.5 p-0">
          {cut.map((personId) => (
            <li key={personId}>
              <Button
                aria-label={`${labels.person(personId)}: ${t("cut.restore")}`}
                className="h-7 rounded-full ps-3 pe-2 text-xs"
                data-variant="outline"
                onClick={() => {
                  onRestore(personId);
                }}
              >
                {labels.person(personId)}
                <XIcon aria-hidden="true" />
              </Button>
            </li>
          ))}
        </ul>
      )}
    </>
  );
};
