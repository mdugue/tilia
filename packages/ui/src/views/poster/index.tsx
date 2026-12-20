import { Button } from "@ui-sdk/react/button";
import { createPopoverController } from "@ui-sdk/react/popover";
import type { PopoverController } from "@ui-sdk/react/popover";
import {
  Progress,
  ProgressIndicator,
  ProgressTrack,
} from "@ui-sdk/react/progress";
import { descendantsOf, META_KEYS } from "@urahn/core";
import type { NameStyle } from "@urahn/core";
import { FrameIcon, LoaderCircleIcon, PrinterIcon, XIcon } from "lucide-react";
import {
  memo,
  startTransition,
  useCallback,
  useDeferredValue,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type { ReactNode, RefObject } from "react";

import { createCanvasController } from "../../components/canvas/canvas";
import type { ScreenPoint } from "../../components/canvas/canvas";
import { Canvas } from "../../components/canvas/canvas-parts";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "../../components/empty";
import { ActionLabel, Page } from "../../components/page";
import { PrintSheet, printNow } from "../../components/print";
import { Crumb } from "../../components/record-page";
import { useTranslation } from "../../i18n";
import { useLabels } from "../../lib/labels";
import { run } from "../../lib/run";
import { projectName, useApp, useSnapshot } from "../../state/app";
import { formatRoute, navigate, useRoute } from "../../state/router";
import type { PosterStep, Route } from "../../state/router";
import { nameFontOf, PosterArt, POSTER_FONTS, POSTER_THEMES } from "./art";
import type { PosterStyle } from "./art";
import {
  CardFront,
  cardFit,
  cardSheet,
  CardSheetArt,
  useCardSetup,
  useSeasonGreeting,
} from "./card";
import type { CardSetup } from "./card";
import { useGroupHues } from "./colour-choice";
import { DesignPanel } from "./design-panel";
import type { PanelSection } from "./design-panel";
import type { Include } from "./include";
import {
  hueOrderOf,
  layoutPoster,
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
import { sideOf, usePosterLook, usePosterRoute } from "./look";
import type { Format, PosterLook } from "./look";
import { measureWith } from "./metrics";
import type { FontMetrics } from "./metrics";
import {
  fitPapers,
  PAPERS,
  planTiles,
  POSTER_MARGIN,
  READABLE,
  recommendedPaper,
  TITLE_BAND,
  withBleed,
} from "./paper";
import type { PaperFit, SheetSide, TilePlan } from "./paper";
import { pickAt } from "./pick";
import type { Pick } from "./pick";
import { PickPopover } from "./pick-popover";
import {
  bleedOf,
  CardPrintPanel,
  ExportFoot,
  PrintPanel,
  usePaperSummary,
} from "./print-step";
import type { Output } from "./print-step";
import { useRegister, RegisterDocument } from "./register-page";
import { PosterStart } from "./start";
import { PosterTiles, TileGrid } from "./tiles";
import { stretchTimeline } from "./timeline";
import { useFontMetrics } from "./use-metrics";
import { OnTheWall, wallScene } from "./wall";
import { COUNTED, SLOT, wordsFromData } from "./words";
import type { PosterWordsData } from "./words";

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

/** What a saved file shows beyond its title: its paper, or that it is a card. */
interface FileSheet {
  card: CardSetup | null;
  output: Output;
  ready: { fit: PaperFit } | null;
  tiles: TilePlan | null;
}

/**
 * The name a file is offered under: what it shows, around whom, how far
 * and on which paper, so posters saved one after another stay apart
 * ("Stammbaum – Vorfahren von Anna Lindner – A3").
 */
const useFileTitle = (
  {
    kind,
    part,
    rootId,
    ownTitle,
    plain,
    reach,
  }: {
    kind: PosterKind;
    part: PosterPart;
    rootId: string;
    ownTitle: string | null;
    plain: boolean;
    /** The degree of kinship chosen; it counts only where the poster offers it. */
    reach: number | null;
  },
  { card, output, ready, tiles }: FileSheet
): string => {
  const { t } = useTranslation("poster");
  const labels = useLabels();
  const project = useApp(projectName);
  const who =
    ownTitle?.trim() ||
    (part === "everyone"
      ? project
      : t(`file.${part}`, { name: labels.person(rootId) }));
  const paperOf = (shown: PaperFit): string =>
    shown.paper.id === READABLE
      ? t("sheetSize", {
          height: Math.round(shown.height / 10),
          width: Math.round(shown.width / 10),
        })
      : t(`paper.${shown.paper.id}`);
  const sheetOf = (shown: PaperFit): string => {
    if (tiles && (output === "A4" || output === "A3")) {
      return t("file.tiles", {
        count: tiles.columns * tiles.rows,
        paper: paperOf(shown),
        sheet: output,
      });
    }
    return output === "shop"
      ? t("file.shop", { paper: paperOf(shown) })
      : paperOf(shown);
  };
  // The same rule as the design panel's "Umfang".
  const reaches = (part !== "everyone" || kind === "stems") && !plain;
  return [
    card ? t("file.card") : null,
    t(`kind.${kind}`),
    who,
    reaches && reach !== null ? t("file.reach", { count: reach }) : null,
    !card && ready ? sheetOf(ready.fit) : null,
  ]
    .filter((piece) => piece !== null)
    .join(" – ");
};

/** Generations named by their own word ("Urgroßeltern"); further out by number. */
const NAMED_GENERATIONS = [1, 2, 3, 4] as const;
/** No tree on a poster goes further. */
const MOST_GENERATIONS = 40;

const generationWords = (
  named: (generation: (typeof NAMED_GENERATIONS)[number]) => string,
  numbered: (generation: number) => string
): string[] =>
  Array.from({ length: MOST_GENERATIONS + 1 }, (_, generation) => {
    const own = NAMED_GENERATIONS.find((value) => value === generation);
    if (own !== undefined) {
      return named(own);
    }
    return generation === 0 ? "" : numbered(generation);
  });

/** The poster's sentences as templates, the one list of its words. */
const useWordTemplates = (
  metrics: FontMetrics,
  nameStyle: NameStyle
): Omit<PosterWordsData, "names" | "years"> => {
  const { t } = useTranslation("poster");
  return useMemo(
    () => ({
      metrics,
      nameStyle,
      branch: t("legend.branch", { name: SLOT }),
      century: t("legend.century", { century: SLOT }),
      childOf: t("childOf", { name: SLOT }),
      childrenApart: Array.from({ length: COUNTED + 1 }, (_, count) =>
        t("childrenApart", { count })
      ),
      generations: {
        down: generationWords(
          (count) => t(`rows.down${count}`),
          (count) => t("rows.downMore", { count: count - 2, generation: count })
        ),
        up: generationWords(
          (count) => t(`rows.up${count}`),
          (count) => t("rows.upMore", { count: count - 2, generation: count })
        ),
      },
      side: t("legend.side", { name: SLOT }),
      stem: t("legend.stem", { name: SLOT }),
      unknown: t("legend.unknown"),
      unnamed: t("common:unnamedPerson"),
    }),
    [t, metrics, nameStyle]
  );
};

const NO_ONE: ReadonlyMap<string, string> = new Map();

/** The words for a layout on this page: names looked up as they are needed. */
const usePosterWords = (
  metrics: FontMetrics,
  nameStyle: NameStyle
): PosterWords => {
  const templates = useWordTemplates(metrics, nameStyle);
  const labels = useLabels();
  return useMemo(
    () => ({
      ...wordsFromData({ ...templates, names: NO_ONE, years: NO_ONE }),
      name: (personId: string) => labels.person(personId, nameStyle),
      years: (personId: string) => labels.lifespan(personId),
    }),
    [templates, labels, nameStyle]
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
const useWordsData = (
  metrics: FontMetrics,
  nameStyle: NameStyle
): (() => PosterWordsData) => {
  const templates = useWordTemplates(metrics, nameStyle);
  const labels = useLabels();
  const snapshot = useSnapshot();
  const lookedUp = useMemo(
    () =>
      once(() => {
        const names = new Map<string, string>();
        const years = new Map<string, string>();
        for (const id of snapshot.persons.keys()) {
          names.set(id, labels.person(id, nameStyle));
          years.set(id, labels.lifespan(id));
        }
        return { names, years };
      }),
    [labels, snapshot, nameStyle]
  );
  return useMemo(
    () => once(() => ({ ...templates, ...lookedUp() })),
    [templates, lookedUp]
  );
};

interface Laying {
  layout: PosterLayout | null;
  /** How far a layout in the worker has come, 0 to 1; `null` when none runs. */
  progress: number | null;
  /**
   * `layout` is the poster as it was before the last change, shown until
   * the changed one is laid out.
   */
  stale: boolean;
}

/** Laid out in a worker: everyone, and every stem as a fan. */
const isHeavy = (options: PosterOptions): boolean =>
  options.kind === "stems" || options.part === "everyone";

/** A change to the same poster, which the one before can stand in for. */
const samePoster = (one: PosterOptions, other: PosterOptions): boolean =>
  one.kind === other.kind &&
  one.part === other.part &&
  one.rootId === other.rootId;

/**
 * How long a change to a large poster waits for the next one: a row of
 * presses in the panel starts one layout, not one each.
 */
const SETTLE_MS = 160;

/**
 * Everyone, and every stem as a fan, take a second or more for a large
 * family: they are laid out in a worker, and the page says how far it has
 * come. The rest is laid out by the page, after the panel has answered the
 * press that asked for it. Until a changed poster is there, the one before
 * stays (`stale`), so the two can be compared.
 */
const usePosterLayout = (
  options: PosterOptions | null,
  metrics: FontMetrics
): Laying => {
  const snapshot = useSnapshot();
  const wordsData = useWordsData(metrics, options?.words.nameStyle ?? "full");
  const heavy = options !== null && isHeavy(options);
  const calm = useDeferredValue(options);
  const quick = useMemo(
    () => (calm && !isHeavy(calm) ? layoutPoster(snapshot, calm) : null),
    [snapshot, calm]
  );
  const [done, setDone] = useState<{
    options: PosterOptions;
    snapshot: unknown;
    layout: PosterLayout;
  } | null>(null);
  // How far the layout of these options has come; another one starts at 0.
  const [told, setTold] = useState<{ options: PosterOptions; share: number }>();
  const laidOnce = useRef(false);
  useEffect(() => {
    if (!(heavy && options)) {
      return cancelLayout;
    }
    const setProgress = (share: number) => {
      setTold({ options, share });
    };
    const { words: _words, ...plain } = options;
    const inWorker = async () => {
      try {
        return await layoutInWorker(
          { options: plain, snapshot, words: wordsData() },
          (share) => {
            setProgress(share * LAID_SHARE);
          }
        );
      } catch {
        // Without a worker (it failed to start or ran out of memory) the
        // page lays the poster out itself: slower, but it gets there.
        return layoutPoster(snapshot, options);
      }
    };
    const begin = () => {
      void run(async () => {
        const layout = await inWorker();
        if (layout) {
          laidOnce.current = true;
          // Drawing thousands of shapes takes a moment more.
          setProgress(LAID_SHARE);
          startTransition(() => {
            setDone({ layout, options, snapshot });
          });
        }
      });
    };
    // The first poster starts at once; a change waits for the hand to rest.
    const timer = setTimeout(begin, laidOnce.current ? SETTLE_MS : 0);
    return () => {
      clearTimeout(timer);
      cancelLayout();
    };
  }, [snapshot, options, heavy, wordsData]);
  useEffect(() => releaseLayoutWorker, []);
  if (!heavy) {
    const stale = calm !== options;
    return quick || !stale
      ? { layout: quick, progress: null, stale }
      : { layout: null, progress: 0, stale: false };
  }
  if (done && done.options === options && done.snapshot === snapshot) {
    return { layout: done.layout, progress: null, stale: false };
  }
  const progress = told?.options === options ? told.share : 0;
  const before =
    done && options && samePoster(done.options, options) ? done.layout : null;
  return { layout: before, progress, stale: before !== null };
};

/**
 * `value`, or while `hold` is set the one from before it was: what is
 * drawn does not follow the panel until the poster it belongs to is there.
 */
const useHeld = <T,>(value: T, hold: boolean): T => {
  const [held, setHeld] = useState(value);
  if (hold) {
    return held;
  }
  if (held !== value) {
    setHeld(value);
  }
  return value;
};

const NO_ACTIONS = (): [] => [];

/** The poster or card on its paper, on a surface that pans and zooms. */
const Preview = ({
  art,
  width,
  height,
  title,
  svgRef,
  drawing,
  onPress,
  wall = false,
}: {
  /** What is drawn on the sheet, in millimetres. */
  art: ReactNode;
  width: number;
  height: number;
  title: string;
  svgRef: RefObject<SVGSVGElement | null>;
  /** Names what is drawn: another drawing starts whole again. */
  drawing: string;
  /**
   * A press on the poster that was not a drag, or a right click, and where
   * it was on screen. `true` says it opened something.
   */
  onPress?: (target: Element, at: ScreenPoint) => boolean;
  /** The poster framed on a wall, to see how big it is. */
  wall?: boolean;
}) => {
  const { t } = useTranslation("poster");
  const controller = useMemo(() => createCanvasController(), []);
  const scene = useMemo(
    () => (wall ? wallScene(width, height) : null),
    [wall, width, height]
  );
  const bounds = useMemo(
    () => ({
      bottom: scene?.height ?? height,
      left: 0,
      right: scene?.width ?? width,
      top: 0,
    }),
    [scene, width, height]
  );
  const label = t("previewLabel", { title });
  const sheet = (
    <svg
      aria-label={label}
      className={scene ? "block max-w-none" : "block max-w-none shadow-lg"}
      ref={svgRef}
      role="img"
      style={{ height, width }}
      viewBox={`0 0 ${width} ${height}`}
    >
      {art}
    </svg>
  );
  return (
    <Canvas
      bounds={bounds}
      controller={controller}
      description={onPress ? t("pick.previewHint") : t("previewHint")}
      fitMaxZoom={FIT_MAX_ZOOM}
      key={`${drawing}:${width}x${height}:${wall}`}
      label={label}
      maxZoom={MAX_ZOOM}
      menuActions={NO_ACTIONS}
      onWorldMenu={onPress}
      onWorldPress={onPress}
      wheelZooms
    >
      {scene ? <OnTheWall scene={scene}>{sheet}</OnTheWall> : sheet}
    </Canvas>
  );
};

/** A card's sheet as it is printed, in millimetres. */
const CardSheetSvg = ({
  card,
  fit,
  layout,
  style,
  svgRef,
}: {
  card: CardSetup;
  fit: PaperFit;
  layout: PosterLayout;
  style: PosterStyle;
  svgRef?: RefObject<SVGSVGElement | null>;
}) => {
  const sheet = cardSheet(fit, card.folded);
  return (
    <svg
      height={`${sheet.height}mm`}
      ref={svgRef}
      viewBox={`0 0 ${sheet.width} ${sheet.height}`}
      width={`${sheet.width}mm`}
    >
      <CardSheetArt {...card} fit={fit} layout={layout} style={style} />
    </svg>
  );
};

/** What the printer gets: the whole sheet, or the sheets to glue. */
const PrintOut = ({
  bleed,
  fit,
  layout,
  style,
  tiles,
  card,
}: {
  /** For a print shop, how far the paper's colour runs past the sheet. */
  bleed: number;
  fit: PaperFit;
  layout: PosterLayout;
  style: PosterStyle;
  tiles: TilePlan | null;
  /** A card; a poster is none. */
  card: CardSetup | null;
}) => {
  if (card) {
    const sheet = cardSheet(fit, card.folded);
    return (
      <PrintSheet page={`${sheet.width}mm ${sheet.height}mm`}>
        <CardSheetSvg card={card} fit={fit} layout={layout} style={style} />
      </PrintSheet>
    );
  }
  if (tiles) {
    return (
      <PrintSheet page={`${tiles.sheetWidth}mm ${tiles.sheetHeight}mm`}>
        <PosterTiles fit={fit} layout={layout} plan={tiles} style={style} />
      </PrintSheet>
    );
  }
  const { width, height } = withBleed(fit, bleed);
  return (
    <PrintSheet page={`${width}mm ${height}mm`}>
      <svg
        height={`${height}mm`}
        viewBox={`${-bleed} ${-bleed} ${width} ${height}`}
        width={`${width}mm`}
      >
        <PosterArt
          bleed={bleed}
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
  // A legend switched off stays off when the rows move apart.
  const groups = layout.legend.length > 0 ? layout.groups : [];
  const placed = timelineLegend(timeline, groups);
  const foot = placed.height - timeline.height;
  if (foot === 0) {
    return { ...layout, ...placed, timeline };
  }
  // A legend at the foot takes its room from the stretch.
  const shorter = stretchTimeline(layout.timeline, room - foot);
  return {
    ...layout,
    ...timelineLegend(shorter, groups),
    timeline: shorter,
  };
};

/** Said while the tree has no one to draw. */
const NoOne = () => {
  const { t } = useTranslation("poster");
  return (
    <Empty>
      <EmptyHeader>
        <EmptyMedia>
          <FrameIcon />
        </EmptyMedia>
        <EmptyTitle>{t("empty")}</EmptyTitle>
        <EmptyDescription>{t("emptyHint")}</EmptyDescription>
      </EmptyHeader>
    </Empty>
  );
};

/** While a large poster is laid out: how far it has come. */
const Waiting = ({ progress }: { progress: number | null }) => {
  const { t } = useTranslation("poster");
  if (progress === null) {
    return (
      <div className="grid h-full place-items-center">
        <NoOne />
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

/**
 * While a changed poster is made: said over the one before, which stays
 * to compare with.
 */
const Updating = ({ progress }: { progress: number | null }) => {
  const { t } = useTranslation("poster");
  return (
    <output data-slot="poster-updating">
      <LoaderCircleIcon aria-hidden="true" data-slot="spinner" />
      <span>{t("updating")}</span>
      {progress === null ? null : (
        <Progress
          aria-label={t("updating")}
          value={Math.round(progress * PERCENT)}
        >
          <ProgressTrack>
            <ProgressIndicator />
          </ProgressTrack>
        </Progress>
      )}
    </output>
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
  output: Output,
  format: Format,
  side: SheetSide
) => {
  const card = format === "card";
  const fits = useMemo(
    () =>
      layout && !card
        ? fitPapers(layout.width, layout.height, layout.nameSizes, side)
        : [],
    [layout, card, side]
  );
  const recommended = recommendedPaper(fits);
  const chosen =
    fits.find((candidate) => candidate.paper.id === paperId) ?? recommended;
  const front = useMemo(
    () => (card && layout ? cardFit(layout, side) : undefined),
    [card, layout, side]
  );
  const fit = front ?? chosen;
  const sheet = PAPERS.find((paper) => paper.id === output);
  const tiles = useMemo(
    () =>
      fit && sheet && !card ? planTiles(fit.width, fit.height, sheet) : null,
    [fit, sheet, card]
  );
  const ready = useMemo(
    () =>
      layout && fit && layout.shown > 0
        ? { fit, layout: card ? layout : onPaper(layout, fit) }
        : null,
    [layout, fit, card]
  );
  return { fits, ready, recommended, tiles };
};

/** Said over the poster when its person has no one of the part shown. */
const AloneNotice = ({
  part,
  shown,
}: {
  part: PosterPart;
  /** How many persons the poster shows, once it is laid out. */
  shown: number | undefined;
}) => {
  const { t } = useTranslation("poster");
  if (shown === undefined || shown > 1 || part === "everyone") {
    return null;
  }
  return <output data-slot="poster-notice">{t(`alone.${part}`)}</output>;
};

/**
 * The poster, once laid out; until then how far that has come. Drawn anew
 * only when what it shows changed: a large poster is thousands of shapes,
 * and the panel beside it must not wait for them.
 */
const StageView = ({
  bleed,
  wall,
  laid,
  card,
  printing,
  sheetRef,
  onPress,
  tiles,
  style,
  ...preview
}: {
  laid: { fit: PaperFit; layout: PosterLayout };
  /** The paper's colour past the sheet, there for a print shop's file. */
  bleed: number;
  /** While printing: the poster framed on a wall. */
  wall: boolean;
  /** A card; a poster is none. */
  card: CardSetup | null;
  /**
   * The print step: the drawing is not pressed but shown with its sheets,
   * and a card's printed sheet is drawn out of sight for the PDF, since the
   * preview shows its front as it is seen.
   */
  printing: boolean;
  sheetRef: RefObject<SVGSVGElement | null>;
  drawing: string;
  onPress: (target: Element, at: ScreenPoint) => boolean;
  style: PosterStyle;
  svgRef: RefObject<SVGSVGElement | null>;
  tiles: TilePlan | null;
}) => {
  const { fit, layout } = laid;
  const shown = {
    ...preview,
    height: fit.height,
    onPress: printing ? undefined : onPress,
    title: style.title,
    width: fit.width,
  };
  if (card) {
    return (
      <>
        <Preview
          {...shown}
          art={
            <CardFront
              fit={fit}
              greeting={card.greeting}
              layout={layout}
              style={style}
            />
          }
        />
        {card.folded ? (
          <div hidden>
            <CardSheetSvg
              card={card}
              fit={fit}
              layout={layout}
              style={style}
              svgRef={sheetRef}
            />
          </div>
        ) : null}
      </>
    );
  }
  return (
    <Preview
      {...shown}
      wall={printing && wall}
      art={
        <>
          <PosterArt
            bleed={bleed}
            height={fit.height}
            layout={layout}
            scale={fit.scale}
            style={style}
            width={fit.width}
          />
          {printing && tiles ? (
            <g data-export="skip">
              <TileGrid plan={tiles} />
            </g>
          ) : null}
        </>
      }
    />
  );
};

const Stage = memo(StageView);

type StageProps = Parameters<typeof StageView>[0];

/** The poster, or while there is none yet how far its layout has come. */
const Staged = ({
  laid,
  progress,
  ...stage
}: Omit<StageProps, "laid"> & {
  laid: StageProps["laid"] | null;
  progress: number | null;
}) =>
  laid ? <Stage {...stage} laid={laid} /> : <Waiting progress={progress} />;

/**
 * The poster beside its panel (below it on a phone): the panel scrolls,
 * and what it ends in (the PDF) stays in reach at its foot.
 */
const Workspace = ({
  stage,
  panel,
  foot,
}: {
  stage: ReactNode;
  panel: ReactNode;
  foot?: ReactNode;
}) => (
  <div className="grid h-full min-h-0 grid-rows-[minmax(0,1fr)_minmax(0,1.2fr)] md:grid-cols-[minmax(0,1fr)_22rem] md:grid-rows-1">
    <div className="bg-muted relative overflow-hidden contain-strict">
      {stage}
    </div>
    <aside className="border-border flex min-h-0 flex-col border-t md:border-s md:border-t-0">
      <div className="urahn-scroll flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-4 pb-[calc(1rem+env(safe-area-inset-bottom))]">
        {panel}
      </div>
      {foot ? (
        <div className="border-border border-t p-4 pb-[calc(1rem+env(safe-area-inset-bottom))]">
          {foot}
        </div>
      ) : null}
    </aside>
  </div>
);

/** Opens what a press on the poster picked, beside where it was. */
const openPick = (
  target: Element,
  controller: PopoverController<Pick>,
  at: ScreenPoint
): boolean => {
  const pick = pickAt(target, at);
  if (pick) {
    void controller.open({ anchor: at, payload: pick });
  }
  return pick !== null;
};

/**
 * State that belongs to one poster: it goes back to `initial` when `key`
 * (which poster) changes, also by Back or a link.
 */
const useKeyed = <T,>(key: string, initial: T): [T, (value: T) => void] => {
  const [kept, setKept] = useState<{ key: string; value: T } | null>(null);
  const value = kept?.key === key ? kept.value : initial;
  return [
    value,
    (next: T) => {
      setKept({ key, value: next });
    },
  ];
};

interface Shown {
  format?: Format;
  kind?: PosterKind;
  part?: PosterPart;
  id?: string;
  step?: PosterStep;
  plain?: boolean;
}

/**
 * Stems: a person whose descendants stand out, through sons and daughters
 * alike, everyone else pale. It belongs to the poster it was set on.
 */
const useMarked = (shownAs: string) => {
  const snapshot = useSnapshot();
  const [markId, setMarkId] = useKeyed<string | null>(shownAs, null);
  const marked = useMemo(
    () =>
      markId && snapshot.persons.has(markId)
        ? new Set([
            markId,
            ...descendantsOf(snapshot, markId, { biologicalOnly: true }).keys(),
          ])
        : null,
    [markId, snapshot]
  );
  return { markId: marked ? markId : null, marked, setMarkId };
};

/** The switches of who comes on, as one value that keeps while they do. */
const useIncludeOf = ({
  formerPartners,
  inLawAncestors,
  stepChildren,
  infants,
  unnamed,
}: PosterLook): Include =>
  useMemo(
    () => ({ formerPartners, infants, inLawAncestors, stepChildren, unnamed }),
    [formerPartners, infants, inLawAncestors, stepChildren, unnamed]
  );

const NO_CUT: readonly string[] = [];
const NO_GROUPS: PosterLayout["groups"] = [];

/** Said over the poster while branches are cut off it, with the way back. */
const CutNotice = ({
  cut,
  onClear,
}: {
  cut: readonly string[];
  onClear: () => void;
}) => {
  const { t } = useTranslation("poster");
  if (cut.length === 0) {
    return null;
  }
  return (
    <output data-slot="poster-notice">
      {t("cut.notice", { count: cut.length })}
      <Button data-variant="ghost" onClick={onClear}>
        <XIcon aria-hidden="true" />
        {t("cut.clear")}
      </Button>
    </output>
  );
};

/** Said over the poster while someone's descendants are marked. */
const MarkNotice = ({
  markId,
  onClear,
}: {
  markId: string | null;
  onClear: () => void;
}) => {
  const { t } = useTranslation("poster");
  const labels = useLabels();
  if (!markId) {
    return null;
  }
  return (
    <output data-slot="poster-notice">
      {t("mark.notice", { name: labels.person(markId) })}
      <Button data-variant="ghost" onClick={onClear}>
        <XIcon aria-hidden="true" />
        {t("mark.clear")}
      </Button>
    </output>
  );
};

/** A card's greeting, the season's while none is written; a poster has none. */
const useGreeting = (format: Format, written: string): string | null => {
  const season = useSeasonGreeting();
  if (format !== "card") {
    return null;
  }
  return written || season;
};

/** When the page was opened: the month a poster is made in. */
const OPENED = new Date();

/**
 * Under the title, like the colophon of a printed sheet: how many persons
 * the poster shows and the month it was made.
 */
const useSubtitle = (layout: PosterLayout | null): string => {
  const { t, i18n } = useTranslation("poster");
  if (!layout) {
    return "";
  }
  const made = new Intl.DateTimeFormat(i18n.language, {
    month: "long",
    year: "numeric",
  }).format(OPENED);
  return `${t("subtitle", { count: layout.shown })} · ${made}`;
};

/** What the layout is asked for; the same object as long as nothing changed. */
const usePosterOptions = (
  look: PosterLook,
  nameStyle: NameStyle,
  shown: {
    kind: PosterKind;
    part: PosterPart;
    plain: boolean;
    rootId: string;
    cut: readonly string[];
    reach: number | null;
  },
  { metrics, ready }: { metrics: FontMetrics; ready: boolean }
): PosterOptions | null => {
  const words = usePosterWords(metrics, nameStyle);
  const {
    arrangement,
    colouring,
    descent,
    families,
    generations,
    legend,
    period,
    umfeld,
    fanForm,
    livingYears,
    sheet,
    siblings,
    otherParents,
    treeForm,
    portraits,
  } = look;
  const include = useIncludeOf(look);
  const { kind, part, plain, rootId, cut, reach } = shown;
  // Only a turned fan is laid out for the side; other kinds just fit the sheet.
  const across = kind === "fan" && sideOf(kind, sheet) === "across";
  return useMemo(
    () =>
      rootId && ready
        ? {
            across,
            arrangement,
            colouring,
            cut,
            descent,
            families,
            generations,
            kind,
            legend,
            part,
            period,
            reach,
            umfeld,
            fanForm,
            include,
            livingYears,
            siblings,
            otherParents,
            treeForm,
            portraits,
            // Plain stems: no one's ancestors stand out.
            rootId: plain ? "" : rootId,
            words,
          }
        : null,
    [
      across,
      arrangement,
      colouring,
      cut,
      descent,
      families,
      generations,
      kind,
      legend,
      part,
      period,
      plain,
      reach,
      umfeld,
      fanForm,
      include,
      livingYears,
      ready,
      siblings,
      otherParents,
      treeForm,
      portraits,
      rootId,
      words,
    ]
  );
};

/**
 * "Gestalten": the family as a poster or a card. Four kinds (a tree, one
 * fan around a person, every stem as a fan, lives on a time axis), each
 * showing the ancestors, the descendants, both or everyone as far as it
 * can. Two steps: first the drawing fills the page and is designed on
 * itself and in the side panel; then paper, files and printing. A poster
 * gets advice from how large the names become, on one sheet or on A4 or A3
 * sheets with crop marks; a card is one A4 sheet folded to A5.
 */
const Designing = ({ rootId }: { rootId: string }) => {
  const { t } = useTranslation("poster");
  const { format, kind, part, step, plain } = usePosterRoute();
  const [look, changeLook] = usePosterLook();
  const { theme, font, grid } = look;
  // Another poster starts with its own title and the paper advised for it.
  const shownAs = `${kind}:${part}:${rootId}`;
  const [ownTitle, setOwnTitle] = useKeyed<string | null>(shownAs, null);
  const [paperId, setPaperId] = useKeyed(
    `${shownAs}:${look.generations}`,
    AUTO
  );
  const [output, setOutput] = useState<Output>("sheet");
  const pickPopover = useMemo(() => createPopoverController<Pick>(), []);
  const { markId, marked, setMarkId } = useMarked(shownAs);
  const [cut, setCut] = useKeyed<readonly string[]>(shownAs, NO_CUT);
  const [reach, setReach] = useKeyed<number | null>(shownAs, null);
  const svgRef = useRef<SVGSVGElement>(null);
  const sheetRef = useRef<SVGSVGElement>(null);
  const greeting = useGreeting(format, look.greeting);
  const card = useCardSetup(greeting, look);
  // No layout until the font is measured: names are fitted once, to the widths they print at.
  const measured = useFontMetrics(nameFontOf(font));
  const { metrics } = measured;
  const measure = useMemo(() => measureWith(metrics), [metrics]);
  const titleMetrics = useFontMetrics(POSTER_FONTS[font]).metrics;
  const titleMeasure = useMemo(() => measureWith(titleMetrics), [titleMetrics]);
  const nameStyle: NameStyle = look.shortNames ? "short" : "full";
  const options = usePosterOptions(
    look,
    nameStyle,
    { cut, kind, part, plain, reach, rootId },
    measured
  );
  const { layout, progress, stale } = usePosterLayout(options, metrics);
  const groups = useGroupHues(
    look,
    layout?.groups ?? NO_GROUPS,
    (own) => {
      changeLook({ own });
    },
    hueOrderOf(kind, part, look.colouring)
  );
  const defaultTitle = usePosterTitle(kind, part, rootId);
  const subtitle = useSubtitle(layout);
  const { fits, recommended, ready, tiles } = usePaper(
    layout,
    paperId,
    output,
    format,
    sideOf(kind, look.sheet)
  );
  const paperSummary = usePaperSummary(ready?.fit, card);
  const [section, setSection] = useState<PanelSection | null>(null);
  const fileTitle = useFileTitle(
    { kind, ownTitle, part, plain, reach, rootId },
    { card, output, ready, tiles }
  );

  const title = ownTitle ?? defaultTitle;
  const printing = step === "print";
  const bleed = bleedOf(output, card);
  const { hues, tone } = groups;
  const drawn = useMemo(
    () => ({
      bleed,
      card,
      laid: ready,
      printing,
      style: {
        bands: look.bands,
        boxStyle: look.boxStyle,
        bridges: look.bridges,
        credit: look.credit,
        font,
        frame: look.frame,
        grid,
        hues,
        marked,
        measure,
        nameStyle,
        subtitle,
        theme,
        ties: look.ties,
        title,
        titleMeasure,
        tone,
      } satisfies PosterStyle,
      tiles,
      wall: look.wall,
    }),
    [
      bleed,
      card,
      ready,
      printing,
      look.bands,
      look.boxStyle,
      look.bridges,
      look.credit,
      font,
      look.frame,
      grid,
      hues,
      marked,
      measure,
      nameStyle,
      subtitle,
      theme,
      look.ties,
      title,
      titleMeasure,
      tone,
      tiles,
      look.wall,
    ]
  );
  // What is drawn waits for its layout, and lets the panel answer first.
  const shown = useDeferredValue(useHeld(drawn, stale));
  const onPress = useCallback(
    (target: Element, at: ScreenPoint) => openPick(target, pickPopover, at),
    [pickPopover]
  );

  /** Kind, part, person and step live in the address. */
  const routeOf = (next: Shown): Route => {
    const nextKind = next.kind ?? kind;
    const nextFormat = next.format ?? format;
    return {
      ...(nextFormat === "card" ? { format: nextFormat } : {}),
      id: next.id ?? rootId,
      kind: nextKind,
      part: partFor(nextKind, next.part ?? part),
      plain: next.plain ?? (plain && next.id === undefined),
      // Without a step of its own, another kind or person keeps the step.
      step: Object.hasOwn(next, "step") ? next.step : step,
      view: "poster",
    };
  };
  /**
   * Another person, or the name register, is a step back can return from;
   * kind, part, format and "Format" opened change the entry in place, so
   * designing does not fill the history.
   */
  const show = (next: Shown) => {
    navigate(routeOf(next), {
      replace: next.id === undefined && next.step !== "register",
    });
  };
  const { style } = drawn;

  if (step === "register") {
    return (
      <RegisterPage
        laid={ready}
        posterHref={formatRoute(routeOf({ step: "print" }))}
        progress={progress}
        title={style.title}
      />
    );
  }

  const stage = (
    <Staged
      {...shown}
      drawing={`${format}:${kind}:${part}:${rootId}`}
      onPress={onPress}
      progress={progress}
      sheetRef={sheetRef}
      svgRef={svgRef}
    />
  );
  const printPanel = card ? (
    <CardPrintPanel
      card={card}
      fileTitle={fileTitle}
      laid={ready}
      onLook={changeLook}
      style={style}
      svgRef={svgRef}
    />
  ) : (
    <PrintPanel
      fit={ready?.fit}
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
      onWall={(next) => {
        changeLook({ wall: next });
      }}
      output={output}
      recommended={recommended}
      tiles={tiles}
      wall={look.wall}
    />
  );
  // "Format" is the print step (`/print` in the address): open, the poster
  // shows its sheets.
  const openSection = printing ? "paper" : section;
  const onOpen = (next: PanelSection | null) => {
    if (next === "paper") {
      show({ step: "print" });
      return;
    }
    setSection(next);
    if (printing) {
      show({ step: undefined });
    }
  };
  const panel = (
    <DesignPanel
      format={format}
      groups={groups}
      kind={kind}
      layout={ready ? layout : null}
      look={look}
      onLook={changeLook}
      onOpen={onOpen}
      onShow={show}
      onTitle={setOwnTitle}
      open={openSection}
      paper={printPanel}
      paperSummary={paperSummary}
      part={part}
      plain={plain}
      rootId={rootId}
      scope={{
        cut,
        laid: ready?.layout,
        look,
        onLook: changeLook,
        onReach: setReach,
        onRestore: (personId) => {
          setCut(cut.filter((id) => id !== personId));
        },
        reach,
      }}
      title={style.title}
    />
  );
  const body = (
    <Workspace
      foot={
        <ExportFoot
          background={POSTER_THEMES[theme].background}
          bleed={bleed}
          card={card}
          explains={printing}
          fit={ready?.fit}
          fileTitle={fileTitle}
          sheetRef={sheetRef}
          svgRef={svgRef}
          tiles={tiles}
          title={style.title}
        />
      }
      panel={panel}
      stage={
        <>
          {stage}
          {stale ? <Updating progress={progress} /> : null}
          <AloneNotice part={part} shown={ready?.layout.shown} />
          <CutNotice
            cut={cut}
            onClear={() => {
              setCut(NO_CUT);
            }}
          />
          <MarkNotice
            markId={markId}
            onClear={() => {
              setMarkId(null);
            }}
          />
        </>
      }
    />
  );

  return (
    <Page stack title={t("title")} variant="flush">
      {body}
      {printing ? null : (
        <PickPopover
          context={{
            groups,
            kind,
            legend: layout?.groups ?? [],
            hrefOf: (next) => formatRoute(routeOf(next)),
            markId,
            cut,
            onCut: (personId: string) => {
              setCut(
                cut.includes(personId)
                  ? cut.filter((id) => id !== personId)
                  : [...cut, personId]
              );
            },
            onMark: setMarkId,
            onTitle: setOwnTitle,
            ownTitle: ownTitle !== null,
            part,
            rootId: plain ? "" : rootId,
            title: style.title,
          }}
          controller={pickPopover}
        />
      )}
      {ready ? (
        <PrintOut
          bleed={bleed}
          card={card}
          fit={ready.fit}
          layout={ready.layout}
          style={style}
          tiles={tiles}
        />
      ) : null}
    </Page>
  );
};

/**
 * Without a kind in the address nothing is chosen yet: the start says what
 * can be made, and nothing is laid out for it.
 */
export const PosterView = () => {
  const { t } = useTranslation("poster");
  const route = useRoute();
  const rootId = useRootId();
  if (!rootId) {
    return (
      <Page title={t("title")}>
        <NoOne />
      </Page>
    );
  }
  if (route.view === "poster" && !(route.kind || route.step)) {
    return (
      <Page title={t("title")}>
        <PosterStart rootId={rootId} />
      </Page>
    );
  }
  return <Designing rootId={rootId} />;
};
