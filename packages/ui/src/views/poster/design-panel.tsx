import {
  Accordion,
  AccordionHeader,
  AccordionItem,
  AccordionPanel,
  AccordionTrigger,
} from "@ui-sdk/react/accordion";
import { Button } from "@ui-sdk/react/button";
import type { TFunction } from "i18next";
import {
  ChartGanttIcon,
  FrameIcon,
  MailIcon,
  MapIcon,
  NetworkIcon,
  RainbowIcon,
  RotateCcwIcon,
  SunIcon,
} from "lucide-react";
import type { ReactNode } from "react";

import { OptionSelect, TextField } from "../../components/editors/form-parts";
import { RootPersonButton } from "../../components/person-picker/root-button";
import { useLocale, useTranslation } from "../../i18n";
import { useLabels } from "../../lib/labels";
import { ARRANGEMENTS } from "./arrange";
import { FONT_NAMES, THEME_NAMES } from "./art";
import { useSeasonGreeting } from "./card";
import { Choice } from "./choice";
import { ColoursSection } from "./colour-choice";
import type { GroupHues } from "./colour-choice";
import { entryWidth, hueOf } from "./colours";
import type { LegendEntry } from "./colours";
import {
  familiesShown,
  FamiliesChoice,
  familiesSummary,
} from "./families-choice";
import type { KinScope } from "./families-choice";
import { FAN_FORMS, fanFormOf, SHAPED_FORMS } from "./fan";
import type { FanForm } from "./fan";
import { StemsGuide } from "./guide";
import {
  choosesColouring,
  POSTER_KINDS,
  POSTER_PARTS,
  SIBLING_MODES,
  TREE_FORMS,
  BOX_STYLES,
} from "./layout";
import type {
  BoxStyle,
  PosterKind,
  PosterLayout,
  PosterPart,
  TreeForm,
} from "./layout";
import {
  FORMATS,
  GENERATIONS,
  marksSomeone,
  reachOffered,
  sideOf,
  colouringKeyOf,
} from "./look";
import type { Format, PosterLook } from "./look";
import { SHEET_SIDES, sheetAround } from "./paper";
import { centimetres } from "./print-step";
import { IncludeChoice, ReachChoice } from "./reach-choice";
import type { Scope } from "./reach-choice";
import { drawingHeight, footLegend } from "./register";
import { DESCENTS, LINE_DESCENTS } from "./rings";
import { SwitchRow } from "./section-title";

/*
 * The panel beside the poster while it is designed. Most of it can also be
 * done on the poster itself by pressing on it; the panel is the way there
 * for the keyboard and holds what the poster cannot show.
 */

const KIND_ICONS: Record<PosterKind, ReactNode> = {
  fan: <RainbowIcon aria-hidden="true" />,
  stems: <SunIcon aria-hidden="true" />,
  timeline: <ChartGanttIcon aria-hidden="true" />,
  tree: <NetworkIcon aria-hidden="true" />,
};

const FORMAT_ICONS: Record<Format, ReactNode> = {
  card: <MailIcon aria-hidden="true" />,
  plan: <MapIcon aria-hidden="true" />,
  poster: <FrameIcon aria-hidden="true" />,
};

/** What is made: a poster, a plan to fold, or a card. */
const FormatChoice = ({
  format,
  onChange,
}: {
  format: Format;
  onChange: (format: Format) => void;
}) => {
  const { t } = useTranslation("poster");
  return (
    <Choice
      label={t("format.label")}
      nameOf={(value) => t(`format.${value}`)}
      onChange={onChange}
      pictures={FORMAT_ICONS}
      value={format}
      values={FORMATS}
    />
  );
};

/** The four kinds of poster, each with its icon above its name. */
const KindChoice = ({
  kind,
  onChange,
}: {
  kind: PosterKind;
  onChange: (kind: PosterKind) => void;
}) => {
  const { t } = useTranslation("poster");
  return (
    <Choice
      label={t("kind.label")}
      nameOf={(value) => t(`kind.${value}`)}
      onChange={onChange}
      pictures={KIND_ICONS}
      stacked
      value={kind}
      values={POSTER_KINDS}
    />
  );
};

/**
 * Stems: whose line a child carries on, and the bridges between fans; on a
 * timeline, which parent a child stands under.
 */
