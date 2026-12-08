import { Button } from "@ui-sdk/react/button";
import { createPopoverController } from "@ui-sdk/react/popover";
import type { PopoverController } from "@ui-sdk/react/popover";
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
import { META_KEYS } from "@urahn/core";
import {
  ChartGanttIcon,
  FrameIcon,
  LoaderCircleIcon,
  NetworkIcon,
  PaletteIcon,
  PrinterIcon,
  RainbowIcon,
  SunIcon,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { startTransition, useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode, RefObject } from "react";

import { createCanvasController } from "../../components/canvas/canvas";
import type { ScreenPoint } from "../../components/canvas/canvas";
import { Canvas } from "../../components/canvas/canvas-parts";
import { ActionLabel, EmptyState, Page } from "../../components/page";
import { PrintSheet, printNow } from "../../components/print";
import { Crumb } from "../../components/record-page";
import { useTranslation } from "../../i18n";
import { useLabels } from "../../lib/labels";
import { run } from "../../lib/run";
import { projectName, useApp, useSnapshot } from "../../state/app";
import { formatRoute, navigate, useRoute } from "../../state/router";
import type { PosterStep } from "../../state/router";
import { PosterArt, POSTER_THEMES } from "./art";
import type { PosterStyle } from "./art";
import { useGroupHues } from "./colour-choice";
import { PosterDock } from "./dock";
import type { DockProps } from "./dock";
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
import { usePosterLook, usePosterRoute } from "./look";
import type { PosterLook } from "./look";
import {
  fitPapers,
  PAPERS,
  planTiles,
  POSTER_MARGIN,
  recommendedPaper,
  TITLE_BAND,
} from "./paper";
import type { PaperFit, TilePlan } from "./paper";
import { pickAt } from "./pick";
import type { Pick } from "./pick";
import { PickPopover } from "./pick-popover";
import type { PickContext } from "./pick-popover";
import { PrintButton, PrintPanel } from "./print-step";
import type { Output } from "./print-step";
import { useRegister, RegisterDocument } from "./register-page";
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
  onPress,
}: {
  layout: PosterLayout;
  style: PosterStyle;
  fit: PaperFit;
  tiles: TilePlan | null;
  svgRef: RefObject<SVGSVGElement | null>;
  /** Names what is drawn: another drawing starts whole again. */
  drawing: string;
  /** A press on the poster that was not a drag, where it was on screen. */
  onPress?: (target: Element, at: ScreenPoint) => void;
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
      description={onPress ? t("pick.previewHint") : t("previewHint")}
      fitMaxZoom={FIT_MAX_ZOOM}
      key={`${drawing}:${width}x${height}`}
      label={label}
      maxZoom={MAX_ZOOM}
      menuActions={() => []}
      onWorldPress={onPress}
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

/** The name register, a document of its own beside the poster. */
const RegisterPage = ({
  laid,
  posterHref,
  progress,
  title,
}: {
  laid: { fit: PaperFit; layout: PosterLayout } | null;
  posterHref: string;
  progress: number | null;
  title: string;
}) => {
  const { t } = useTranslation("poster");
  const letters = useRegister(laid?.layout ?? null, laid?.fit);
  const ready = laid !== null;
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

/** The two steps of a poster, as a switch in the header. */
const StepSwitch = ({
  step,
  onChange,
}: {
  step: "design" | "print";
  onChange: (step: "design" | "print") => void;
}) => {
  const { t } = useTranslation("poster");
  return (
    <SegmentedControl
      aria-label={t("step.label")}
      onValueChange={(next: unknown) => {
        if (next === "design" || next === "print") {
          onChange(next);
        }
      }}
      value={step}
    >
      <SegmentedControlIndicator />
      <SegmentedControlItem value="design">
        <PaletteIcon aria-hidden="true" />
        <span className="max-sm:sr-only">{t("step.design")}</span>
      </SegmentedControlItem>
      <SegmentedControlItem value="print">
        <PrinterIcon aria-hidden="true" />
        <span className="max-sm:sr-only">{t("step.print")}</span>
      </SegmentedControlItem>
    </SegmentedControl>
  );
};

/** What the poster cannot show yet, said over it. */
const Notice = ({ children }: { children: string }) => (
  <output data-slot="poster-notice">{children}</output>
);

/** The poster, once laid out; until then how far that has come. */
const Stage = ({
  laid,
  progress,
  ...preview
}: {
  laid: { fit: PaperFit; layout: PosterLayout } | null;
  progress: number | null;
  drawing: string;
  onPress?: (target: Element, at: ScreenPoint) => void;
  style: PosterStyle;
  svgRef: RefObject<SVGSVGElement | null>;
  tiles: TilePlan | null;
}) =>
  laid ? (
    <Preview {...preview} fit={laid.fit} layout={laid.layout} />
  ) : (
    <Waiting progress={progress} />
  );

/**
 * Designing: the poster fills the page, with the bar under it, so that
 * fitting the poster leaves it all in view.
 */
const DesignStep = ({
  stage,
  shown,
  dock,
  pick,
  controller,
}: {
  stage: ReactNode;
  /** How many persons the poster shows, once it is laid out. */
  shown: number | undefined;
  dock: DockProps;
  pick: PickContext;
  controller: PopoverController<Pick>;
}) => {
  const { t } = useTranslation("poster");
  const { part } = dock;
  const alone = shown !== undefined && shown <= 1 && part !== "everyone";
  return (
    <div className="bg-muted flex h-full flex-col" data-slot="poster-stage">
      <div className="relative min-h-0 flex-1">
        {stage}
        {alone ? <Notice>{t(`alone.${part}`)}</Notice> : null}
      </div>
      <PosterDock {...dock} />
      <PickPopover context={pick} controller={controller} />
    </div>
  );
};

/** Printing: the poster beside paper, register, files and the printer. */
const PrintStep = ({
  stage,
  panel,
}: {
  stage: ReactNode;
  panel: ReactNode;
}) => (
  <div className="grid h-full min-h-0 grid-rows-[minmax(0,1fr)_minmax(0,1.2fr)] md:grid-cols-[minmax(0,1fr)_22rem] md:grid-rows-1">
    <div className="bg-muted relative overflow-hidden">{stage}</div>
    <aside className="border-border flex min-h-0 flex-col border-t md:border-s md:border-t-0">
      <div className="urahn-scroll flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-4">
        {panel}
      </div>
      <div className="border-border border-t p-4 pb-[calc(1rem+env(safe-area-inset-bottom))]">
        <PrintButton />
      </div>
    </aside>
  </div>
);

/** Opens what a press on the poster picked, beside where it was. */
const openPick = (
  target: Element,
  controller: PopoverController<Pick>,
  at: ScreenPoint
): void => {
  const pick = pickAt(target, at);
  if (pick) {
    void controller.open({ anchor: at, payload: pick });
  }
};

interface Shown {
  kind?: PosterKind;
  part?: PosterPart;
  id?: string;
  step?: PosterStep;
}

/**
 * The family as a poster: four kinds (a tree, one fan around a person,
 * every stem as a fan, lives on a time axis), each showing the ancestors,
 * the descendants, both or everyone as far as it can. Two steps: first the
 * poster fills the page and is designed on itself and in a floating bar;
 * then paper, files and printing, with advice from how large the names
 * become, on one sheet or on A4 or A3 sheets with crop marks.
 */
export const PosterView = () => {
  const { t } = useTranslation("poster");
  const { kind, part, step } = usePosterRoute();
  const [look, changeLook] = usePosterLook();
  const { colouring, generations, theme, font, palette, grid } = look;
  const [ownTitle, setOwnTitle] = useState<string | null>(null);
  const [paperId, setPaperId] = useState<string>(AUTO);
  const [output, setOutput] = useState<Output>("sheet");
  const pickPopover = useMemo(() => createPopoverController<Pick>(), []);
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

  /** Another kind, part, person or step is another address: Back returns. */
  const show = (next: Shown) => {
    if (next.kind ?? next.part ?? next.id) {
      setOwnTitle(null);
      setPaperId(AUTO);
    }
    const nextKind = next.kind ?? kind;
    navigate({
      id: next.id ?? rootId,
      kind: nextKind,
      part: partFor(nextKind, next.part ?? part),
      step: next.step,
      view: "poster",
    });
  };
  const style: PosterStyle = {
    font,
    grid,
    hues: groups.hues,
    subtitle: layout ? t("subtitle", { count: layout.shown }) : "",
    theme,
    title: ownTitle ?? defaultTitle,
  };

  if (step === "register") {
    return (
      <RegisterPage
        laid={ready}
        posterHref={formatRoute({
          id: rootId,
          kind,
          part,
          step: "print",
          view: "poster",
        })}
        progress={progress}
        title={style.title}
      />
    );
  }

  const printing = step === "print";
  const stage = (
    <Stage
      drawing={`${kind}:${part}:${rootId}:${generations}:${colouring}`}
      laid={ready}
      onPress={
        printing
          ? undefined
          : (target, at) => {
              openPick(target, pickPopover, at);
            }
      }
      progress={progress}
      style={style}
      svgRef={svgRef}
      tiles={printing ? tiles : null}
    />
  );
  const body = printing ? (
    <PrintStep
      panel={
        ready ? (
          <PrintPanel
            background={POSTER_THEMES[theme].background}
            fit={ready.fit}
            fits={fits}
            grid={grid}
            onChoosePaper={setPaperId}
            onGrid={(next) => {
              changeLook({ grid: next });
            }}
            onOpenRegister={() => {
              changeLook({ grid: true });
              show({ step: "register" });
            }}
            onOutput={setOutput}
            output={output}
            recommended={recommended}
            svgRef={svgRef}
            tiles={tiles}
            title={style.title}
          />
        ) : null
      }
      stage={stage}
    />
  ) : (
    <DesignStep
      shown={ready?.layout.shown}
      controller={pickPopover}
      dock={{
        groups,
        kind,
        layout: ready ? layout : null,
        look,
        onLook: (change: Partial<PosterLook>) => {
          if (change.generations !== undefined) {
            setPaperId(AUTO);
          }
          changeLook(change);
        },
        onShow: show,
        onTitle: setOwnTitle,
        part,
        rootId,
        title: style.title,
      }}
      pick={{
        groups,
        kind,
        legend: layout?.legend ?? [],
        onShow: show,
        onTitle: setOwnTitle,
        ownTitle: ownTitle !== null,
        part,
        rootId,
        title: style.title,
      }}
      stage={stage}
    />
  );

  return (
    <Page
      actions={
        <StepSwitch
          onChange={(next) => {
            show({ step: next === "print" ? "print" : undefined });
          }}
          step={printing ? "print" : "design"}
        />
      }
      lead={
        printing ? undefined : (
          <KindTabs
            kind={kind}
            onChange={(next) => {
              show({ kind: next });
            }}
          />
        )
      }
      stack
      title={t("title")}
      variant="flush"
    >
      {body}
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
