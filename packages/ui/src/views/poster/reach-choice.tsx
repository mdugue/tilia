import { OptionSelect } from "../../components/editors/form-parts";
import { useTranslation } from "../../i18n";
import { INCLUDE_KEYS } from "./include";
import type { PosterLayout } from "./layout";
import type { PosterLook } from "./look";
import { SectionTitle, SwitchRow } from "./section-title";

/** The degrees of kinship a poster can be held to; 0 stands for all. */
const REACHES = [0, 1, 2, 3, 4, 5, 6] as const;

export interface Scope {
  /** Only relatives this many degrees away; null: all. */
  reach: number | null;
  onReach: (reach: number | null) => void;
  /** The poster as laid out: who the reach and the switches leave out. */
  laid: PosterLayout | undefined;
  look: PosterLook;
  onLook: (change: Partial<PosterLook>) => void;
}

/** The switches that are about someone on this poster. */
const includesOf = ({ laid }: Scope) =>
  INCLUDE_KEYS.filter((key) => (laid?.included?.[key] ?? 0) > 0);

/** Whether there is any of them to switch. */
export const includesShown = (scope: Scope): boolean =>
  includesOf(scope).length > 0;

/**
 * Who else comes on besides the line of blood: earlier partners, step
 * children, infants, the unnamed, each with how many it concerns. A switch
 * that is about no one is left out.
 */
export const IncludeChoice = ({ scope }: { scope: Scope }) => {
  const { t } = useTranslation("poster");
  const { laid, look, onLook } = scope;
  return (
    <div className="flex flex-col gap-2">
      <SectionTitle>{t("include.title")}</SectionTitle>
      {includesOf(scope).map((key) => (
        <SwitchRow
          checked={look[key]}
          key={key}
          onChange={(next) => {
            onLook({ [key]: next });
          }}
        >
          <span className="flex-1">{t(`include.${key}`)}</span>
          <span className="text-muted-foreground tabular-nums">
            {laid?.included?.[key]}
          </span>
        </SwitchRow>
      ))}
    </div>
  );
};

/** How far a poster reaches, the same for every kind: a degree of kinship. */
export const ReachChoice = ({ scope }: { scope: Scope }) => {
  const { t } = useTranslation("poster");
  const { reach, onReach, laid } = scope;
  const left = laid?.left;
  return (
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
  );
};