const StemsChoice = ({
  look,
  onChange,
  both,
  bridges,
}: {
  /** Whether both parents can be followed alike. */
  both: boolean;
  look: PosterLook;
  onChange: (change: Partial<PosterLook>) => void;
  bridges: boolean;
}) => {
  const { t } = useTranslation("poster");
  // Stems and trees need one line; the timeline can also follow both parents alike.
  const offered = both ? DESCENTS : LINE_DESCENTS;
  const shown = !both && look.descent === "both" ? "father" : look.descent;
  return (
    <>
      <Choice
        label={t("descent.label")}
        nameOf={(value) => t(`descent.${value}`)}
        onChange={(next) => {
          onChange({ descent: next });
        }}
        value={shown}
        values={offered}
      />
      {bridges ? <BridgesChoice look={look} onChange={onChange} /> : null}
    </>
  );
};

/** Stems: how the fans are laid on the sheet. */
const ArrangementChoice = ({
  look,
  onChange,
}: {
  look: PosterLook;
  onChange: (change: Partial<PosterLook>) => void;
}) => {
  const { t } = useTranslation("poster");
  return (
    <OptionSelect
      label={t("arrangement.label")}
      onChange={(next) => {
        onChange({ arrangement: next });
      }}
      options={ARRANGEMENTS.map((value) => ({
        label: t(`arrangement.${value}`),
        value,
      }))}
      value={look.arrangement}
    />
  );
};

/** Fan: the children of a couple under both parents, as one family. */
const CoupleChoice = ({
  look,
  onChange,
}: {
  look: PosterLook;
  onChange: (change: Partial<PosterLook>) => void;
}) => {
  const { t } = useTranslation("poster");
  return (
    <SwitchRow
      checked={look.families}
      onChange={(next) => {
        onChange({ families: next });
      }}
    >
      {t("families.label")}
    </SwitchRow>
  );
};

/** A fan of ancestors: the fields of those no one knows yet stay as outlines. */
const EmptyFieldsChoice = ({
  look,
  onChange,
}: {
  look: PosterLook;
  onChange: (change: Partial<PosterLook>) => void;
}) => {
  const { t } = useTranslation("poster");
  return (
    <SwitchRow
      checked={look.emptyFields}
      onChange={(next) => {
        onChange({ emptyFields: next });
      }}
    >
      {t("emptyFields")}
    </SwitchRow>
  );
};

/** A small sheet with the fan drawn the way each form lays it. */
const FORM_SHAPES: Record<FanForm, string> = {
  centred: "M7 11a5 5 0 0 1 10 0Z",
  corner: "M4 16V4a12 12 0 0 1 12 12Z",
  side: "M5.5 15.5a8 8 0 0 1 11-11.3L11 11Z",
  tight: "M4 14a8 8 0 0 1 16 0Z",
};

const FormPicture = ({ form }: { form: FanForm }) => (
  <svg
    aria-hidden="true"
    fill="none"
    height="20"
    viewBox="0 0 24 20"
    width="24"
  >
    <rect
      height="18"
      rx="1.5"
      stroke="currentColor"
      strokeOpacity="0.45"
      width="22"
      x="1"
      y="1"
    />
    <path d={FORM_SHAPES[form]} fill="currentColor" />
  </svg>
);

const FORM_PICTURES: Record<FanForm, ReactNode> = {
  centred: <FormPicture form="centred" />,
  corner: <FormPicture form="corner" />,
  side: <FormPicture form="side" />,
  tight: <FormPicture form="tight" />,
};

/** Fan: where it lies on the sheet, as four small pictures to choose from. */
const FanFormChoice = ({
  look,
  part,
  onChange,
}: {
  look: PosterLook;
  part: PosterPart;
  onChange: (change: Partial<PosterLook>) => void;
}) => {
  const { t } = useTranslation("poster");
  const shaped = part === "ancestors";
  // Turned and corner forms are drawn for ancestors; elsewhere the fan lies close fitted.
  const shown = fanFormOf(part, look.fanForm);
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-sm font-medium">{t("fanForm.label")}</span>
      <Choice
        disabled={(value) => !shaped && SHAPED_FORMS.includes(value)}
        label={t("fanForm.label")}
        nameOf={(value) => t(`fanForm.${value}`)}
        onChange={(fanForm) => {
          onChange({ fanForm });
        }}
        pictures={FORM_PICTURES}
        stacked
        value={shown}
        values={FAN_FORMS}
      />
    </div>
  );
};

