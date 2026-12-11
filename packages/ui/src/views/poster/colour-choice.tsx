import { Button } from "@ui-sdk/react/button";
import {
  ColorPicker,
  ColorPickerArea,
  ColorPickerAreaThumb,
  ColorPickerInput,
  ColorPickerSlider,
  ColorPickerSliderThumb,
  ColorPickerSwatch,
  ColorPickerSwatches,
  ColorPickerSwatchItem,
} from "@ui-sdk/react/color-picker";
import { Popover, PopoverContent, PopoverTrigger } from "@ui-sdk/react/popover";
import { useMemo, useState } from "react";

import { OptionSelect } from "../../components/editors/form-parts";
import { useLocale, useTranslation } from "../../i18n";
import { useSnapshot } from "../../state/app";
import { hueOf, huesOf, OTHER, PALETTES, POSTER_PALETTES } from "./colours";
import type { Hues, LegendEntry, PosterPalette } from "./colours";
import { choosesColouring } from "./layout";
import type { PosterKind, PosterPart } from "./layout";
import type { PosterLook } from "./look";
import { POSTER_PERIODS } from "./periods";
import type { PosterPeriod } from "./periods";
import { SUN_COLOURINGS } from "./sun";
import type { SunColouring } from "./sun";

/** Every colour of every set, to pick one for a group. */
const PRESETS = [...new Set(Object.values(PALETTES).flat())];

/** Choices from the sets first, then any colour at all. */
const ColourParts = () => {
  const { t } = useTranslation("poster");
  return (
    <>
      <ColorPickerSwatches aria-label={t("colours.presets")}>
        {PRESETS.map((preset) => (
          <ColorPickerSwatchItem key={preset} value={preset} />
        ))}
      </ColorPickerSwatches>
      <ColorPickerArea>
        <ColorPickerAreaThumb />
      </ColorPickerArea>
      <ColorPickerSlider channel="hue">
        <ColorPickerSliderThumb />
      </ColorPickerSlider>
      <ColorPickerInput aria-label={t("colours.hex")} />
    </>
  );
};

/** The colour of one group, chosen where it stands (on the poster). */
export const ColourChooser = ({
  label,
  hue,
  onChange,
}: {
  label: string;
  hue: string;
  onChange: (hue: string) => void;
}) => {
  const { t } = useTranslation("poster");
  return (
    <ColorPicker
      aria-label={t("colours.of", { name: label })}
      defaultValue={hue}
      format="hex"
      key={hue}
      onValueCommit={(next: string) => {
        onChange(next);
      }}
    >
      <ColourParts />
    </ColorPicker>
  );
};

/** Groups listed before "show all". */
const LISTED = 40;

/** One group of the legend: its colour, which opens a picker. */
const GroupColour = ({
  item,
  hue,
  onChange,
}: {
  item: LegendEntry;
  hue: string;
  onChange: (hue: string) => void;
}) => {
  const { t } = useTranslation("poster");
  const locale = useLocale();
  return (
    <li>
      <ColorPicker
        aria-label={t("colours.of", { name: item.label })}
        defaultValue={hue}
        format="hex"
        // A new value from outside (another set, reset) starts afresh.
        key={hue}
        onValueCommit={(next: string) => {
          onChange(next);
        }}
      >
        <Popover>
          <PopoverTrigger
            aria-label={t("colours.of", { name: item.label })}
            render={
              <Button
                className="w-full justify-start gap-2"
                data-variant="ghost"
              />
            }
          >
            <ColorPickerSwatch aria-hidden="true" />
            <span className="min-w-0 flex-1 truncate text-start">
              {item.label}
            </span>
            <span className="text-muted-foreground text-xs tabular-nums">
              {item.persons.toLocaleString(locale)}
            </span>
          </PopoverTrigger>
          <PopoverContent data-kind="poster-colour">
            <ColourParts />
          </PopoverContent>
        </Popover>
      </ColorPicker>
    </li>
  );
};

/** The one colour of a one-colour poster, which opens a picker. */
const ToneChoice = ({
  tone,
  onChange,
}: {
  tone: string;
  onChange: (tone: string) => void;
}) => {
  const { t } = useTranslation("poster");
  return (
    <div className="flex flex-col gap-1">
      <ColorPicker
        aria-label={t("colours.tone")}
        defaultValue={tone}
        format="hex"
        // A new value from outside starts afresh.
        key={tone}
        onValueCommit={(next: string) => {
          onChange(next);
        }}
      >
        <Popover>
          <PopoverTrigger
            render={
              <Button
                className="w-full justify-start gap-2"
                data-variant="outline"
              />
            }
          >
            <ColorPickerSwatch aria-hidden="true" />
            <span className="min-w-0 flex-1 truncate text-start">
              {t("colours.tone")}
            </span>
          </PopoverTrigger>
          <PopoverContent data-kind="poster-colour">
            <ColourParts />
          </PopoverContent>
        </Popover>
      </ColorPicker>
      <p className="text-muted-foreground m-0 text-xs">
        {t("colours.toneHint")}
      </p>
    </div>
  );
};

