import { Button } from "@ui-sdk/react/button";
import { XIcon } from "lucide-react";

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
 * Who comes on besides the line of blood: earlier partners, in-laws'
 * forebears, step children, infants, the unnamed, each with how many it
 * concerns, and whether the living show their years. A switch that is
 * about no one is left out.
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
    <div className="flex flex-col gap-2">
      <SectionTitle>{t("include.title")}</SectionTitle>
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
        checked={look.livingYears}
        onChange={(next) => {
          onLook({ livingYears: next });
        }}
      >
        {t("include.livingDates")}
      </SwitchRow>
    </div>
  );
};

/** The branches cut by hand, each with its way back; else how to cut one. */
export const CutChoice = ({
  scope: { cut, onRestore },
}: {
  scope: Pick<Scope, "cut" | "onRestore">;
}) => {
  const { t } = useTranslation("poster");
  const labels = useLabels();
  if (cut.length === 0) {
    return <p className="text-muted-foreground m-0 text-xs">{t("cut.hint")}</p>;
  }
  return (
    <div className="flex flex-col gap-2">
      <SectionTitle>{t("cut.title")}</SectionTitle>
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
              <span>{labels.person(personId)}</span>
              <XIcon aria-hidden="true" />
            </Button>
          </li>
        ))}
      </ul>
    </div>
  );
};

/**
 * How far a poster reaches, the same for every kind: a degree of kinship
 * for the whole, who else comes on, and the branches cut by hand.
 */
export const ReachChoice = ({ scope }: { scope: Scope }) => {
  const { t } = useTranslation("poster");
  const { reach, onReach, laid, look, onLook } = scope;
  const left = laid?.left;
  return (
    <>
      <div className="flex flex-col gap-1">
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
        {reach !== null && left ? (
          <p className="text-muted-foreground m-0 text-xs">
            {t("reach.left", { count: left })}
          </p>
        ) : null}
      </div>
      <IncludeChoice counts={laid?.included} look={look} onLook={onLook} />
      <CutChoice scope={scope} />
    </>
  );
};