/** A small sheet with the tree drawn the way each form lays it. */
const TREE_SHAPES: Record<TreeForm, string> = {
  arc: "M5 14a7 7 0 0 1 14 0h-2a5 5 0 0 0-10 0Z M11 12h2v2h-2Z",
  classic:
    "M10 4h4v2h-4Z M6 9h4v2H6Z M14 9h4v2h-4Z M4 14h4v2H4Z M16 14h4v2h-4Z",
  sideways: "M15 9h4v2h-4Z M10 5h4v2h-4Z M10 13h4v2h-4Z M5 9h4v2H5Z",
  staggered:
    "M10 4h4v2h-4Z M7 8h4v2H7Z M13 10h4v2h-4Z M5 14h4v2H5Z M15 15h4v2h-4Z",
};

const TreePicture = ({ form }: { form: TreeForm }) => (
  <svg
    aria-hidden="true"
    fill="none"
    height="20"
    viewBox="0 0 24 20"
    width="24"
  >
    <rect
      height="18"
      rx="1.5"
      stroke="currentColor"
      strokeOpacity="0.45"
      width="22"
      x="1"
      y="1"
    />
    <path d={TREE_SHAPES[form]} fill="currentColor" />
  </svg>
);

const TREE_PICTURES: Record<TreeForm, ReactNode> = {
  arc: <TreePicture form="arc" />,
  classic: <TreePicture form="classic" />,
  sideways: <TreePicture form="sideways" />,
  staggered: <TreePicture form="staggered" />,
};

/** Tree: how the generations lie, as four small pictures to choose from. */
const TreeFormChoice = ({
  plan,
  look,
  onChange,
}: {
  /** A plan to fold can take the form that suits its sheet by itself. */
  plan: boolean;
  look: PosterLook;
  onChange: (change: Partial<PosterLook>) => void;
}) => {
  const { t } = useTranslation("poster");
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-sm font-medium">{t("treeForm.label")}</span>
      {plan ? (
        <SwitchRow
          checked={look.foldForm === "auto"}
          onChange={(next) => {
            onChange({ foldForm: next ? "auto" : look.treeForm });
          }}
        >
          {t("plan.anyForm")}
        </SwitchRow>
      ) : null}
      {plan && look.foldForm === "auto" ? null : (
        <Choice
          label={t("treeForm.label")}
          nameOf={(value) => t(`treeForm.${value}`)}
          onChange={(treeForm) => {
            onChange(plan ? { foldForm: treeForm } : { treeForm });
          }}
          pictures={TREE_PICTURES}
          stacked
          value={
            plan && look.foldForm !== "auto" ? look.foldForm : look.treeForm
          }
          values={TREE_FORMS}
        />
      )}
    </div>
  );
};

/** Upright, across, or (not for a fan) whichever lets the drawing be larger. */
const SheetChoice = ({
  kind,
  look,
  onChange,
}: {
  kind: PosterKind;
  look: PosterLook;
  onChange: (change: Partial<PosterLook>) => void;
}) => {
  const { t } = useTranslation("poster");
  const sides =
    kind === "fan"
      ? SHEET_SIDES.filter((side) => side !== "auto")
      : SHEET_SIDES;
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-sm font-medium">{t("sheet.label")}</span>
      <Choice
        label={t("sheet.label")}
        nameOf={(value) => t(`sheet.${value}`)}
        onChange={(sheet) => {
          // A fan's upright is "auto", so the other kinds still pick their larger side.
          onChange({
            sheet: kind === "fan" && sheet === "upright" ? "auto" : sheet,
          });
        }}
        value={sideOf(kind, look.sheet)}
        values={sides}
      />
    </div>
  );
};

/** Fan: the person's circle on a ring of paper around the family. */
const UmfeldChoice = ({
  look,
  onChange,
}: {
  look: PosterLook;
  onChange: (change: Partial<PosterLook>) => void;
}) => {
  const { t } = useTranslation("poster");
  return (
    <SwitchRow
      checked={look.umfeld}
      onChange={(next) => {
        onChange({ umfeld: next });
      }}
    >
      {t("umfeld.label")}
    </SwitchRow>
  );
};

