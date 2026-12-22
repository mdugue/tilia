import type { ReactNode } from "react";

import { TextAreaField } from "../../components/editors/form-parts";
import { useLocale, useTranslation } from "../../i18n";
import {
  COVER_GROUNDS,
  COVER_MOTIFS,
  dedicationsIn,
  MOST_COVERS,
} from "./back-parts";
import type { BackCounts, HeldCount } from "./back-parts";
import { Choice } from "./choice";
import { FOLD_TEXTS, isWhole, paperUnder } from "./fold";
import type { PosterLook } from "./look";
import { isLargePaper, panelSize } from "./paper";
import type { Output, PaperFit } from "./paper";
import { centimetres, PaperAdvice, SmallestNote } from "./print-step";
import { SwitchRow } from "./section-title";
import type { Plan } from "./use-plan";

/** How a plan is looked at: one of its sides laid flat, or folded up in the hand. */
export const PLAN_SIDES = ["front", "back", "folded"] as const;
export type PlanSide = (typeof PLAN_SIDES)[number];

/** A line of explanation under a control. */
const Note = ({ children }: { children: ReactNode }) => (
  <p className="text-muted-foreground m-0 text-xs">{children}</p>
);

/** What the plan measures in the hand, and in how many panels it opens. */
const PocketNote = ({ fit }: { fit: PaperFit }) => {
  const { t } = useTranslation("poster");
  const locale = useLocale();
  if (!fit.panels) {
    return null;
  }
  const { columns, rows } = fit.panels;
  const panel = panelSize(fit.panels, fit);
  return (
    <Note>
      {t("plan.pocket", {
        columns,
        height: centimetres(panel.height, locale),
        rows,
        width: centimetres(panel.width, locale),
      })}
    </Note>
  );
};

/** How the names of the plan come out: on creases or beside them all. */
const CreaseNote = ({
  crossed,
  fit,
}: {
  crossed: number | null;
  fit: PaperFit;
}) => {
  const { t } = useTranslation("poster");
  const count = crossed ?? 0;
  const tooSmall =
    fit.readability === "partly" || fit.readability === "tooSmall";
  return (
    <Note>
      {crossed === 0 ? t("plan.clear") : null}
      {count > 0 ? t("plan.crossed", { count }) : null}
      {crossed === null ? t("plan.bent") : null}
      {tooSmall ? ` ${t("plan.tooSmall")}` : null}
    </Note>
  );
};

