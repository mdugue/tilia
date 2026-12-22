import { useTranslation } from "../../i18n";
import { Choice } from "./choice";
import { FOLD_TEXTS, paperUnder } from "./fold";
import { namesLeftOut } from "./fold-back";
import type { FoldBack } from "./fold-back";
import type { PosterLook } from "./look";
import { isLargePaper } from "./paper";
import type { PaperFit } from "./paper";
import { PaperAdvice, SmallestNote } from "./print-step";
import type { Output } from "./print-step";
import { SwitchRow } from "./section-title";
import type { Plan } from "./use-plan";

/** The two sides of a plan, one shown at a time. */
export const PLAN_SIDES = ["front", "back"] as const;
export type PlanSide = (typeof PLAN_SIDES)[number];

/** How the names of the plan come out: on creases or beside them all. */
const CreaseNote = ({ crossed, fit }: { crossed: number; fit: PaperFit }) => {
  const { t } = useTranslation("poster");
  const tooSmall =
    fit.readability === "partly" || fit.readability === "tooSmall";
  return (
    <p className="text-muted-foreground m-0 text-xs">
      {crossed === 0 ? t("plan.clear") : t("plan.crossed", { count: crossed })}
      {tooSmall ? ` ${t("plan.tooSmall")}` : null}
    </p>
  );
};

/** How the printed sheet is folded, step by step. */
const FoldSteps = ({ fit }: { fit: PaperFit }) => {
  const { t } = useTranslation("poster");
  const paper = paperUnder(fit.width, fit.height);
  const exact = fit.paper.id.startsWith("A");
  return (
    <section className="flex flex-col gap-1.5">
      <h3 className="m-0 text-sm font-medium">{t("plan.steps.title")}</h3>
      <ol className="text-muted-foreground m-0 flex list-decimal flex-col gap-1 ps-4 text-xs">
        <li>
          {t(fit.landscape ? "plan.steps.printShort" : "plan.steps.printLong")}
        </li>
        {exact ? null : (
          <li>
            {paper ? t("plan.steps.cut", { paper }) : t("plan.steps.cutRoll")}
          </li>
        )}
        {(fit.panels?.rows ?? 1) > 1 ? <li>{t("plan.steps.rows")}</li> : null}
        <li>{t("plan.steps.columns")}</li>
        <li>{t("plan.steps.turn")}</li>
      </ol>
    </section>
  );
};

/**
 * A folded plan's paper: the sheet that suits the tree or another one, how
 * large its names are, what its back carries, and how it is folded.
 */
export const PlanPanel = ({
  back,
  plan: { crossed, fits, ready, recommended },
  look,
  onLook,
  onChoosePaper,
  onSide,
  onOutput,
  output,
  side,
}: {
  plan: Plan;
  back: FoldBack | null;
  look: PosterLook;
  onLook: (change: Partial<PosterLook>) => void;
  onChoosePaper: (id: string) => void;
  /** The side shown; `null` while the back is blank. */
  side: PlanSide | null;
  onSide: (side: PlanSide) => void;
  output: Output;
  onOutput: (output: Output) => void;
}) => {
  const { t } = useTranslation("poster");
  if (!ready) {
    return null;
  }
  const { fit } = ready;
  const leftOut = back ? namesLeftOut(back, fit.panels, fit.height) : 0;
  const shop = output === "shop";
  return (
    <>
      <section className="flex flex-col gap-2">
        <PaperAdvice
          chosen={fit}
          fits={fits}
          onChoose={onChoosePaper}
          recommended={recommended}
        />
        <SmallestNote fit={fit} />
        <CreaseNote crossed={crossed} fit={fit} />
      </section>
      <section className="flex flex-col gap-1.5">
        <span className="text-sm font-medium">{t("plan.text.label")}</span>
        <Choice
          label={t("plan.text.label")}
          nameOf={(value) => t(`plan.text.${value}`)}
          onChange={(foldText) => {
            onLook({ foldText });
          }}
          value={look.foldText}
          values={FOLD_TEXTS}
        />
      </section>
      <section className="flex flex-col gap-2">
        <span className="text-sm font-medium">{t("plan.back")}</span>
        {side ? (
          <Choice
            label={t("plan.side.label")}
            nameOf={(value) => t(`plan.side.${value}`)}
            onChange={onSide}
            value={side}
            values={PLAN_SIDES}
          />
        ) : null}
        <SwitchRow
          checked={look.foldCover}
          onChange={(foldCover) => {
            onLook({ foldCover });
            onSide("back");
          }}
        >
          {t("plan.cover")}
        </SwitchRow>
        <SwitchRow
          checked={look.foldRegister}
          onChange={(foldRegister) => {
            onLook({ foldRegister });
            onSide("back");
          }}
        >
          {t("register.title")}
        </SwitchRow>
        {leftOut > 0 ? (
          <p className="text-muted-foreground m-0 text-xs">
            {t("plan.leftOut", { count: leftOut })}
          </p>
        ) : null}
      </section>
      <SwitchRow
        checked={shop}
        onChange={(next) => {
          onOutput(next ? "shop" : "sheet");
        }}
        plus
      >
        {t("output.shop")}
      </SwitchRow>
      <FoldSteps fit={fit} />
      {isLargePaper(fit.paper) || shop ? (
        <p className="text-muted-foreground m-0 text-xs">{t("plusNote")}</p>
      ) : null}
    </>
  );
};