/** Tree: which brothers and sisters stand beside the person. */
const SiblingsChoice = ({
  look,
  onChange,
}: {
  look: PosterLook;
  onChange: (change: Partial<PosterLook>) => void;
}) => {
  const { t } = useTranslation("poster");
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-sm font-medium">{t("siblings.label")}</span>
      <Choice
        label={t("siblings.label")}
        nameOf={(value) => t(`siblings.${value}`)}
        onChange={(siblings) => {
          onChange({ siblings });
        }}
        value={look.siblings}
        values={SIBLING_MODES}
      />
      {look.siblings === "all" ? (
        <SwitchRow
          checked={look.otherParents}
          onChange={(next) => {
            onChange({ otherParents: next });
          }}
        >
          {t("siblings.otherParents")}
        </SwitchRow>
      ) : null}
    </div>
  );
};

const BridgesChoice = ({
  look,
  onChange,
}: {
  look: PosterLook;
  onChange: (change: Partial<PosterLook>) => void;
}) => {
  const { t } = useTranslation("poster");
  return (
    <>
      <SwitchRow
        checked={look.bridges}
        onChange={(next) => {
          onChange({ bridges: next });
        }}
      >
        {t("bridges.label")}
      </SwitchRow>
      <SwitchRow
        checked={look.ties}
        onChange={(next) => {
          onChange({ ties: next });
        }}
      >
        {t("ties.label")}
      </SwitchRow>
    </>
  );
};

/** Which part of the family, as far as the kind can show it. */
const PartChoice = ({
  kind,
  part,
  onChange,
}: {
  kind: PosterKind;
  part: PosterPart;
  onChange: (part: PosterPart) => void;
}) => {
  const { t } = useTranslation("poster");
  const parts = POSTER_PARTS[kind];
  if (parts.length < 2) {
    return null;
  }
  return (
    <Choice
      label={t("part.label")}
      nameOf={(value) => t(`part.${value}`)}
      onChange={onChange}
      value={part}
      values={parts}
    />
  );
};

/**
 * The words on it: title (on a card the greeting and the line under it),
 * font, short names, legend and the credit line.
 */
const LookPanel = ({
  card,
  look,
  onChange,
  onTitle,
  title,
}: {
  card: boolean;
  look: PosterLook;
  onChange: (change: Partial<PosterLook>) => void;
  onTitle: (title: string) => void;
  title: string;
}) => {
  const { t } = useTranslation("poster");
  const season = useSeasonGreeting();
  return (
    <>
      {card ? (
        <TextField
          label={t("card.greetingField")}
          onChange={(greeting) => {
            onChange({ greeting });
          }}
          placeholder={season}
          value={look.greeting}
        />
      ) : null}
      <TextField
        label={card ? t("card.lineField") : t("titleField")}
        onChange={onTitle}
        value={title}
      />
      <OptionSelect
        label={t("font.label")}
        onChange={(next) => {
          onChange({ font: next });
        }}
        options={FONT_NAMES.map((value) => ({
          label: t(`font.${value}`),
          value,
        }))}
        value={look.font}
      />
      <SwitchRow
        checked={look.shortNames}
        onChange={(next) => {
          onChange({ shortNames: next });
        }}
      >
        {t("shortNames.label")}
      </SwitchRow>
      <SwitchRow
        checked={look.legend}
        onChange={(next) => {
          onChange({ legend: next });
        }}
      >
        {t("legendShown")}
      </SwitchRow>
      <SwitchRow
        checked={look.credit}
        onChange={(next) => {
          onChange({ credit: next });
        }}
        plus={!look.credit}
      >
        {card ? t("card.credit") : t("credit")}
      </SwitchRow>
      {look.credit ? null : (
        <p className="text-muted-foreground m-0 text-xs">{t("plusNote")}</p>
      )}
      <SwitchRow
        checked={look.frame}
        onChange={(next) => {
          onChange({ frame: next });
        }}
      >
        {t("frame")}
      </SwitchRow>
    </>
  );
};

/** What the kind shows, how large it is, and how to change it in place. */
const AboutPanel = ({
  kind,
  layout,
  look,
  groups,
  rootId,
}: {
  kind: PosterKind;
  layout: PosterLayout | null;
  look: PosterLook;
  groups: GroupHues;
  rootId: string;
}) => {
  const { t } = useTranslation("poster");
  const locale = useLocale();
  const undated = layout?.timeline?.undated ?? 0;
  const natural = layout
    ? sheetAround(
        layout.width,
        drawingHeight(layout),
        1,
        footLegend(layout).map(entryWidth)
      )
    : null;
  return (
    <>
      <p className="m-0">{t(`about.${kind}`)}</p>
      {layout && natural ? (
        <p className="m-0">
          {t("natural", {
            count: layout.shown,
            height: centimetres(natural.height, locale),
            width: centimetres(natural.width, locale),
          })}
        </p>
      ) : null}
      {undated > 0 ? (
        <p className="m-0">{t("undated", { count: undated })}</p>
      ) : null}
      <p className="m-0">{t("pick.hint")}</p>
      {layout?.sun ? (
        <StemsGuide
          colouring={look.colouring}
          descent={look.descent}
          highlightId={rootId}
          hues={groups.hues}
          tone={groups.tone}
          sun={layout.sun}
          theme={look.theme}
        />
      ) : null}
    </>
  );
};