/** How the printed sheet is folded, step by step. */
const FoldSteps = ({ fit }: { fit: PaperFit }) => {
  const { t } = useTranslation("poster");
  const paper = paperUnder(fit.width, fit.height);
  const exact = isWhole(fit.paper);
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

/** Under a part that not all of it finds room for: how much does. */
const HeldNote = ({ counted }: { counted: HeldCount | null }) => {
  const { t } = useTranslation("poster");
  if (!counted || (counted.held === counted.of && counted.of > 0)) {
    return null;
  }
  return (
    <Note>
      {counted.of === 0
        ? t("plan.nobody")
        : t("plan.held", { count: counted.of, held: counted.held })}
    </Note>
  );
};

/** What the back carries, each part on its own: only the cover and the register are on at first. */
const BackSection = ({
  blank,
  counts,
  look,
  onChange,
  onRecipients,
  recipients,
}: {
  blank: boolean;
  counts: BackCounts;
  look: PosterLook;
  onChange: (change: Partial<PosterLook>) => void;
  /** Who the plans are for, one a line. */
  recipients: string;
  onRecipients: (written: string) => void;
}) => {
  const { t } = useTranslation("poster");
  const surplus = dedicationsIn(recipients).length - MOST_COVERS;
  return (
    <section className="flex flex-col gap-2">
      <span className="text-sm font-medium">{t("plan.back")}</span>
      <SwitchRow
        checked={look.foldCover}
        onChange={(foldCover) => {
          onChange({ foldCover });
        }}
      >
        {t("plan.cover")}
      </SwitchRow>
      {look.foldCover ? (
        <>
          <Choice
            label={t("plan.motif.label")}
            nameOf={(value) => t(`plan.motif.${value}`)}
            onChange={(foldMotif) => {
              onChange({ foldMotif });
            }}
            value={look.foldMotif}
            values={COVER_MOTIFS}
          />
          <Choice
            label={t("plan.ground.label")}
            nameOf={(value) => t(`plan.ground.${value}`)}
            onChange={(foldGround) => {
              onChange({ foldGround });
            }}
            value={look.foldGround}
            values={COVER_GROUNDS}
          />
          <div className="flex flex-col gap-1">
            <TextAreaField
              label={t("plan.dedication.label")}
              onChange={onRecipients}
              placeholder={t("plan.dedication.example")}
              rows={2}
              value={recipients}
            />
            <Note>{t("plan.dedication.hint")}</Note>
            {surplus > 0 ? (
              <Note>
                {t("plan.dedication.most", {
                  count: surplus,
                  most: MOST_COVERS,
                })}
              </Note>
            ) : null}
          </div>
        </>
      ) : null}
      <SwitchRow
        checked={look.foldRegister}
        onChange={(foldRegister) => {
          onChange({ foldRegister });
        }}
      >
        {t("register.title")}
      </SwitchRow>
      {counts.leftOut > 0 ? (
        <Note>{t("plan.leftOut", { count: counts.leftOut })}</Note>
      ) : null}
      <SwitchRow
        checked={look.foldGaps}
        onChange={(foldGaps) => {
          onChange({ foldGaps });
        }}
      >
        {t("plan.gaps.title")}
      </SwitchRow>
      <HeldNote counted={counts.gaps} />
      <SwitchRow
        checked={look.foldLives}
        onChange={(foldLives) => {
          onChange({ foldLives });
        }}
      >
        {t("plan.lives.title")}
      </SwitchRow>
      <HeldNote counted={counts.lives} />
      <SwitchRow
        checked={look.foldNotes}
        onChange={(foldNotes) => {
          onChange({ foldNotes });
        }}
      >
        {t("plan.notes")}
      </SwitchRow>
      {counts.notes === 0 ? <Note>{t("plan.full")}</Note> : null}
      {blank ? <Note>{t("plan.blank")}</Note> : null}
    </section>
  );
};

/**
 * A folded plan's paper: the sheet that suits the tree or another one, how
 * large its names are, what its back carries, and how it is folded.
 */
export const PlanPanel = ({
  blank,
  counts,
  plan: { crossed, fits, ready, recommended },
  look,
  onLook,
  onChoosePaper,
  onSide,
  onOutput,
  onRecipients,
  output,
  recipients,
  side,
}: {
  plan: Plan;
  /** Nothing is printed on the back. */
  blank: boolean;
  /** How much of the back's parts finds room. */
  counts: BackCounts;
  recipients: string;
  onRecipients: (written: string) => void;
  look: PosterLook;
  onLook: (change: Partial<PosterLook>) => void;
  onChoosePaper: (id: string) => void;
  /** How the plan is shown now. */
  side: PlanSide;
  onSide: (side: PlanSide) => void;
  output: Output;
  onOutput: (output: Output) => void;
}) => {
  const { t } = useTranslation("poster");
  if (!ready) {
    return null;
  }
  const { fit } = ready;
  const shop = output === "shop";
  /** What was changed is on the back: it is turned over to show it. */
  const showBack = () => {
    if (side === "front") {
      onSide("back");
    }
  };
  return (
    <>
      <section className="flex flex-col gap-1.5">
        <span className="text-sm font-medium">{t("plan.side.label")}</span>
        <Choice
          label={t("plan.side.label")}
          nameOf={(value) => t(`plan.side.${value}`)}
          onChange={onSide}
          value={side}
          values={PLAN_SIDES.filter((value) => !(blank && value === "back"))}
        />
      </section>
      <section className="flex flex-col gap-2">
        <PaperAdvice
          chosen={fit}
          fits={fits}
          onChoose={onChoosePaper}
          recommended={recommended}
        />
        <SmallestNote fit={fit} />
        <PocketNote fit={fit} />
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
      <BackSection
        blank={blank}
        counts={counts}
        look={look}
        onChange={(change) => {
          onLook(change);
          showBack();
        }}
        onRecipients={(written) => {
          onRecipients(written);
          showBack();
        }}
        recipients={recipients}
      />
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
      {isLargePaper(fit.paper) || shop ? <Note>{t("plusNote")}</Note> : null}
    </>
  );
};
