import { Button } from "@ui-sdk/react/button";
import { Menu, MenuContent, MenuItem, MenuTrigger } from "@ui-sdk/react/menu";
import {
  Progress,
  ProgressIndicator,
  ProgressTrack,
} from "@ui-sdk/react/progress";
import {
  SegmentedControl,
  SegmentedControlIndicator,
  SegmentedControlItem,
} from "@ui-sdk/react/segmented-control";
import { Switch, SwitchThumb } from "@ui-sdk/react/switch";
import { META_KEYS } from "@urahn/core";
import {
  ChartGanttIcon,
  DownloadIcon,
  FileCodeIcon,
  FileImageIcon,
  FileTextIcon,
  FrameIcon,
  ListIcon,
  LoaderCircleIcon,
  NetworkIcon,
  PrinterIcon,
  RainbowIcon,
  SunIcon,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { startTransition, useEffect, useMemo, useRef, useState } from "react";
import type { RefObject } from "react";

import { createCanvasController } from "../../components/canvas/canvas";
import { Canvas } from "../../components/canvas/canvas-parts";
import { OptionSelect, TextField } from "../../components/editors/form-parts";
import { ActionLabel, EmptyState, Page } from "../../components/page";
import { RootPersonButton } from "../../components/person-picker/root-button";
import { PrintSheet, printNow } from "../../components/print";
import { Crumb } from "../../components/record-page";
import { useLocale, useTranslation } from "../../i18n";
import { useLabels } from "../../lib/labels";
import { asLongWork } from "../../lib/long-work";
import { run } from "../../lib/run";
import { projectName, useApp, usePlatform, useSnapshot } from "../../state/app";
import { formatRoute, navigate, useRoute } from "../../state/router";
import { FONT_NAMES, PosterArt, POSTER_THEMES, THEME_NAMES } from "./art";
import type { PosterFont, PosterStyle, PosterTheme } from "./art";
import { ColoursSection, useGroupHues } from "./colour-choice";
import type { Hues } from "./colours";
import { dpiFor, EXPORT_FORMATS, exportPoster } from "./export";
import type { ExportFormat } from "./export";
import { StemsGuide } from "./guide";
import {
  layoutPoster,
  POSTER_KINDS,
  POSTER_PARTS,
  timelineLegend,
} from "./layout";
import type {
  PosterKind,
  PosterLayout,
  PosterOptions,
  PosterPart,
  PosterWords,
} from "./layout";
import {
  cancelLayout,
  layoutInWorker,
  releaseLayoutWorker,
} from "./layout-client";
import { GENERATIONS, usePosterLook, usePosterRoute } from "./look";
import type { PosterLook } from "./look";
import {
  fitPapers,
  PAPERS,
  planTiles,
  POSTER_MARGIN,
  READABLE,
  recommendedPaper,
  TITLE_BAND,
} from "./paper";
import type { PaperFit, TilePlan } from "./paper";
import { useRegister, RegisterDocument } from "./register-page";
import { SectionTitle } from "./section-title";
import type { SunColouring } from "./sun";
import { PosterTiles, TileGrid } from "./tiles";
import { stretchTimeline } from "./timeline";
import { COUNTED, SLOT, wordsFromData } from "./words";
import type { PosterWordsData } from "./words";

const KIND_ICONS: Record<PosterKind, LucideIcon> = {
  fan: RainbowIcon,
  stems: SunIcon,
  timeline: ChartGanttIcon,
  tree: NetworkIcon,
};
const FORMAT_ICONS: Record<ExportFormat, LucideIcon> = {
  jpg: FileImageIcon,
  pdf: FileTextIcon,
  png: FileImageIcon,
  svg: FileCodeIcon,
};
const FORMAT_HINTS = {
  jpg: "export.pictureHint",
  pdf: "export.pdfHint",
  png: "export.pictureHint",
  svg: "export.svgHint",
} as const satisfies Record<ExportFormat, string>;
type Output = "sheet" | "A4" | "A3";
const OUTPUTS: readonly Output[] = ["sheet", "A4", "A3"];
const AUTO = "auto";
const MAX_ZOOM = 40;
const FIT_MAX_ZOOM = 4;
const PERCENT = 100;
/** Of the wait for a large poster, laying it out is about this share. */
const LAID_SHARE = 0.85;

/** The part a kind shows after a switch: the same, else the nearest. */
const partFor = (kind: PosterKind, part: PosterPart): PosterPart => {
  const parts = POSTER_PARTS[kind];
  if (parts.includes(part)) {
    return part;
  }
  if (part === "both" && parts.includes("everyone")) {
    return "everyone";
  }
  if (part === "everyone" && parts.includes("both")) {
    return "both";
  }
  return parts[0] ?? "ancestors";
};

const centimetres = (mm: number, locale: string): string =>
  (mm / 10).toLocaleString(locale, { maximumFractionDigits: 1 });

/** Paper choices, each with how readable the names become on it. */
const PaperAdvice = ({
  fits,
  chosen,
  recommended,
  onChoose,
}: {
  fits: readonly PaperFit[];
  chosen: PaperFit;
  recommended: PaperFit | undefined;
  onChoose: (id: string) => void;
}) => {
  const { t } = useTranslation("poster");
  const locale = useLocale();
  return (
    <ul className="m-0 flex list-none flex-col gap-0.5 p-0">
      {fits.map((fit) => {
        const selected = fit.paper.id === chosen.paper.id;
        return (
          <li key={fit.paper.id}>
            <Button
              aria-pressed={selected}
              className="w-full justify-between"
              data-variant={selected ? "solid" : "ghost"}
              onClick={() => {
                onChoose(fit.paper.id);
              }}
            >
              <span className="flex items-baseline gap-2">
                <span className="font-medium">
                  {t(`paper.${fit.paper.id}`)}
                </span>
                <span className="text-xs tabular-nums opacity-75">
                  {centimetres(fit.width, locale)} ×{" "}
                  {centimetres(fit.height, locale)} cm
                </span>
              </span>
              <span className="text-xs tabular-nums">
                {fit === recommended
                  ? t("recommended")
                  : t(`readability.${fit.readability}`, {
                      percent: Math.floor(fit.share * PERCENT),
                    })}
              </span>
            </Button>
          </li>
        );
      })}
    </ul>
  );
};

const usePosterTitle = (
  kind: PosterKind,
  part: PosterPart,
  rootId: string
): string => {
  const { t } = useTranslation("poster");
  const labels = useLabels();
  const project = useApp(projectName);
  if (part === "everyone") {
    return kind === "timeline"
      ? t("defaultTitle.timeline", { name: project })
      : project;
  }
  return t(`defaultTitle.${part}`, { name: labels.person(rootId) });
};

/** The poster's sentences as templates, the one list of its words. */
const useWordTemplates = (): Omit<PosterWordsData, "names" | "years"> => {
  const { t } = useTranslation("poster");
  return useMemo(
    () => ({
      branch: t("legend.branch", { name: SLOT }),
      century: t("legend.century", { century: SLOT }),
      childOf: t("childOf", { name: SLOT }),
      childrenApart: Array.from({ length: COUNTED + 1 }, (_, count) =>
        t("childrenApart", { count })
      ),
      side: t("legend.side", { name: SLOT }),
      stem: t("legend.stem", { name: SLOT }),
      unnamed: t("common:unnamed"),
    }),
    [t]
  );
};

const NO_ONE: ReadonlyMap<string, string> = new Map();

/** The words for a layout on this page: names looked up as they are needed. */
const usePosterWords = (): PosterWords => {
  const templates = useWordTemplates();
  const labels = useLabels();
  return useMemo(
    () => ({
      ...wordsFromData({ ...templates, names: NO_ONE, years: NO_ONE }),
      name: (personId: string) => labels.person(personId),
      years: (personId: string) => labels.lifespan(personId),
    }),
    [templates, labels]
  );
};

/** `make`, called the first time it is asked for and remembered. */
const once = <T,>(make: () => T): (() => T) => {
  let made: { value: T } | null = null;
  return () => {
    made ??= { value: make() };
    return made.value;
  };
};

/**
 * The words as data for the worker, every name and lifespan looked up:
 * only when a layout goes there, and once for each tree.
 */
const useWordsData = (): (() => PosterWordsData) => {
  const templates = useWordTemplates();
  const labels = useLabels();
  const snapshot = useSnapshot();
  return useMemo(
    () =>
      once(() => {
        const names = new Map<string, string>();
        const years = new Map<string, string>();
        for (const id of snapshot.persons.keys()) {
          names.set(id, labels.person(id));
          years.set(id, labels.lifespan(id));
        }
        return { ...templates, names, years };
      }),
    [templates, labels, snapshot]
  );
};

interface Laying {
  layout: PosterLayout | null;
  /** How far a layout in the worker has come, 0 to 1; `null` when none runs. */
  progress: number | null;
}

/**
 * Everyone, and every stem as a fan, take a second or more for a large
 * family: they are laid out in a worker, and the page says how far it has
 * come. The rest is quick enough to lay out while the page draws.
 */
const usePosterLayout = (options: PosterOptions | null): Laying => {
  const snapshot = useSnapshot();
  const wordsData = useWordsData();
  const heavy =
    options !== null &&
    (options.kind === "stems" || options.part === "everyone");
  const quick = useMemo(
    () => (options && !heavy ? layoutPoster(snapshot, options) : null),
    [snapshot, options, heavy]
  );
  const [done, setDone] = useState<{
    options: PosterOptions;
    snapshot: unknown;
    layout: PosterLayout;
  } | null>(null);
  // How far the layout of these options has come; another one starts at 0.
  const [told, setTold] = useState<{ options: PosterOptions; share: number }>();
  useEffect(() => {
    if (!(heavy && options)) {
      return cancelLayout;
    }
    const setProgress = (share: number) => {
      setTold({ options, share });
    };
    const { words: _words, ...plain } = options;
    void run(async () => {
      const layout = await layoutInWorker(
        { options: plain, snapshot, words: wordsData() },
        (share) => {
          setProgress(share * LAID_SHARE);
        }
      );
      if (layout) {
        // Drawing thousands of shapes takes a moment more.
        setProgress(LAID_SHARE);
        startTransition(() => {
          setDone({ layout, options, snapshot });
        });
      }
    });
    return cancelLayout;
  }, [snapshot, options, heavy, wordsData]);
  useEffect(() => releaseLayoutWorker, []);
  if (!heavy) {
    return { layout: quick, progress: null };
  }
  const current =
    done && done.options === options && done.snapshot === snapshot
      ? done.layout
      : null;
  const progress = told?.options === options ? told.share : 0;
  return current
    ? { layout: current, progress: null }
    : { layout: null, progress };
};

/** The poster on its paper, on a surface that pans and zooms. */
const Preview = ({
  layout,
  style,
  fit,
  tiles,
  svgRef,
  drawing,
}: {
  layout: PosterLayout;
  style: PosterStyle;
  fit: PaperFit;
  tiles: TilePlan | null;
  svgRef: RefObject<SVGSVGElement | null>;
  /** Names what is drawn: another drawing starts whole again. */
  drawing: string;
}) => {
  const { t } = useTranslation("poster");
  const controller = useMemo(() => createCanvasController(), []);
  const { width, height } = fit;
  const bounds = useMemo(
    () => ({ bottom: height, left: 0, right: width, top: 0 }),
    [width, height]
  );
  const label = t("previewLabel", { title: style.title });
  return (
    <Canvas
      bounds={bounds}
      controller={controller}
      description={t("previewHint")}
      fitMaxZoom={FIT_MAX_ZOOM}
      key={`${drawing}:${width}x${height}`}
      label={label}
      maxZoom={MAX_ZOOM}
      menuActions={() => []}
      wheelZooms
    >
      <svg
        aria-label={label}
        className="block max-w-none shadow-lg"
        ref={svgRef}
        role="img"
        style={{ height, width }}
        viewBox={`0 0 ${width} ${height}`}
      >
        <PosterArt
          height={height}
          layout={layout}
          scale={fit.scale}
          style={style}
          width={width}
        />
        {tiles ? (
          <g data-export="skip">
            <TileGrid plan={tiles} />
          </g>
        ) : null}
      </svg>
    </Canvas>
  );
};

/** Which kind of poster: four tabs with an icon each. */
const KindTabs = ({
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
          <SegmentedControlItem key={value} value={value}>
            <Icon aria-hidden="true" />
            <span className="max-sm:sr-only">{t(`kind.${value}`)}</span>
          </SegmentedControlItem>
        );
      })}
    </SegmentedControl>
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