/** The background of the paper, beside the colours of the drawing. */
const ThemeChoice = ({
  look,
  onChange,
}: {
  look: PosterLook;
  onChange: (change: Partial<PosterLook>) => void;
}) => {
  const { t } = useTranslation("poster");
  return (
    <OptionSelect
      label={t("theme.label")}
      onChange={(next) => {
        onChange({ theme: next });
      }}
      options={THEME_NAMES.map((value) => ({
        label: t(`theme.${value}`),
        value,
      }))}
      value={look.theme}
    />
  );
};

/** How far the drawing reaches, for a tree or a fan of one person. */
const GenerationsChoice = ({
  look,
  onChange,
}: {
  look: PosterLook;
  onChange: (change: Partial<PosterLook>) => void;
}) => {
  const { t } = useTranslation("poster");
  return (
    <OptionSelect
      label={t("generations")}
      onChange={(next) => {
        onChange({ generations: Number(next) });
      }}
      options={GENERATIONS.map((value) => ({
        label: t("generationCount", { count: value }),
        value: String(value),
      }))}
      value={String(look.generations)}
    />
  );
};

/** A small box drawn the way each style draws it. */
const BOX_PICTURES: Record<BoxStyle, ReactNode> = {
  filled: (
    <svg aria-hidden="true" height="20" viewBox="0 0 24 20" width="24">
      <rect
        fill="currentColor"
        fillOpacity="0.45"
        height="10"
        rx="2"
        width="18"
        x="3"
        y="5"
      />
      <path d="M7 10h10" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  ),
  outlined: (
    <svg
      aria-hidden="true"
      fill="none"
      height="20"
      viewBox="0 0 24 20"
      width="24"
    >
      <rect
        height="10"
        rx="2"
        stroke="currentColor"
        strokeWidth="1.2"
        width="18"
        x="3"
        y="5"
      />
      <path d="M7 10h10" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  ),
  text: (
    <svg
      aria-hidden="true"
      fill="none"
      height="20"
      viewBox="0 0 24 20"
      width="24"
    >
      <path
        d="M10 6h4"
        stroke="currentColor"
        strokeLinecap="round"
        strokeWidth="1.6"
      />
      <path d="M7 10h10M9 13.5h6" stroke="currentColor" strokeWidth="1.3" />
    </svg>
  ),
};

/** Tree: boxes filled, ringed or left out, and the faint bands under every other generation. */
const BoxStyleChoice = ({
  look,
  onChange,
}: {
  look: PosterLook;
  onChange: (change: Partial<PosterLook>) => void;
}) => {
  const { t } = useTranslation("poster");
  return (
    <>
      <div className="flex flex-col gap-1.5">
        <span className="text-sm font-medium">{t("boxStyle.label")}</span>
        <Choice
          label={t("boxStyle.label")}
          nameOf={(value) => t(`boxStyle.${value}`)}
          onChange={(boxStyle) => {
            onChange({ boxStyle });
          }}
          pictures={BOX_PICTURES}
          stacked
          value={look.boxStyle}
          values={BOX_STYLES}
        />
      </div>
      <SwitchRow
        checked={look.portraits}
        onChange={(next) => {
          onChange({ portraits: next });
        }}
      >
        {t("portraits.label")}
      </SwitchRow>
      <SwitchRow
        checked={look.bands}
        onChange={(next) => {
          onChange({ bands: next });
        }}
      >
        {t("bands.label")}
      </SwitchRow>
    </>
  );
};

/** Which choices of how it is built a kind and part offer. */
export const buildOf = (kind: PosterKind, part: PosterPart) => ({
  boxStyle: kind === "tree",
  colouring: choosesColouring(kind, part),
  deep: (kind === "tree" || kind === "fan") && part !== "everyone",
  emptyFields: kind === "fan" && part !== "descendants" && part !== "everyone",
  families: kind === "fan" && part !== "ancestors",
  fanForm: kind === "fan",
  siblings: kind === "tree" && (part === "ancestors" || part === "both"),
  stems: kind === "stems",
  treeForm: kind === "tree" && part !== "everyone",
  umfeld: kind === "fan",
});