/** A group's own colour, kept by what the group is (its label). */
export interface GroupHues {
  hues: Hues;
  changed: boolean;
  /** Whether this group has a colour of its own. */
  isOwn: (label: string) => boolean;
  /** Gives the group its colour from the set again. */
  resetOne: (label: string) => void;
  setHue: (label: string, hue: string) => void;
  reset: () => void;
}

/**
 * The colours of the groups: the set's, with the user's own on top. Own
 * colours are kept with the look, so a group keeps its colour next time.
 */
export const useGroupHues = (
  { palette, tone, own }: Pick<PosterLook, "palette" | "tone" | "own">,
  legend: readonly LegendEntry[],
  onOwn: (own: Readonly<Record<string, string>>) => void,
  /** The groups follow each other in time (colours by time of birth). */
  ordered = false
): GroupHues => {
  const chosen = useMemo(() => {
    const found = new Map<number, string>();
    for (const item of legend) {
      const hue = own[item.label];
      if (hue) {
        found.set(item.group, hue);
      }
    }
    return found;
  }, [legend, own]);
  const hues = useMemo(
    () =>
      huesOf(
        palette,
        Math.max(0, ...legend.map((item) => item.group + 1)),
        chosen,
        tone,
        ordered
      ),
    [palette, legend, chosen, tone, ordered]
  );
  return {
    changed: chosen.size > 0,
    hues,
    isOwn: (label) => own[label] !== undefined,
    reset: () => {
      const shown = new Set(legend.map((item) => item.label));
      onOwn(
        Object.fromEntries(
          Object.entries(own).filter(([label]) => !shown.has(label))
        )
      );
    },
    resetOne: (label) => {
      onOwn(
        Object.fromEntries(Object.entries(own).filter(([key]) => key !== label))
      );
    },
    setHue: (label, hue) => {
      onOwn({ ...own, [label]: hue });
    },
  };
};

/**
 * The colours of a poster: what they stand for (stems), a set to start
 * from, and any group of the legend in a colour of one's own.
 */
export const ColoursSection = ({
  kind,
  part,
  colouring,
  period,
  onChange,
  palette,
  tone,
  legend,
  groups,
}: {
  kind: PosterKind;
  part: PosterPart;
  colouring: SunColouring;
  period: PosterPeriod;
  onChange: (change: Partial<PosterLook>) => void;
  palette: PosterPalette;
  tone: string;
  legend: readonly LegendEntry[];
  groups: GroupHues;
}) => {
  const { t } = useTranslation("poster");
  const snapshot = useSnapshot();
  const [allListed, setAllListed] = useState(false);
  // A large family has hundreds of surnames or places: the largest first,
  // the rest when asked for.
  const listed = allListed
    ? legend
    : legend.filter((item, index) => index < LISTED || item.group === OTHER);
  // "Linie" is offered only where the project has lines.
  const lineage = useMemo(
    () => [...snapshot.persons.values()].some((person) => person.lineage),
    [snapshot]
  );
  return (
    <div className="flex flex-col gap-2">
      {choosesColouring(kind, part) ? (
        <OptionSelect
          label={t("colouring.label")}
          onChange={(next) => {
            onChange({ colouring: next });
          }}
          options={SUN_COLOURINGS.filter(
            (value) => value !== "lineage" || lineage
          ).map((value) => ({
            label: t(`colouring.${value}`),
            value,
          }))}
          value={colouring}
        />
      ) : null}
      {choosesColouring(kind, part) && colouring === "born" ? (
        <OptionSelect
          label={t("period.label")}
          onChange={(next) => {
            onChange({ period: next });
          }}
          options={POSTER_PERIODS.map((value) => ({
            label: t(`period.${value}`),
            value,
          }))}
          value={period}
        />
      ) : null}
      <OptionSelect
        label={t("colours.palette")}
        onChange={(next) => {
          onChange({ palette: next });
        }}
        options={POSTER_PALETTES.map((value) => ({
          label: t(`colours.palettes.${value}`),
          value,
        }))}
        value={palette}
      />
      {palette === "mono" ? (
        <ToneChoice
          onChange={(next) => {
            onChange({ tone: next });
          }}
          tone={tone}
        />
      ) : null}
      {legend.length > 0 ? (
        <>
          <ul className="m-0 flex list-none flex-col p-0">
            {listed.map((item) => (
              <GroupColour
                hue={hueOf(item.group, groups.hues)}
                item={item}
                key={item.label}
                onChange={(hue) => {
                  groups.setHue(item.label, hue);
                }}
              />
            ))}
          </ul>
          {listed.length < legend.length ? (
            <Button
              className="self-start"
              data-variant="ghost"
              onClick={() => {
                setAllListed(true);
              }}
            >
              {t("colours.showAll", { count: legend.length })}
            </Button>
          ) : null}
          <p className="text-muted-foreground m-0 text-xs">
            {t("colours.hint")}
          </p>
          {groups.changed ? (
            <Button
              className="self-start"
              data-variant="ghost"
              onClick={() => {
                groups.reset();
              }}
            >
              {t("colours.reset")}
            </Button>
          ) : null}
        </>
      ) : null}
    </div>
  );
};