/** The poster as a file: PDF, SVG, PNG or JPEG. */
const ExportMenu = ({
  svgRef,
  fit,
  title,
  background,
}: {
  svgRef: RefObject<SVGSVGElement | null>;
  fit: PaperFit;
  title: string;
  background: string;
}) => {
  const { t } = useTranslation("poster");
  const platform = usePlatform();
  const save = async (format: ExportFormat) => {
    const svg = svgRef.current;
    if (!svg) {
      return;
    }
    await run(
      async () => {
        const file = await asLongWork(
          async () =>
            await exportPoster({
              background,
              format,
              height: fit.height,
              svg,
              title,
              width: fit.width,
            })
        );
        await platform.files.saveFile(file);
      },
      { success: t("export.done") }
    );
  };
  return (
    <Menu>
      <MenuTrigger render={<Button data-variant="ghost" />}>
        <DownloadIcon aria-hidden="true" />
        <ActionLabel>{t("export.label")}</ActionLabel>
      </MenuTrigger>
      <MenuContent>
        {EXPORT_FORMATS.map((format) => {
          const Icon = FORMAT_ICONS[format];
          return (
            <MenuItem
              key={format}
              onSelect={() => {
                void save(format);
              }}
              value={format}
            >
              <Icon aria-hidden="true" className="self-start" />
              <span className="flex max-w-72 flex-col gap-0.5 py-1">
                <span className="font-medium">{t(`export.${format}`)}</span>
                <span className="text-muted-foreground text-xs leading-snug">
                  {t(FORMAT_HINTS[format], {
                    dpi:
                      format === "svg"
                        ? 0
                        : dpiFor(format, fit.width, fit.height),
                  })}
                </span>
              </span>
            </MenuItem>
          );
        })}
      </MenuContent>
    </Menu>
  );
};

