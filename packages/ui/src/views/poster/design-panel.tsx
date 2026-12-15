import {
  SegmentedControl,
  SegmentedControlIndicator,
  SegmentedControlItem,
} from "@ui-sdk/react/segmented-control";
import { Switch, SwitchThumb } from "@ui-sdk/react/switch";
import { Tabs, TabsList, TabsPanel, TabsTab } from "@ui-sdk/react/tabs";
import {
  ChartGanttIcon,
  FrameIcon,
  InfoIcon,
  MailIcon,
  NetworkIcon,
  PaletteIcon,
  RainbowIcon,
  SunIcon,
  TypeIcon,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

import { OptionSelect, TextField } from "../../components/editors/form-parts";
import { RootPersonButton } from "../../components/person-picker/root-button";
import { useLocale, useTranslation } from "../../i18n";
import { ARRANGEMENTS } from "./arrange";
import { FONT_NAMES, THEME_NAMES } from "./art";
import { useSeasonGreeting } from "./card";
import { ColoursSection } from "./colour-choice";
import type { GroupHues } from "./colour-choice";
import { StemsGuide } from "./guide";
import { choosesColouring, POSTER_KINDS, POSTER_PARTS } from "./layout";
import type { PosterKind, PosterLayout, PosterPart } from "./layout";
import { FORMATS, GENERATIONS } from "./look";
import type { Format, PosterLook } from "./look";
import { POSTER_MARGIN, TITLE_BAND } from "./paper";
import { centimetres } from "./print-step";
import { DESCENTS } from "./rings";

/*
 * The panel beside the poster while it is designed. Most of it can also be
 * done on the poster itself by pressing on it; the panel is the way there
 * for the keyboard and holds what the poster cannot show.
 */

const KIND_ICONS: Record<PosterKind, LucideIcon> = {
  fan: RainbowIcon,
  stems: SunIcon,
  timeline: ChartGanttIcon,
  tree: NetworkIcon,
};

const FORMAT_ICONS: Record<Format, LucideIcon> = {
  card: MailIcon,
  poster: FrameIcon,
};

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
    <SegmentedControl
      aria-label={t("format.label")}
      className="w-full"
      onValueChange={(next: unknown) => {
        const found = FORMATS.find((value) => value === next);
        if (found) {
          onChange(found);
        }
      }}
      value={format}
    >
      <SegmentedControlIndicator />
      {FORMATS.map((value) => {
        const Icon = FORMAT_ICONS[value];
        return (
          <SegmentedControlItem className="flex-1" key={value} value={value}>
            <Icon aria-hidden="true" />
            {t(`format.${value}`)}
          </SegmentedControlItem>
        );
      })}
    </SegmentedControl>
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
    <SegmentedControl
      aria-label={t("kind.label")}
      className="w-full"
      data-kind="poster-kinds"
      onValueChange={(next: unknown) => {
        const found = POSTER_KINDS.find((value) => value === next);
        if (found) {
          onChange(found);
        }
      }}
      value={kind}
    >
      <SegmentedControlIndicator />
      {POSTER_KINDS.map((value) => {
        const Icon = KIND_ICONS[value];
        return (
          <SegmentedControlItem className="flex-1" key={value} value={value}>
            <Icon aria-hidden="true" />
            {t(`kind.${value}`)}
          </SegmentedControlItem>
        );
      })}
    </SegmentedControl>
  );
};

/** A switch with its label, the whole row pressable. */
const SwitchRow = ({
  checked,
  onChange,
  children,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  children: ReactNode;
}) => (
  <label className="flex items-center gap-3 text-sm">
    <Switch
      checked={checked}
      onCheckedChange={(next: boolean) => {
        onChange(next);
      }}
    >
      <SwitchThumb />
    </Switch>
    {children}
  </label>
);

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
  return (
    <>
      <SegmentedControl
        aria-label={t("descent.label")}
        className="w-full"
        onValueChange={(next: unknown) => {
          const found = DESCENTS.find((value) => value === next);
          if (found) {
            onChange({ descent: found });
          }
        }}
        value={look.descent}
      >
        <SegmentedControlIndicator />
        {DESCENTS.map((value) => (
          <SegmentedControlItem className="flex-1" key={value} value={value}>
            {t(`descent.${value}`)}
          </SegmentedControlItem>
        ))}
      </SegmentedControl>
      {bridges ? (
        <BridgesChoice look={look} onChange={onChange} />
      ) : (
        <p className="text-muted-foreground m-0 text-xs">
          {t("descent.timelineHint")}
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
          {t(`bridges.${look.descent}`)}
        </p>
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
 * Title (on a card the greeting and the line under it), background, font,
 * how many generations, and the credit line.
 */
const LookPanel = ({
  card,
  deep,
  look,
  onChange,
  onTitle,
  title,
}: {
  card: boolean;
  deep: boolean;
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
      <div className="grid grid-cols-2 gap-2">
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
      </div>
      {deep ? (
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
      ) : null}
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
}: DesignProps) => {
  const { t } = useTranslation("poster");
  const showsPerson = part !== "everyone" || kind === "stems";
  const deep = (kind === "tree" || kind === "fan") && part !== "everyone";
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
        {kind === "stems" ? (
          <SwitchRow
            checked={!plain}
            onChange={(next) => {
              onShow({ plain: !next });
            }}
          >
            {t("highlightAncestors")}
          </SwitchRow>
        ) : null}
        {showsPerson && !plain ? (
          <RootPersonButton
            className="w-full justify-start"
            label={kind === "stems" ? t("highlight") : t("aroundWhom")}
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
        {kind === "fan" && part !== "ancestors" ? (
          <FamiliesChoice look={look} onChange={onLook} />
        ) : null}
        {kind === "stems" ? (
          <ArrangementChoice look={look} onChange={onLook} />
        ) : null}
        {choosesColouring(kind, part) ? (
          <StemsChoice
            bridges={kind === "stems"}
            look={look}
            onChange={onLook}
          />
        ) : null}
      </section>
      <Tabs className="flex flex-col gap-3" defaultValue="colours">
        <TabsList aria-label={t("dock")}>
          <TabsTab value="colours">
            <PaletteIcon aria-hidden="true" />
            {t("sections.colours")}
          </TabsTab>
          <TabsTab value="look">
            <TypeIcon aria-hidden="true" />
            {t("sections.look")}
          </TabsTab>
          <TabsTab value="about">
            <InfoIcon aria-hidden="true" />
            {t("sections.about")}
          </TabsTab>
        </TabsList>
        <TabsPanel className="flex flex-col gap-3" value="colours">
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
            deep={deep}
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