/** How the drawing is laid: its form, boxes, families and lines. */
const BuildPanel = ({
  plan,
  kind,
  part,
  look,
  onChange,
}: {
  plan: boolean;
  kind: PosterKind;
  part: PosterPart;
  look: PosterLook;
  onChange: (change: Partial<PosterLook>) => void;
}) => {
  const {
    emptyFields,
    families,
    fanForm,
    treeForm,
    boxStyle,
    stems,
    colouring,
    umfeld,
  } = buildOf(kind, part);
  return (
    <>
      {fanForm ? (
        <FanFormChoice look={look} onChange={onChange} part={part} />
      ) : null}
      {treeForm ? (
        <TreeFormChoice look={look} onChange={onChange} plan={plan} />
      ) : null}
      {boxStyle ? <BoxStyleChoice look={look} onChange={onChange} /> : null}
      {stems ? <ArrangementChoice look={look} onChange={onChange} /> : null}
      {families ? <CoupleChoice look={look} onChange={onChange} /> : null}
      {emptyFields ? (
        <EmptyFieldsChoice look={look} onChange={onChange} />
      ) : null}
      {umfeld ? <UmfeldChoice look={look} onChange={onChange} /> : null}
      {colouring ? (
        <StemsChoice
          both={kind === "timeline"}
          bridges={stems}
          look={look}
          onChange={onChange}
        />
      ) : null}
    </>
  );
};

/** What the person button says: whom the poster is about, or whom it marks. */
const highlightLabel = (
  kind: PosterKind,
  part: PosterPart,
  t: TFunction<"poster">
): string => {
  if (kind === "stems") {
    return t("highlight");
  }
  return marksSomeone(kind, part) ? t("highlightLineOf") : t("aroundWhom");
};

/** The sections of the panel, one open at a time. */
export type PanelSection =
  | "scope"
  | "build"
  | "colours"
  | "text"
  | "paper"
  | "about";

export const PANEL_SECTIONS: readonly PanelSection[] = [
  "scope",
  "build",
  "colours",
  "text",
  "paper",
  "about",
];

/** Takes a section, or the whole poster, back to how it starts. */
const ResetButton = ({
  whole = false,
  onReset,
}: {
  whole?: boolean;
  onReset: () => void;
}) => {
  const { t } = useTranslation("poster");
  return (
    <Button className="self-start" data-variant="ghost" onClick={onReset}>
      <RotateCcwIcon aria-hidden="true" />
      {whole ? t("reset.all") : t("reset.section")}
    </Button>
  );
};

/**
 * One section of the panel: its name, and beside it what is chosen in it,
 * so the closed panel still says how the poster is made.
 */
const Section = ({
  value,
  title,
  summary,
  reset,
  children,
}: {
  value: PanelSection;
  title: string;
  summary?: ReactNode;
  /** Back to how it starts; only while something in it is not. */
  reset?: () => void;
  children: ReactNode;
}) => (
  <AccordionItem value={value}>
    <AccordionHeader>
      <AccordionTrigger className="gap-3">
        <span className="shrink-0">{title}</span>
        <span className="text-muted-foreground flex min-w-0 flex-1 items-center justify-end gap-1.5 text-sm font-normal">
          {summary}
        </span>
      </AccordionTrigger>
    </AccordionHeader>
    <AccordionPanel>
      <div className="flex flex-col gap-3 pb-4">
        {children}
        {reset ? <ResetButton onReset={reset} /> : null}
      </div>
    </AccordionPanel>
  </AccordionItem>
);

/** A summary in words, cut short where the panel ends. */
const Words = ({ children }: { children: string }) => (
  <span className="min-w-0 truncate">{children}</span>
);

/** Up to this many colours stand beside "Farben". */
const SUMMARY_DOTS = 5;

