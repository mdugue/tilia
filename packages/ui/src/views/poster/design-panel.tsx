import { Button } from "@ui-sdk/react/button";
import {
  Popover,
  PopoverContent,
  PopoverTitle,
  PopoverTrigger,
} from "@ui-sdk/react/popover";
import { Tabs, TabsList, TabsPanel, TabsTab } from "@ui-sdk/react/tabs";
import type { TFunction } from "i18next";
import {
  ChartGanttIcon,
  InfoIcon,
  NetworkIcon,
  RainbowIcon,
  RotateCcwIcon,
  SunIcon,
} from "lucide-react";
import type { ReactNode } from "react";

import { OptionSelect, TextField } from "../../components/editors/form-parts";
import { RootPersonButton } from "../../components/person-picker/root-button";
import { useLocale, useTranslation } from "../../i18n";
import { KeyTip } from "../../keys/key-tip";
import { useLabels } from "../../lib/labels";
import { ARRANGEMENTS } from "./arrange";
import { FONT_NAMES, POSTER_THEMES, THEME_NAMES } from "./art";
import type { PosterTheme } from "./art";
import { useSeasonGreeting } from "./card";
import { Choice } from "./choice";
import { ColoursSection } from "./colour-choice";
import type { GroupHues } from "./colour-choice";
import {
  familiesShown,
  FamiliesChoice,
  familiesSummary,
} from "./families-choice";
import type { KinScope } from "./families-choice";
import { FAN_FORMS, fanFormOf, SHAPED_FORMS } from "./fan";
import type { FanForm } from "./fan";
import { Fold } from "./fold-row";
import { FormatChoice } from "./format-choice";
import { StemsGuide } from "./guide";
import { POSTER_KINDS, POSTER_PARTS } from "./kinds";
import type { PosterKind, PosterPart } from "./kinds";
import {
  choosesColouring,
  SIBLING_MODES,
  TREE_FORMS,
  BOX_STYLES,
} from "./layout";
import type { BoxStyle, PosterLayout, TreeForm } from "./layout";
import {
  GENERATIONS,
  marksSomeone,
  reachOffered,
  sideOf,
  colouringKeyOf,
  descentOf,
} from "./look";
import type { Format, PosterLook } from "./look";
import { SHEET_SIDES, sheetAround } from "./paper";
import { centimetres } from "./print-step";
import { IncludeChoice, includesShown, ReachChoice } from "./reach-choice";
import type { Scope } from "./reach-choice";
import { drawingHeight, wordsAround } from "./register";
import { DESCENTS, LINE_DESCENTS } from "./rings";
import { SwitchRow } from "./section-title";
import { SeriesTeaser } from "./series-teaser";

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
  kind,
}: {
  kind: PosterKind;
  look: PosterLook;
  onChange: (change: Partial<PosterLook>) => void;
}) => {
  const { t } = useTranslation("poster");
  return (
    <>
      <Choice
        label={t("descent.label")}
        nameOf={(value) => t(`descent.${value}`)}
        onChange={(next) => {
          onChange({ descent: next });
        }}
        value={descentOf(kind, look.descent)}
        values={kind === "timeline" ? DESCENTS : LINE_DESCENTS}
      />
      {kind === "stems" ? (
        <BridgesChoice look={look} onChange={onChange} />
      ) : null}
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
 * font, how names and years are written, legend and the credit line.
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
      {card ? null : (
        <SwitchRow
          checked={look.titled}
          onChange={(next) => {
            onChange({ titled: next });
          }}
        >
          {t("titleShown")}
        </SwitchRow>
      )}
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
        checked={look.livingYears}
        onChange={(next) => {
          onChange({ livingYears: next });
        }}
      >
        {t("include.livingDates")}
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
  const natural = layout
    ? sheetAround(layout.width, drawingHeight(layout), 1, wordsAround(layout))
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

/** A small sheet in a background's own colours. */
const ThemePicture = ({ theme }: { theme: PosterTheme }) => (
  <span
    aria-hidden="true"
    className="grid h-5 w-7 place-items-center rounded-sm border"
    style={{
      background: POSTER_THEMES[theme].background,
      borderColor: POSTER_THEMES[theme].line,
    }}
  >
    <span
      className="h-0.5 w-3 rounded-full"
      style={{ background: POSTER_THEMES[theme].ink }}
    />
  </span>
);

const THEME_PICTURES: Record<PosterTheme, ReactNode> = {
  night: <ThemePicture theme="night" />,
  parchment: <ThemePicture theme="parchment" />,
  sage: <ThemePicture theme="sage" />,
  white: <ThemePicture theme="white" />,
};

/** The paper the drawing stands on: its background, and a fine frame. */
const ThemeChoice = ({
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
        <span className="text-sm font-medium">{t("theme.label")}</span>
        <Choice
          label={t("theme.label")}
          nameOf={(value) => t(`theme.${value}`)}
          onChange={(theme) => {
            onChange({ theme });
          }}
          pictures={THEME_PICTURES}
          stacked
          value={look.theme}
          values={THEME_NAMES}
        />
      </div>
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
        <StemsChoice kind={kind} look={look} onChange={onChange} />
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

/**
 * The tabs of the panel, in the order a poster is made: who is on it, how
 * it looks, what is written on it, and the paper it goes on.
 */
export const PANEL_SECTIONS = ["content", "style", "text", "paper"] as const;
export type PanelSection = (typeof PANEL_SECTIONS)[number];

/** The ways back to how the open tab starts, and the whole poster with it. */
const ResetRow = ({
  section,
  all,
}: {
  section: (() => void) | undefined;
  all: (() => void) | null;
}) => {
  const { t } = useTranslation("poster");
  if (!(section || all)) {
    return null;
  }
  return (
    <div className="border-border flex flex-wrap items-center gap-1 border-t pt-3">
      {section ? (
        <Button data-variant="ghost" onClick={section}>
          <RotateCcwIcon aria-hidden="true" />
          <span>{t("reset.section")}</span>
        </Button>
      ) : null}
      {all ? (
        <Button data-variant="ghost" onClick={all}>
          {section ? null : <RotateCcwIcon aria-hidden="true" />}
          <span>{t("reset.all")}</span>
        </Button>
      ) : null}
    </div>
  );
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
  /** What takes a tab back to how it starts, where it is not. */
  resets: Partial<Record<PanelSection, () => void>>;
  /** The same for everything at once. */
  onResetAll: (() => void) | null;
  /** The tab that is open. */
  open: PanelSection;
  onOpen: (section: PanelSection) => void;
  /** Paper, sheets and register (or a card's fold). */
  paper: ReactNode;
}

/** What the first tab begins with: which kind, whose poster, and which part. */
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
 * Who is on the poster: the kind, the person and the part, how deep and how
 * far it reaches, and folded under them the single persons and families.
 */
const ContentPanel = ({
  format,
  kind,
  part,
  plain,
  rootId,
  onShow,
  layout,
  look,
  onLook,
  scope,
  kin,
}: Pick<
  DesignProps,
  | "format"
  | "kind"
  | "part"
  | "plain"
  | "rootId"
  | "onShow"
  | "layout"
  | "look"
  | "onLook"
  | "scope"
  | "kin"
>) => {
  const { t } = useTranslation("poster");
  const labels = useLabels();
  const { deep, siblings } = buildOf(kind, part);
  const reaches = reachOffered(kind, part, plain);
  const families = familiesShown(kin);
  const included = reaches && includesShown(scope);
  const undated = layout?.timeline?.undated ?? 0;
  const leftOut = familiesSummary(kin, labels, t);
  // With everyone on it, the line says what can be chosen there.
  const offered = [
    siblings ? t("siblings.label") : null,
    families ? t("kin.short") : null,
  ].filter((word) => word !== null);
  return (
    <>
      <WhoChoice
        kind={kind}
        onShow={onShow}
        part={part}
        plain={plain}
        rootId={rootId}
      />
      {format === "card" ? <SeriesTeaser /> : null}
      {deep ? <GenerationsChoice look={look} onChange={onLook} /> : null}
      {reaches ? <ReachChoice scope={scope} /> : null}
      {undated > 0 ? (
        <p className="text-muted-foreground m-0 text-xs">
          {t("undated", { count: undated })}
        </p>
      ) : null}
      {/* Always there: it also says how to leave someone out on the poster. */}
      <Fold
        summary={(leftOut.length > 0 ? leftOut : offered).join(" · ")}
        title={t("sections.scope")}
      >
        {siblings ? <SiblingsChoice look={look} onChange={onLook} /> : null}
        <FamiliesChoice kin={kin} />
        {included ? <IncludeChoice scope={scope} /> : null}
      </Fold>
    </>
  );
};

/** How to read this kind of poster, behind a sign beside the tabs. */
const AboutButton = (about: Parameters<typeof AboutPanel>[0]) => {
  const { t } = useTranslation("poster");
  return (
    <Popover>
      <KeyTip iconOnly label={t("sections.about")}>
        <PopoverTrigger
          aria-label={t("sections.about")}
          className="text-muted-foreground ms-auto"
          data-variant="ghost"
        >
          <InfoIcon aria-hidden="true" />
        </PopoverTrigger>
      </KeyTip>
      <PopoverContent
        align="end"
        className="urahn-scroll max-h-[min(36rem,80dvh)] w-88 max-w-[calc(100vw-2rem)] overflow-y-auto"
      >
        <PopoverTitle className="text-sm font-semibold">
          {t(`kind.${about.kind}`)}
        </PopoverTitle>
        <div className="text-muted-foreground mt-2 flex flex-col gap-3 text-sm">
          <AboutPanel {...about} />
        </div>
      </PopoverContent>
    </Popover>
  );
};

/**
 * The panel beside the poster: what is made at the top, then four tabs, so
 * that only the choices of one question are in sight at a time. "Papier"
 * shows the poster on its sheets while it is open.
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
}: DesignProps) => {
  const { t } = useTranslation("poster");
  const bodies: Record<PanelSection, ReactNode> = {
    content: (
      <ContentPanel
        format={format}
        kin={kin}
        kind={kind}
        layout={layout}
        look={look}
        onLook={onLook}
        onShow={onShow}
        part={part}
        plain={plain}
        rootId={rootId}
        scope={scope}
      />
    ),
    paper: (
      <>
        <SheetChoice kind={kind} look={look} onChange={onLook} />
        {paper}
      </>
    ),
    style: (
      <>
        <BuildPanel
          kind={kind}
          look={look}
          onChange={onLook}
          part={part}
          plan={format === "plan"}
        />
        <ThemeChoice look={look} onChange={onLook} />
        <ColoursSection
          colouring={look[colouringKeyOf(kind)]}
          groups={groups}
          kind={kind}
          legend={layout?.groups ?? []}
          onChange={onLook}
          palette={look.palette}
          part={part}
          period={look.period}
          tone={look.tone}
        />
      </>
    ),
    text: (
      <LookPanel
        card={format === "card"}
        look={look}
        onChange={onLook}
        onTitle={onTitle}
        title={title}
      />
    ),
  };
  return (
    <>
      <FormatChoice
        format={format}
        onChange={(next) => {
          onShow({ format: next });
        }}
      />
      <Tabs
        onValueChange={(next: unknown) => {
          const chosen = PANEL_SECTIONS.find((section) => section === next);
          if (chosen) {
            onOpen(chosen);
          }
        }}
        value={open}
      >
        {/* Stays in reach while a long tab scrolls under it. */}
        <div className="bg-background border-border sticky -top-4 z-10 -mx-4 flex items-center border-b px-4">
          <TabsList
            aria-label={t("sections.label")}
            className="-ms-2.5 border-0"
          >
            {PANEL_SECTIONS.map((section) => (
              <TabsTab className="h-10 px-2.5" key={section} value={section}>
                {t(`sections.${section}`)}
              </TabsTab>
            ))}
          </TabsList>
          <AboutButton
            groups={groups}
            kind={kind}
            layout={layout}
            look={look}
            rootId={plain ? "" : rootId}
          />
        </div>
        {PANEL_SECTIONS.map((section) => (
          <TabsPanel key={section} value={section}>
            <div className="flex flex-col gap-4 pt-1">
              {bodies[section]}
              <ResetRow all={onResetAll} section={resets[section]} />
            </div>
          </TabsPanel>
        ))}
      </Tabs>
    </>
  );
};
