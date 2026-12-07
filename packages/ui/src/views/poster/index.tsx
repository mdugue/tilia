import { Button } from "@ui-sdk/react/button";
import { Menu, MenuContent, MenuItem, MenuTrigger } from "@ui-sdk/react/menu";
import {
  SegmentedControl,
  SegmentedControlIndicator,
  SegmentedControlItem,
} from "@ui-sdk/react/segmented-control";
import { META_KEYS } from "@urahn/core";
import {
  ChartGanttIcon,
  DownloadIcon,
  FileCodeIcon,
  FileImageIcon,
  FileTextIcon,
  FrameIcon,
  NetworkIcon,
  PrinterIcon,
  RainbowIcon,
  SunIcon,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import type { RefObject } from "react";

import { createCanvasController } from "../../components/canvas/canvas";
import { Canvas } from "../../components/canvas/canvas-parts";
import { OptionSelect, TextField } from "../../components/editors/form-parts";
import { ActionLabel, EmptyState, Page } from "../../components/page";
import { RootPersonButton } from "../../components/person-picker/root-button";
import { PrintSheet, printNow } from "../../components/print";
import { useLocale, useTranslation } from "../../i18n";
import { useLabels } from "../../lib/labels";
import { asLongWork } from "../../lib/long-work";
import { run } from "../../lib/run";
import { projectName, useApp, usePlatform, useSnapshot } from "../../state/app";
import { navigate, useRoute } from "../../state/router";
import { PosterArt, POSTER_THEMES } from "./art";
import type { PosterFont, PosterStyle, PosterTheme } from "./art";
import { dpiFor, EXPORT_FORMATS, exportPoster } from "./export";
import type { ExportFormat } from "./export";
import { StemsGuide } from "./guide";
import { layoutPoster, POSTER_KINDS, POSTER_PARTS } from "./layout";
import type {
  PosterKind,
  PosterLayout,
  PosterOptions,
  PosterPart,
  PosterWords,
} from "./layout";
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
import { SUN_COLOURINGS } from "./sun";
import type { SunColouring } from "./sun";
import { PosterTiles, TileGrid } from "./tiles";
import { stretchTimeline } from "./timeline";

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
const GENERATIONS = ["3", "4", "5", "6", "7", "8", "10"] as const;
type Generations = (typeof GENERATIONS)[number];
const THEMES: readonly PosterTheme[] = ["parchment", "white", "sage", "night"];
const FONTS: readonly PosterFont[] = ["classic", "modern", "typewriter"];
type Output = "sheet" | "A4" | "A3";
const OUTPUTS: readonly Output[] = ["sheet", "A4", "A3"];
const AUTO = "auto";
const MAX_ZOOM = 40;
const FIT_MAX_ZOOM = 4;
const PERCENT = 100;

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

const usePosterWords = (): PosterWords => {
  const { t } = useTranslation("poster");
  const labels = useLabels();
  return useMemo(
    () => ({
      branch: (name: string) => t("legend.branch", { name }),
      century: (century: number) => t("legend.century", { century }),
      childOf: (name: string) => t("childOf", { name }),
      childrenApart: (count: number) => t("childrenApart", { count }),
      name: (personId: string) => labels.person(personId),
      side: (name: string) => t("legend.side", { name }),
      stem: (name: string) => t("legend.stem", { name }),
      unnamed: t("common:unnamed"),
      years: (personId: string) => labels.lifespan(personId),
    }),
    [t, labels]
  );
};

/**
 * Everyone, and every stem as a fan, take a second or two for a large
 * family: they are laid out after the page has drawn, with a note meanwhile.
 */
const usePosterLayout = (
  options: PosterOptions | null
): { layout: PosterLayout | null; laying: boolean } => {
  const snapshot = useSnapshot();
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
  useEffect(() => {
    const timer = setTimeout(() => {
      if (heavy && options) {
        setDone({ layout: layoutPoster(snapshot, options), options, snapshot });
      }
    }, 30);
    return () => {
      clearTimeout(timer);
    };
  }, [snapshot, options, heavy]);
  if (!heavy) {
    return { laying: false, layout: quick };
  }
  const current =
    done && done.options === options && done.snapshot === snapshot
      ? done.layout
      : null;
  return { laying: current === null, layout: current };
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

const SectionTitle = ({ children }: { children: string }) => (
  <h2 className="text-muted-foreground m-0 text-xs font-medium">{children}</h2>
);

/** What the kind shows, its own choices and how large it becomes. */
const WhatSection = ({
  kind,
  part,
  layout,
  generations,
  onGenerations,
  colouring,
  onColouring,
  onPart,
  rootId,
  theme,
}: {
  kind: PosterKind;
  part: PosterPart;
  onPart: (next: PosterPart) => void;
  layout: PosterLayout | null;
  generations: Generations;
  onGenerations: (next: Generations) => void;
  colouring: SunColouring;
  onColouring: (next: SunColouring) => void;
  rootId: string;
  theme: PosterTheme;
}) => {
  const { t } = useTranslation("poster");
  const locale = useLocale();
  const snapshot = useSnapshot();
  const lineage = useMemo(
    () => [...snapshot.persons.values()].some((person) => person.lineage),
    [snapshot]
  );
  const deep = (kind === "tree" || kind === "fan") && part !== "everyone";
  const undated = layout?.timeline?.undated ?? 0;
  return (
    <section className="flex flex-col gap-2">
      <SectionTitle>{t("sections.what")}</SectionTitle>
      <PartChoice kind={kind} onChange={onPart} part={part} />
      <p className="text-muted-foreground m-0 text-xs">{t(`about.${kind}`)}</p>
      {deep ? (
        <OptionSelect
          label={t("generations")}
          onChange={onGenerations}
          options={GENERATIONS.map((value) => ({
            label: t("generationCount", { count: Number(value) }),
            value,
          }))}
          value={generations}
        />
      ) : null}
      {kind === "stems" ? (
        <OptionSelect
          label={t("colouring.label")}
          onChange={onColouring}
          options={SUN_COLOURINGS.filter(
            (value) => value !== "lineage" || lineage
          ).map((value) => ({
            label: t(`colouring.${value}`),
            value,
          }))}
          value={colouring}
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
      {undated > 0 ? (
        <p className="text-muted-foreground m-0 text-xs">
          {t("undated", { count: undated })}
        </p>
      ) : null}
      {layout?.sun ? (
        <StemsGuide
          colouring={colouring}
          highlightId={rootId}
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
  return { ...layout, height: timeline.height, timeline };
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

/**
 * The family as a poster (prototype): four kinds (a tree, one fan around a
 * person, every stem as a fan, lives on a time axis), each showing the
 * ancestors, the descendants, both or everyone as far as it can; advice
 * on the paper from how large the names become; printing on one sheet or
 * on A4 or A3 sheets with crop marks, and files for a print shop.
 */
export const PosterView = () => {
  const { t } = useTranslation("poster");
  const [kind, setKind] = useState<PosterKind>("tree");
  const [part, setPart] = useState<PosterPart>("ancestors");
  const [colouring, setColouring] = useState<SunColouring>("origin");
  const [generations, setGenerations] = useState<Generations>("4");
  const [theme, setTheme] = useState<PosterTheme>("parchment");
  const [font, setFont] = useState<PosterFont>("classic");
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
            generations: Number(generations),
            kind,
            part,
            rootId,
            words,
          }
        : null,
    [colouring, generations, kind, part, rootId, words]
  );
  const { layout, laying } = usePosterLayout(options);
  const defaultTitle = usePosterTitle(kind, part, rootId);
  const fits = useMemo(
    () =>
      layout ? fitPapers(layout.width, layout.height, layout.nameSizes) : [],
    [layout]
  );
  const recommended = recommendedPaper(fits);
  const fit =
    fits.find((candidate) => candidate.paper.id === paperId) ?? recommended;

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
  const style: PosterStyle = {
    font,
    subtitle: layout ? t("subtitle", { count: layout.shown }) : "",
    theme,
    title: ownTitle ?? defaultTitle,
  };
  const sheet = PAPERS.find((paper) => paper.id === output);
  const tiles = fit && sheet ? planTiles(fit.width, fit.height, sheet) : null;
  const ready =
    layout && fit && layout.shown > 0
      ? { fit, layout: onPaper(layout, fit) }
      : null;
  const showsPerson = part !== "everyone" || kind === "stems";
  const waiting = laying ? "laying" : "empty";

  return (
    <Page
      actions={
        ready ? (
          <>
            <ExportMenu
              background={POSTER_THEMES[theme].background}
              fit={ready.fit}
              svgRef={svgRef}
              title={style.title}
            />
            <Button data-variant="solid" onClick={printNow}>
              <PrinterIcon aria-hidden="true" />
              <ActionLabel>{t("print")}</ActionLabel>
            </Button>
          </>
        ) : null
      }
      lead={
        showsPerson ? (
          <RootPersonButton
            label={kind === "stems" ? t("highlight") : t("aroundWhom")}
            onChange={(id) => {
              navigate({ id, view: "poster" }, { replace: true });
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
            setKind(next);
            setPart(partFor(next, part));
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
            <div className="grid h-full place-items-center">
              <EmptyState
                description={t(`${waiting}Hint`)}
                icon={<FrameIcon />}
                title={t(waiting)}
              />
            </div>
          )}
        </div>
        <aside className="urahn-scroll border-border flex min-h-0 flex-col gap-4 overflow-y-auto border-t p-4 md:border-s md:border-t-0">
          <WhatSection
            colouring={colouring}
            generations={generations}
            kind={kind}
            layout={ready ? layout : null}
            onColouring={setColouring}
            onGenerations={(next) => {
              setGenerations(next);
              setPaperId(AUTO);
            }}
            onPart={(next) => {
              setPart(next);
              reset();
            }}
            part={part}
            rootId={rootId}
            theme={theme}
          />
          <section className="flex flex-col gap-2">
            <SectionTitle>{t("sections.look")}</SectionTitle>
            <TextField
              label={t("titleField")}
              onChange={setOwnTitle}
              value={style.title}
            />
            <div className="grid grid-cols-2 gap-2">
              <OptionSelect
                label={t("theme.label")}
                onChange={setTheme}
                options={THEMES.map((value) => ({
                  label: t(`theme.${value}`),
                  value,
                }))}
                value={theme}
              />
              <OptionSelect
                label={t("font.label")}
                onChange={setFont}
                options={FONTS.map((value) => ({
                  label: t(`font.${value}`),
                  value,
                }))}
                value={font}
              />
            </div>
          </section>
          {ready ? (
            <>
              <section className="flex flex-col gap-2">
                <SectionTitle>{t("sections.paper")}</SectionTitle>
                <PaperAdvice
                  chosen={ready.fit}
                  fits={fits}
                  onChoose={setPaperId}
                  recommended={recommended}
                />
                <p className="text-muted-foreground m-0 text-xs">
                  {t("paperHint")}
                </p>
              </section>
              <PrintSection
                fit={ready.fit}
                onOutput={setOutput}
                output={output}
                tiles={tiles}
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