/** The first colours of the poster as dots, and the set they come from. */
const ColoursSummary = ({
  legend,
  groups,
  palette,
}: {
  legend: readonly LegendEntry[];
  groups: GroupHues;
  palette: PosterLook["palette"];
}) => {
  const { t } = useTranslation("poster");
  return (
    <>
      <span aria-hidden="true" className="flex shrink-0 -space-x-0.5">
        {legend.slice(0, SUMMARY_DOTS).map((item) => (
          <span
            className="ring-background size-3 rounded-full ring-2"
            key={item.label}
            style={{ background: hueOf(item.group, groups.hues) }}
          />
        ))}
      </span>
      <Words>{t(`colours.palettes.${palette}`)}</Words>
    </>
  );
};

const formSummary = (
  look: PosterLook,
  plan: boolean,
  t: TFunction<"poster">
): string => {
  const form = plan ? look.foldForm : look.treeForm;
  return form === "auto" ? t("plan.anyFormShort") : t(`treeForm.${form}`);
};

/** What the section "Aufbau" says while closed: the forms chosen. */
const buildSummary = (
  kind: PosterKind,
  part: PosterPart,
  look: PosterLook,
  plan: boolean,
  t: TFunction<"poster">
): string => {
  const { treeForm, fanForm, boxStyle, stems, colouring } = buildOf(kind, part);
  // Stems and trees follow one line; "both" is the timeline's alone.
  const descent =
    kind !== "timeline" && look.descent === "both" ? "father" : look.descent;
  const words = [
    treeForm ? formSummary(look, plan, t) : null,
    fanForm ? t(`fanForm.${fanFormOf(part, look.fanForm)}`) : null,
    boxStyle ? t(`boxStyle.${look.boxStyle}`) : null,
    stems ? t(`arrangement.${look.arrangement}`) : null,
    colouring ? t(`descent.${descent}`) : null,
  ];
  return words.filter(Boolean).join(" · ");
};

/** What the first section says while closed: depth, reach, who is left out. */
const scopeSummary = (
  { deep, reaches }: { deep: boolean; reaches: boolean },
  look: PosterLook,
  scope: Scope,
  without: readonly string[],
  t: TFunction<"poster">
): string => {
  const words = [
    deep ? t("generationCount", { count: look.generations }) : null,
    reaches && scope.reach !== null
      ? t("file.reach", { count: scope.reach })
      : null,
    ...without,
  ].filter(Boolean);
  return words.length > 0 ? words.join(" · ") : t("reach.all");
};

interface DesignProps {
  format: Format;
  kind: PosterKind;
  part: PosterPart;
  rootId: string;
  layout: PosterLayout | null;
  look: PosterLook;
  groups: GroupHues;
  title: string;
  onTitle: (title: string) => void;
  onLook: (change: Partial<PosterLook>) => void;
  onShow: (next: {
    format?: Format;
    id?: string;
    kind?: PosterKind;
    part?: PosterPart;
    plain?: boolean;
  }) => void;
  /** Stems: no one's ancestors stand out. */
  plain: boolean;
  /** How far the poster reaches from the person. */
  scope: Scope;
  /** The families that married in, and who of them is left out. */
  kin: KinScope;
  /** What takes a section back to how it starts, where it is not. */
  resets: Partial<Record<PanelSection, () => void>>;
  /** The same for everything at once. */
  onResetAll: (() => void) | null;
  /** The section that is open, if any. */
  open: PanelSection | null;
  onOpen: (section: PanelSection | null) => void;
  /** Paper, sheets and register (or a card's fold), and what is chosen there. */
  paper: ReactNode;
  paperSummary: string;
}

/** At the top of the panel: which kind, whose poster, and which part. */
const WhoChoice = ({
  kind,
  part,
  plain,
  rootId,
  onShow,
}: Pick<DesignProps, "kind" | "part" | "plain" | "rootId" | "onShow">) => {
  const { t } = useTranslation("poster");
  const marks = marksSomeone(kind, part);
  const showsPerson = part !== "everyone" || marks;
  return (
    <section aria-label={t("sections.who")} className="flex flex-col gap-2">
      <KindChoice
        kind={kind}
        onChange={(next) => {
          onShow({ kind: next });
        }}
      />
      {marks ? (
        <SwitchRow
          checked={!plain}
          onChange={(next) => {
            onShow({ plain: !next });
          }}
        >
          {kind === "stems" ? t("highlightAncestors") : t("highlightLine")}
        </SwitchRow>
      ) : null}
      {showsPerson && !plain ? (
        <RootPersonButton
          className="w-full justify-start"
          label={highlightLabel(kind, part, t)}
          onChange={(id) => {
            onShow({ id });
          }}
          personId={rootId}
        />
      ) : null}
      <PartChoice
        kind={kind}
        onChange={(next) => {
          onShow({ part: next });
        }}
        part={part}
      />
    </section>
  );
};

