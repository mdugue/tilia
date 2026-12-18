import {
  SegmentedControl,
  SegmentedControlIndicator,
  SegmentedControlItem,
} from "@ui-sdk/react/segmented-control";
import { Tabs, TabsList, TabsPanel, TabsTab } from "@ui-sdk/react/tabs";
import type { TFunction } from "i18next";
import {
  ChartGanttIcon,
  FrameIcon,
  InfoIcon,
  LayoutGridIcon,
  MailIcon,
  NetworkIcon,
  PaletteIcon,
  RainbowIcon,
  SunIcon,
  TypeIcon,
} from "lucide-react";
import type { ReactNode } from "react";

import { OptionSelect, TextField } from "../../components/editors/form-parts";
import { RootPersonButton } from "../../components/person-picker/root-button";
import { useLocale, useTranslation } from "../../i18n";
import { ARRANGEMENTS } from "./arrange";
import { FONT_NAMES, THEME_NAMES } from "./art";
import { useSeasonGreeting } from "./card";
import { ColoursSection } from "./colour-choice";
import type { GroupHues } from "./colour-choice";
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
import { FORMATS, GENERATIONS, marksSomeone, sideOf } from "./look";
import type { Format, PosterLook } from "./look";
import { POSTER_MARGIN, SHEET_SIDES, TITLE_BAND } from "./paper";
import { centimetres } from "./print-step";
import { ReachChoice } from "./reach-choice";
import type { Scope } from "./reach-choice";
import { DESCENTS, LINE_DESCENTS } from "./rings";
import { SectionTitle, SwitchRow } from "./section-title";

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
  poster: <FrameIcon aria-hidden="true" />,
};

/**
 * One of a few values as a segmented control. `stacked` sets each picture above
 * its name, for four choices in a narrow panel.
 */
const Choice = <T extends string>({
  label,
  values,
  value,
  onChange,
  nameOf,
  pictures,
  disabled,
  stacked = false,
}: {
  label: string;
  values: readonly T[];
  value: T;
  onChange: (value: T) => void;
  nameOf: (value: T) => string;
  pictures?: Record<T, ReactNode>;
  disabled?: (value: T) => boolean;
  stacked?: boolean;
}) => (
  <SegmentedControl
    aria-label={label}
    className="w-full"
    data-kind={stacked ? "stacked" : undefined}
    onValueChange={(next: unknown) => {
      const found = values.find((option) => option === next);
      if (found !== undefined) {
        onChange(found);
      }
    }}
    value={value}
  >
    <SegmentedControlIndicator />
    {values.map((option) => (
      <SegmentedControlItem
        className="flex-1"
        disabled={disabled?.(option)}
        key={option}
        value={option}
      >
        {pictures?.[option]}
        {nameOf(option)}
      </SegmentedControlItem>
    ))}
  </SegmentedControl>
);

/** What is made: a poster, or a card. */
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
  bridges,
}: {
  look: PosterLook;
  onChange: (change: Partial<PosterLook>) => void;
  bridges: boolean;
}) => {
  const { t } = useTranslation("poster");
  // Stems need one line; the timeline can also follow both parents alike.
  const offered = bridges ? LINE_DESCENTS : DESCENTS;
  const shown = bridges && look.descent === "both" ? "father" : look.descent;
  return (
    <>
      <SegmentedControl
        aria-label={t("descent.label")}
        className="w-full"
        onValueChange={(next: unknown) => {
          const found = offered.find((value) => value === next);
          if (found) {
            onChange({ descent: found });
          }
        }}
        value={shown}
      >
        <SegmentedControlIndicator />
        {offered.map((value) => (
          <SegmentedControlItem className="flex-1" key={value} value={value}>
            {t(`descent.${value}`)}
          </SegmentedControlItem>
        ))}
      </SegmentedControl>
      {bridges ? (
        <BridgesChoice look={look} onChange={onChange} />
      ) : (
        <p className="text-muted-foreground m-0 text-xs">
          {t(
            look.descent === "both"
              ? "descent.bothHint"
              : "descent.timelineHint"
          )}
        </p>
      )}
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
    <>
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
      <p className="text-muted-foreground m-0 text-xs">
        {t(`arrangement.hint.${look.arrangement}`)}
      </p>
    </>
  );
};

