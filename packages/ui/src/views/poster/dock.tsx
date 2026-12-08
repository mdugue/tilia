import { Button } from "@ui-sdk/react/button";
import {
  Popover,
  PopoverContent,
  PopoverTitle,
  PopoverTrigger,
} from "@ui-sdk/react/popover";
import {
  SegmentedControl,
  SegmentedControlIndicator,
  SegmentedControlItem,
} from "@ui-sdk/react/segmented-control";
import { InfoIcon, PaletteIcon, TypeIcon } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

import { OptionSelect, TextField } from "../../components/editors/form-parts";
import { RootPersonButton } from "../../components/person-picker/root-button";
import { useLocale, useTranslation } from "../../i18n";
import { FONT_NAMES, THEME_NAMES } from "./art";
import { ColoursSection } from "./colour-choice";
import type { GroupHues } from "./colour-choice";
import { StemsGuide } from "./guide";
import { POSTER_PARTS } from "./layout";
import type { PosterKind, PosterLayout, PosterPart } from "./layout";
import { GENERATIONS } from "./look";
import type { PosterLook } from "./look";
import { POSTER_MARGIN, TITLE_BAND } from "./paper";
import { centimetres } from "./print-step";

/*
 * The bar that floats over the poster while it is designed: whose poster
 * it is, which part of the family, and three panels (colours, design, what
 * the poster shows). Everything here can also be done on the poster itself
 * by pressing on it; the bar is the way there for the keyboard.
 */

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
        <SegmentedControlItem key={value} value={value}>
          {t(`part.${value}`)}
        </SegmentedControlItem>
      ))}
    </SegmentedControl>
  );
};

/** A button of the bar and the panel it opens; on a phone, a sheet. */
const DockPanel = ({
  icon: Icon,
  label,
  children,
}: {
  icon: LucideIcon;
  label: string;
  children: ReactNode;
}) => (
  <Popover presentation="auto">
    <PopoverTrigger render={<Button data-variant="ghost" />}>
      <Icon aria-hidden="true" />
      <span className="max-sm:sr-only">{label}</span>
    </PopoverTrigger>
    <PopoverContent data-kind="poster-panel" side="top" sideOffset={10}>
      <PopoverTitle>{label}</PopoverTitle>
      {children}
    </PopoverContent>
  </Popover>
);

/** Title, background, font and how many generations. */
const DesignPanel = ({
  deep,
  look,
  onChange,
  onTitle,
  title,
}: {
  deep: boolean;
  look: PosterLook;
  onChange: (change: Partial<PosterLook>) => void;
  onTitle: (title: string) => void;
  title: string;
}) => {
  const { t } = useTranslation("poster");
  return (
    <>
      <TextField label={t("titleField")} onChange={onTitle} value={title} />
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
          highlightId={rootId}
          hues={groups.hues}
          sun={layout.sun}
          theme={look.theme}
        />
      ) : null}
    </>
  );
};

export interface DockProps {
  kind: PosterKind;
  part: PosterPart;
  rootId: string;
  layout: PosterLayout | null;
  look: PosterLook;
  groups: GroupHues;
  title: string;
  onTitle: (title: string) => void;
  onLook: (change: Partial<PosterLook>) => void;
  onShow: (next: { id?: string; part?: PosterPart }) => void;
}

/** The floating bar over the poster. */
export const PosterDock = ({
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
}: DockProps) => {
  const { t } = useTranslation("poster");
  const showsPerson = part !== "everyone" || kind === "stems";
  const deep = (kind === "tree" || kind === "fan") && part !== "everyone";
  return (
    <fieldset aria-label={t("dock")} data-slot="poster-dock">
      {showsPerson ? (
        <RootPersonButton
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
      <div className="flex items-center gap-0.5">
        <DockPanel icon={PaletteIcon} label={t("sections.colours")}>
          <ColoursSection
            colouring={look.colouring}
            groups={groups}
            kind={kind}
            legend={layout?.legend ?? []}
            onChange={onLook}
            palette={look.palette}
          />
        </DockPanel>
        <DockPanel icon={TypeIcon} label={t("sections.look")}>
          <DesignPanel
            deep={deep}
            look={look}
            onChange={onLook}
            onTitle={onTitle}
            title={title}
          />
        </DockPanel>
        <DockPanel icon={InfoIcon} label={t("sections.about")}>
          <AboutPanel
            groups={groups}
            kind={kind}
            layout={layout}
            look={look}
            rootId={rootId}
          />
        </DockPanel>
      </div>
    </fieldset>
  );
};