/**
 * The panel beside the poster: what it shows and whose it is at the top,
 * then a few closed sections, each saying what is chosen in it. Only one
 * is open at a time, so the panel stays short; "Format" shows the poster
 * on its sheets while it is open.
 */
export const DesignPanel = ({
  format,
  kind,
  part,
  rootId,
  layout,
  look,
  groups,
  title,
  onTitle,
  onLook,
  onShow,
  plain,
  scope,
  kin,
  resets,
  onResetAll,
  open,
  onOpen,
  paper,
  paperSummary,
}: DesignProps) => {
  const { t } = useTranslation("poster");
  const labels = useLabels();
  const reaches = reachOffered(kind, part, plain);
  const build = buildOf(kind, part);
  const { deep, siblings } = build;
  // A timeline of ancestors has nothing to lay out but its sheet.
  const builds = Object.entries(build).some(
    ([choice, offered]) => offered && choice !== "deep" && choice !== "siblings"
  );
  const families = familiesShown(kin);
  const scoped = deep || reaches || siblings || families;
  const legend = layout?.groups ?? [];
  return (
    <>
      <WhoChoice
        kind={kind}
        onShow={onShow}
        part={part}
        plain={plain}
        rootId={rootId}
      />
      <Accordion
        className="max-w-none"
        onValueChange={(next: unknown) => {
          const opened: unknown = Array.isArray(next) ? next[0] : undefined;
          onOpen(PANEL_SECTIONS.find((section) => section === opened) ?? null);
        }}
        value={open ? [open] : []}
      >
        {scoped ? (
          <Section
            reset={resets.scope}
            summary={
              <Words>
                {scopeSummary(
                  { deep, reaches },
                  look,
                  scope,
                  familiesSummary(kin, labels, t),
                  t
                )}
              </Words>
            }
            title={t("sections.scope")}
            value="scope"
          >
            {deep ? <GenerationsChoice look={look} onChange={onLook} /> : null}
            {siblings ? <SiblingsChoice look={look} onChange={onLook} /> : null}
            {reaches ? <ReachChoice scope={scope} /> : null}
            {families ? <FamiliesChoice kin={kin} /> : null}
            {reaches ? <IncludeChoice scope={scope} /> : null}
          </Section>
        ) : null}
        {builds ? (
          <Section
            reset={resets.build}
            summary={
              <Words>
                {buildSummary(kind, part, look, format === "plan", t)}
              </Words>
            }
            title={t("sections.build")}
            value="build"
          >
            <BuildPanel
              kind={kind}
              look={look}
              onChange={onLook}
              part={part}
              plan={format === "plan"}
            />
          </Section>
        ) : null}
        <Section
          reset={resets.colours}
          summary={
            <ColoursSummary
              groups={groups}
              legend={legend}
              palette={look.palette}
            />
          }
          title={t("sections.colours")}
          value="colours"
        >
          <ThemeChoice look={look} onChange={onLook} />
          <ColoursSection
            colouring={look[colouringKeyOf(kind)]}
            period={look.period}
            groups={groups}
            kind={kind}
            legend={legend}
            part={part}
            onChange={onLook}
            palette={look.palette}
            tone={look.tone}
          />
        </Section>
        <Section
          reset={resets.text}
          summary={<Words>{title}</Words>}
          title={t("sections.look")}
          value="text"
        >
          <LookPanel
            card={format === "card"}
            look={look}
            onChange={onLook}
            onTitle={onTitle}
            title={title}
          />
        </Section>
        <Section
          reset={resets.paper}
          summary={<Words>{paperSummary}</Words>}
          title={t("sections.paper")}
          value="paper"
        >
          <FormatChoice
            format={format}
            onChange={(next) => {
              onShow({ format: next });
            }}
          />
          <SheetChoice kind={kind} look={look} onChange={onLook} />
          {paper}
        </Section>
        <Section title={t("sections.about")} value="about">
          <div className="text-muted-foreground flex flex-col gap-3 text-sm">
            <AboutPanel
              groups={groups}
              kind={kind}
              layout={layout}
              look={look}
              rootId={plain ? "" : rootId}
            />
          </div>
        </Section>
      </Accordion>
      {onResetAll ? <ResetButton onReset={onResetAll} whole /> : null}
    </>
  );
};