/** What the kind shows, its own choices and how large it becomes. */
const WhatSection = ({
  kind,
  part,
  layout,
  generations,
  onGenerations,
  colouring,
  onPart,
  rootId,
  theme,
  hues,
}: {
  kind: PosterKind;
  part: PosterPart;
  onPart: (next: PosterPart) => void;
  layout: PosterLayout | null;
  generations: number;
  onGenerations: (next: number) => void;
  colouring: SunColouring;
  hues: Hues;
  rootId: string;
  theme: PosterTheme;
}) => {
  const { t } = useTranslation("poster");
  const locale = useLocale();
  const deep = (kind === "tree" || kind === "fan") && part !== "everyone";
  const undated = layout?.timeline?.undated ?? 0;
  const alone =
    layout !== null && layout.shown <= 1 && part !== "everyone" ? part : null;
  return (
    <section className="flex flex-col gap-2">
      <SectionTitle>{t("sections.what")}</SectionTitle>
      <PartChoice kind={kind} onChange={onPart} part={part} />
      <p className="text-muted-foreground m-0 text-xs">{t(`about.${kind}`)}</p>
      {deep ? (
        <OptionSelect
          label={t("generations")}
          onChange={(next) => {
            onGenerations(Number(next));
          }}
          options={GENERATIONS.map((value) => ({
            label: t("generationCount", { count: value }),
            value: String(value),
          }))}
          value={String(generations)}
        />
      ) : null}
      {layout ? (
        <p className="text-muted-foreground m-0 text-xs">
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
      {alone ? (
        <p className="text-muted-foreground m-0 text-xs">
          {t(`alone.${alone}`)}
        </p>
      ) : null}
      {undated > 0 ? (
        <p className="text-muted-foreground m-0 text-xs">
          {t("undated", { count: undated })}
        </p>
      ) : null}
      {layout?.sun ? (
        <StemsGuide
          colouring={colouring}
          highlightId={rootId}
          hues={hues}
          sun={layout.sun}
          theme={theme}
        />
      ) : null}
    </section>
  );
};

/** What printing gives: one sheet, the readable size, or many sheets. */
const useOutputInfo = (fit: PaperFit, tiles: TilePlan | null): string => {
  const { t } = useTranslation("poster");
  const locale = useLocale();
  if (tiles) {
    return t("tilesInfo", {
      columns: tiles.columns,
      count: tiles.columns * tiles.rows,
      paper: tiles.sheet.id,
      rows: tiles.rows,
    });
  }
  if (fit.paper.id === READABLE) {
    return t("readableInfo", {
      height: centimetres(fit.height, locale),
      width: centimetres(fit.width, locale),
    });
  }
  return t("sheetInfo", { paper: t(`paper.${fit.paper.id}`) });
};

const PrintSection = ({
  fit,
  tiles,
  output,
  onOutput,
}: {
  fit: PaperFit;
  tiles: TilePlan | null;
  output: Output;
  onOutput: (next: Output) => void;
}) => {
  const { t } = useTranslation("poster");
  return (
    <section className="flex flex-col gap-2">
      <SectionTitle>{t("sections.print")}</SectionTitle>
      <OptionSelect
        label={t("output.label")}
        onChange={onOutput}
        options={OUTPUTS.map((value) => ({
          label: t(`output.${value}`),
          value,
        }))}
        value={output}
      />
      <p className="text-muted-foreground m-0 text-xs">
        {useOutputInfo(fit, tiles)}
      </p>
      <p className="text-muted-foreground m-0 text-xs">{t("printHint")}</p>
    </section>
  );
};

/** What the printer gets: the whole sheet, or the sheets to glue. */
const PrintOut = ({
  fit,
  layout,
  style,
  tiles,
}: {
  fit: PaperFit;
  layout: PosterLayout;
  style: PosterStyle;
  tiles: TilePlan | null;
}) => {
  if (tiles) {
    return (
      <PrintSheet page={`${tiles.sheetWidth}mm ${tiles.sheetHeight}mm`}>
        <PosterTiles fit={fit} layout={layout} plan={tiles} style={style} />
      </PrintSheet>
    );
  }
  return (
    <PrintSheet page={`${fit.width}mm ${fit.height}mm`}>
      <svg
        height={`${fit.height}mm`}
        viewBox={`0 0 ${fit.width} ${fit.height}`}
        width={`${fit.width}mm`}
      >
        <PosterArt
          height={fit.height}
          layout={layout}
          scale={fit.scale}
          style={style}
          width={fit.width}
        />
      </svg>
    </PrintSheet>
  );
};

/**
 * The layout as it goes on its sheet: a timeline lets its rows move apart
 * to fill a sheet that is higher than it, everything else stays as laid.
 */
const onPaper = (layout: PosterLayout, fit: PaperFit): PosterLayout => {
  if (!layout.timeline) {
    return layout;
  }
  const room = (fit.height - 2 * POSTER_MARGIN) / fit.scale - TITLE_BAND;
  const timeline = stretchTimeline(layout.timeline, room);
  const placed = timelineLegend(timeline, layout.legend);
  const foot = placed.height - timeline.height;
  if (foot === 0) {
    return { ...layout, ...placed, timeline };
  }
  // A legend at the foot takes its room from the stretch.
  const shorter = stretchTimeline(layout.timeline, room - foot);
  return {
    ...layout,
    ...timelineLegend(shorter, layout.legend),
    timeline: shorter,
  };
};

/** While a large poster is laid out: how far it has come. */
const Waiting = ({ progress }: { progress: number | null }) => {
  const { t } = useTranslation("poster");
  if (progress === null) {
    return (
      <div className="grid h-full place-items-center">
        <EmptyState
          description={t("emptyHint")}
          icon={<FrameIcon />}
          title={t("empty")}
        />
      </div>
    );
  }
  return (
    <div className="grid h-full place-items-center p-6">
      <div className="flex w-full max-w-72 flex-col items-center gap-3 text-center">
        <LoaderCircleIcon
          aria-hidden="true"
          className="text-muted-foreground size-5"
          data-slot="spinner"
        />
        <p className="m-0 text-sm font-medium">{t("laying")}</p>
        <Progress
          aria-label={t("laying")}
          className="w-full"
          value={Math.round(progress * PERCENT)}
        >
          <ProgressTrack>
            <ProgressIndicator />
          </ProgressTrack>
        </Progress>
        <p className="text-muted-foreground m-0 text-xs">{t("layingHint")}</p>
      </div>
    </div>
  );
};

/** The person a poster is built around, from the address or the home person. */
const useRootId = (): string => {
  const snapshot = useSnapshot();
  const route = useRoute();
  const routed = route.view === "poster" ? route.id : undefined;
  const home = snapshot.meta.get(META_KEYS.homePersonId);
  return (
    [routed, home, snapshot.persons.keys().next().value].find(
      (id): id is string => id !== undefined && snapshot.persons.has(id)
    ) ?? ""
  );
};

/** Squares on the poster, and the register that names them. */
const RegisterSection = ({
  grid,
  onGrid,
  onOpen,
}: {
  grid: boolean;
  onGrid: (grid: boolean) => void;
  onOpen: () => void;
}) => {
  const { t } = useTranslation("poster");
  return (
    <section className="flex flex-col gap-2">
      <SectionTitle>{t("register.section")}</SectionTitle>
      <p className="text-muted-foreground m-0 text-xs">{t("register.about")}</p>
      <label className="flex items-center gap-3 text-sm">
        <Switch checked={grid} onCheckedChange={onGrid}>
          <SwitchThumb />
        </Switch>
        {t("register.grid")}
      </label>
      <Button className="self-start" onClick={onOpen}>
        <ListIcon aria-hidden="true" />
        {t("register.open")}
      </Button>
    </section>
  );
};

/** The name register, a document of its own beside the poster. */
const RegisterPage = ({
  fit,
  layout,
  posterHref,
  progress,
  title,
}: {
  fit: PaperFit | undefined;
  layout: PosterLayout | null;
  posterHref: string;
  progress: number | null;
  title: string;
}) => {
  const { t } = useTranslation("poster");
  const letters = useRegister(layout, fit);
  const ready = layout !== null && fit !== undefined;
  return (
    <Page
      actions={
        ready ? (
          <Button data-variant="solid" onClick={printNow}>
            <PrinterIcon aria-hidden="true" />
            <ActionLabel>{t("print")}</ActionLabel>
          </Button>
        ) : null
      }
      breadcrumb={<Crumb href={posterHref} label={t("title")} />}
      title={t("register.title")}
    >
      {ready ? (
        <>
          <RegisterDocument letters={letters} title={title} />
          <PrintSheet margin="15mm" page="A4">
            <RegisterDocument letters={letters} title={title} />
          </PrintSheet>
        </>
      ) : (
        <Waiting progress={progress} />
      )}
    </Page>
  );
};

/** Files and printing, in the header. */
const PosterActions = ({
  background,
  fit,
  svgRef,
  title,
}: {
  background: string;
  fit: PaperFit;
  svgRef: RefObject<SVGSVGElement | null>;
  title: string;
}) => {
  const { t } = useTranslation("poster");
  return (
    <>
      <ExportMenu
        background={background}
        fit={fit}
        svgRef={svgRef}
        title={title}
      />
      <Button data-variant="solid" onClick={printNow}>
        <PrinterIcon aria-hidden="true" />
        <ActionLabel>{t("print")}</ActionLabel>
      </Button>
    </>
  );
};

/** Which paper, and how to print on it. */
const PaperSections = ({
  fit,
  fits,
  onOutput,
  onChoosePaper,
  output,
  recommended,
  tiles,
}: {
  fit: PaperFit;
  fits: readonly PaperFit[];
  onOutput: (output: Output) => void;
  onChoosePaper: (id: string) => void;
  output: Output;
  recommended: PaperFit | undefined;
  tiles: TilePlan | null;
}) => {
  const { t } = useTranslation("poster");
  return (
    <>
      <section className="flex flex-col gap-2">
        <SectionTitle>{t("sections.paper")}</SectionTitle>
        <PaperAdvice
          chosen={fit}
          fits={fits}
          onChoose={onChoosePaper}
          recommended={recommended}
        />
        <p className="text-muted-foreground m-0 text-xs">{t("paperHint")}</p>
      </section>
      <PrintSection
        fit={fit}
        onOutput={onOutput}
        output={output}
        tiles={tiles}
      />
    </>
  );
};

/** Title, background and font of the sheet. */
const LookSection = ({
  font,
  onChange,
  onTitle,
  theme,
  title,
}: {
  font: PosterFont;
  onChange: (change: Partial<PosterLook>) => void;
  onTitle: (title: string) => void;
  theme: PosterTheme;
  title: string;
}) => {
  const { t } = useTranslation("poster");
  return (
    <section className="flex flex-col gap-2">
      <SectionTitle>{t("sections.look")}</SectionTitle>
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
          value={theme}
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
          value={font}
        />
      </div>
    </section>
  );
};

/**
 * The papers the poster fits, the one chosen (or recommended), how it is
 * cut into sheets, and the poster as it stands on it.
 */
const usePaper = (
  layout: PosterLayout | null,
  paperId: string,
  output: Output
) => {
  const fits = useMemo(
    () =>
      layout ? fitPapers(layout.width, layout.height, layout.nameSizes) : [],
    [layout]
  );
  const recommended = recommendedPaper(fits);
  const fit =
    fits.find((candidate) => candidate.paper.id === paperId) ?? recommended;
  const sheet = PAPERS.find((paper) => paper.id === output);
  const tiles = fit && sheet ? planTiles(fit.width, fit.height, sheet) : null;
  const ready = useMemo(
    () =>
      layout && fit && layout.shown > 0
        ? { fit, layout: onPaper(layout, fit) }
        : null,
    [layout, fit]
  );
  return { fits, ready, recommended, tiles };
};

/**
 * The family as a poster (prototype): four kinds (a tree, one fan around a
 * person, every stem as a fan, lives on a time axis), each showing the
 * ancestors, the descendants, both or everyone as far as it can; advice
 * on the paper from how large the names become; printing on one sheet or
 * on A4 or A3 sheets with crop marks, and files for a print shop.
 */
export const PosterView = () => {
  const { t } = useTranslation("poster");
  const { kind, part, register } = usePosterRoute();
  const [look, changeLook] = usePosterLook();
  const { colouring, generations, theme, font, palette, grid } = look;
  const [ownTitle, setOwnTitle] = useState<string | null>(null);
  const [paperId, setPaperId] = useState<string>(AUTO);
  const [output, setOutput] = useState<Output>("sheet");
  const svgRef = useRef<SVGSVGElement>(null);
  const words = usePosterWords();
  const rootId = useRootId();
  const options = useMemo<PosterOptions | null>(
    () =>
      rootId
        ? {
            colouring,
            generations,
            kind,
            part,
            rootId,
            words,
          }
        : null,
    [colouring, generations, kind, part, rootId, words]
  );
  const { layout, progress } = usePosterLayout(options);
  const groups = useGroupHues(
    palette,
    layout?.legend ?? [],
    look.own,
    (own) => {
      changeLook({ own });
    }
  );
  const defaultTitle = usePosterTitle(kind, part, rootId);
  const { fits, recommended, ready, tiles } = usePaper(layout, paperId, output);

  if (!rootId) {
    return (
      <Page title={t("title")}>
        <EmptyState
          description={t("emptyHint")}
          icon={<FrameIcon />}
          title={t("empty")}
        />
      </Page>
    );
  }

  const reset = () => {
    setOwnTitle(null);
    setPaperId(AUTO);
  };
  /** Another kind, part or person is another address, so Back returns. */
  const show = (next: {
    kind?: PosterKind;
    part?: PosterPart;
    id?: string;
  }) => {
    navigate({ id: rootId, kind, part, view: "poster", ...next });
  };
  const { hues } = groups;
  const style: PosterStyle = {
    font,
    grid,
    hues,
    subtitle: layout ? t("subtitle", { count: layout.shown }) : "",
    theme,
    title: ownTitle ?? defaultTitle,
  };
  const showsPerson = part !== "everyone" || kind === "stems";
  const posterHref = formatRoute({ id: rootId, kind, part, view: "poster" });

  if (register) {
    return (
      <RegisterPage
        fit={ready?.fit}
        layout={ready?.layout ?? null}
        posterHref={posterHref}
        progress={progress}
        title={style.title}
      />
    );
  }

  return (
    <Page
      actions={
        ready ? (
          <PosterActions
            background={POSTER_THEMES[theme].background}
            fit={ready.fit}
            svgRef={svgRef}
            title={style.title}
          />
        ) : null
      }
      lead={
        showsPerson ? (
          <RootPersonButton
            label={kind === "stems" ? t("highlight") : t("aroundWhom")}
            onChange={(id) => {
              show({ id });
            }}
            personId={rootId}
          />
        ) : undefined
      }
      stack
      title={t("title")}
      toolbar={
        <KindTabs
          kind={kind}
          onChange={(next) => {
            show({ kind: next, part: partFor(next, part) });
            reset();
          }}
        />
      }
      variant="flush"
    >
      <div className="grid h-full min-h-0 md:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="bg-muted relative min-h-[50svh] overflow-hidden md:min-h-0">
          {ready ? (
            <Preview
              drawing={`${kind}:${part}:${rootId}:${generations}:${colouring}`}
              fit={ready.fit}
              layout={ready.layout}
              style={style}
              svgRef={svgRef}
              tiles={tiles}
            />
          ) : (
            <Waiting progress={progress} />
          )}
        </div>
        <aside className="urahn-scroll border-border flex min-h-0 flex-col gap-4 overflow-y-auto border-t p-4 md:border-s md:border-t-0">
          <WhatSection
            colouring={colouring}
            generations={generations}
            kind={kind}
            layout={ready ? layout : null}
            hues={hues}
            onGenerations={(next) => {
              changeLook({ generations: next });
              setPaperId(AUTO);
            }}
            onPart={(next) => {
              show({ part: next });
              reset();
            }}
            part={part}
            rootId={rootId}
            theme={theme}
          />
          <ColoursSection
            colouring={colouring}
            groups={groups}
            kind={kind}
            legend={ready?.layout.legend ?? []}
            onChange={changeLook}
            palette={palette}
          />
          <LookSection
            font={font}
            onChange={changeLook}
            onTitle={setOwnTitle}
            theme={theme}
            title={style.title}
          />
          {ready ? (
            <>
              <PaperSections
                fit={ready.fit}
                fits={fits}
                onOutput={setOutput}
                onChoosePaper={setPaperId}
                output={output}
                recommended={recommended}
                tiles={tiles}
              />
              <RegisterSection
                grid={grid}
                onGrid={(next) => {
                  changeLook({ grid: next });
                }}
                onOpen={() => {
                  changeLook({ grid: true });
                  navigate({
                    id: rootId,
                    kind,
                    part,
                    register: true,
                    view: "poster",
                  });
                }}
              />
            </>
          ) : null}
        </aside>
      </div>
      {ready ? (
        <PrintOut
          fit={ready.fit}
          layout={ready.layout}
          style={style}
          tiles={tiles}
        />
      ) : null}
    </Page>
  );
};