/** Fan: the children of a couple under both parents, as one family. */
const FamiliesChoice = ({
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
        checked={look.families}
        onChange={(next) => {
          onChange({ families: next });
        }}
      >
        {t("families.label")}
      </SwitchRow>
      {look.families ? (
        <p className="text-muted-foreground m-0 text-xs">
          {t("families.hint")}
        </p>
      ) : null}
    </>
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
      <p className="text-muted-foreground m-0 text-xs">
        {shaped ? t(`fanForm.hint.${shown}`) : t("fanForm.ancestorsOnly")}
      </p>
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
  look,
  onChange,
}: {
  look: PosterLook;
  onChange: (change: Partial<PosterLook>) => void;
}) => {
  const { t } = useTranslation("poster");
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-sm font-medium">{t("treeForm.label")}</span>
      <Choice
        label={t("treeForm.label")}
        nameOf={(value) => t(`treeForm.${value}`)}
        onChange={(treeForm) => {
          onChange({ treeForm });
        }}
        pictures={TREE_PICTURES}
        stacked
        value={look.treeForm}
        values={TREE_FORMS}
      />
      <p className="text-muted-foreground m-0 text-xs">
        {t(`treeForm.hint.${look.treeForm}`)}
      </p>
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
    <>
      <SwitchRow
        checked={look.umfeld}
        onChange={(next) => {
          onChange({ umfeld: next });
        }}
      >
        {t("umfeld.label")}
      </SwitchRow>
      {look.umfeld ? (
        <p className="text-muted-foreground m-0 text-xs">{t("umfeld.hint")}</p>
      ) : null}
    </>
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
      <p className="text-muted-foreground m-0 text-xs">
        {t(`siblings.hint.${look.siblings}`)}
      </p>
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
      {look.bridges ? (
        <p className="text-muted-foreground m-0 text-xs">
          {t(look.descent === "mother" ? "bridges.mother" : "bridges.father")}
        </p>
      ) : null}
      <SwitchRow
        checked={look.ties}
        onChange={(next) => {
          onChange({ ties: next });
        }}
      >
        {t("ties.label")}
      </SwitchRow>
      {look.ties ? (
        <p className="text-muted-foreground m-0 text-xs">{t("ties.hint")}</p>
      ) : null}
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
    <SegmentedControl
      aria-label={t("part.label")}
      className="w-full"
      onValueChange={(next: unknown) => {
        const found = parts.find((value) => value === next);
        if (found) {
          onChange(found);
        }
      }}
      value={part}
    >
      <SegmentedControlIndicator />
      {parts.map((value) => (
        <SegmentedControlItem className="flex-1" key={value} value={value}>
          {t(`part.${value}`)}
        </SegmentedControlItem>
      ))}
    </SegmentedControl>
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
      <div className="flex flex-col gap-1">
        <SwitchRow
          checked={look.shortNames}
          onChange={(next) => {
            onChange({ shortNames: next });
          }}
        >
          {t("shortNames.label")}
        </SwitchRow>
        <p className="text-muted-foreground m-0 text-xs">
          {t("shortNames.hint")}
        </p>
      </div>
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
      >
        {card ? t("card.credit") : t("credit")}
      </SwitchRow>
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
  return (
    <>
      <p className="m-0">{t(`about.${kind}`)}</p>
      {layout ? (
        <p className="m-0">
          {t("natural", {
            count: layout.shown,
            height: centimetres(
              layout.height + TITLE_BAND + 2 * POSTER_MARGIN,
              locale
            ),
            width: centimetres(layout.width + 2 * POSTER_MARGIN, locale),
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
  bands,
  onChange,
}: {
  look: PosterLook;
  bands: boolean;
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
        <p className="text-muted-foreground m-0 text-xs">
          {t(`boxStyle.hint.${look.boxStyle}`)}
        </p>
      </div>
      <div className="flex flex-col gap-1">
        <SwitchRow
          checked={look.portraits}
          onChange={(next) => {
            onChange({ portraits: next });
          }}
        >
          {t("portraits.label")}
        </SwitchRow>
        <p className="text-muted-foreground m-0 text-xs">
          {t("portraits.hint")}
        </p>
      </div>
      {bands ? (
        <div className="flex flex-col gap-1">
          <SwitchRow
            checked={look.bands}
            onChange={(next) => {
              onChange({ bands: next });
            }}
          >
            {t("bands.label")}
          </SwitchRow>
          <p className="text-muted-foreground m-0 text-xs">{t("bands.hint")}</p>
        </div>
      ) : null}
    </>
  );
};

/** Which choices of how it is built a kind and part offer. */
const buildOf = (kind: PosterKind, part: PosterPart) => ({
  colouring: choosesColouring(kind, part),
  deep: (kind === "tree" || kind === "fan") && part !== "everyone",
  families: kind === "fan" && part !== "ancestors",
  fanForm: kind === "fan",
  treeForm: kind === "tree" && part !== "everyone",
  boxStyle: kind === "tree",
  siblings: kind === "tree" && (part === "ancestors" || part === "both"),
  stems: kind === "stems",
  umfeld: kind === "fan",
});

/** What the drawing is built of: generations, families, arrangement, lines. */
const BuildPanel = ({
  kind,
  part,
  look,
  onChange,
}: {
  kind: PosterKind;
  part: PosterPart;
  look: PosterLook;
  onChange: (change: Partial<PosterLook>) => void;
}) => {
  const {
    deep,
    families,
    fanForm,
    treeForm,
    boxStyle,
    siblings,
    stems,
    colouring,
    umfeld,
  } = buildOf(kind, part);
  return (
    <>
      {fanForm ? (
        <FanFormChoice look={look} onChange={onChange} part={part} />
      ) : null}
      {treeForm ? <TreeFormChoice look={look} onChange={onChange} /> : null}
      {boxStyle ? (
        <BoxStyleChoice bands={treeForm} look={look} onChange={onChange} />
      ) : null}
      <SheetChoice kind={kind} look={look} onChange={onChange} />
      {deep ? <GenerationsChoice look={look} onChange={onChange} /> : null}
      {families ? <FamiliesChoice look={look} onChange={onChange} /> : null}
      {umfeld ? <UmfeldChoice look={look} onChange={onChange} /> : null}
      {siblings ? <SiblingsChoice look={look} onChange={onChange} /> : null}
      {stems ? <ArrangementChoice look={look} onChange={onChange} /> : null}
      {colouring ? (
        <StemsChoice bridges={stems} look={look} onChange={onChange} />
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
}

/**
 * The panel beside the poster while it is designed: whose poster and which
 * part first, then colours, design and what the poster shows as tabs.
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
}: DesignProps) => {
  const { t } = useTranslation("poster");
  const marks = marksSomeone(kind, part);
  const showsPerson = part !== "everyone" || marks;
  // How far relatives reach means nothing where everyone is drawn anyway.
  const reaches = (part !== "everyone" || kind === "stems") && !plain;
  return (
    <>
      <section className="flex flex-col gap-2">
        <FormatChoice
          format={format}
          onChange={(next) => {
            onShow({ format: next });
          }}
        />
        <KindChoice
          kind={kind}
          onChange={(next) => {
            onShow({ kind: next });
          }}
        />
      </section>
      <section className="flex flex-col gap-2">
        <SectionTitle>{t("sections.who")}</SectionTitle>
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
        {reaches ? <ReachChoice scope={scope} /> : null}
      </section>
      <Tabs className="flex flex-col gap-3" defaultValue="build">
        <TabsList aria-label={t("dock")}>
          <TabsTab value="build">
            <LayoutGridIcon aria-hidden="true" />
            {t("sections.build")}
          </TabsTab>
          <TabsTab value="colours">
            <PaletteIcon aria-hidden="true" />
            {t("sections.colours")}
          </TabsTab>
          <TabsTab value="look">
            <TypeIcon aria-hidden="true" />
            {t("sections.look")}
          </TabsTab>
          <TabsTab aria-label={t("sections.about")} value="about">
            <InfoIcon aria-hidden="true" />
          </TabsTab>
        </TabsList>
        <TabsPanel className="flex flex-col gap-3" value="build">
          <BuildPanel kind={kind} look={look} onChange={onLook} part={part} />
        </TabsPanel>
        <TabsPanel className="flex flex-col gap-3" value="colours">
          <ThemeChoice look={look} onChange={onLook} />
          <ColoursSection
            colouring={look.colouring}
            period={look.period}
            groups={groups}
            kind={kind}
            legend={layout?.groups ?? []}
            part={part}
            onChange={onLook}
            palette={look.palette}
            tone={look.tone}
          />
        </TabsPanel>
        <TabsPanel className="flex flex-col gap-3" value="look">
          <LookPanel
            card={format === "card"}
            look={look}
            onChange={onLook}
            onTitle={onTitle}
            title={title}
          />
        </TabsPanel>
        <TabsPanel
          className="text-muted-foreground flex flex-col gap-3 text-sm"
          value="about"
        >
          <AboutPanel
            groups={groups}
            kind={kind}
            layout={layout}
            look={look}
            rootId={plain ? "" : rootId}
          />
        </TabsPanel>
      </Tabs>
    </>
  );
};
