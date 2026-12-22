import { Button } from "@ui-sdk/react/button";
import { createPopoverController } from "@ui-sdk/react/popover";
import {
  Progress,
  ProgressIndicator,
  ProgressTrack,
} from "@ui-sdk/react/progress";
import { toast } from "@ui-sdk/react/toast";
import { descendantsOf, META_KEYS } from "@urahn/core";
import type { NameStyle } from "@urahn/core";
import { FrameIcon, LoaderCircleIcon, PrinterIcon } from "lucide-react";
import {
  memo,
  startTransition,
  useCallback,
  useDeferredValue,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type { ReactNode, RefObject } from "react";

import { createCanvasController } from "../../components/canvas/canvas";
import type {
  CanvasController,
  ScreenPoint,
} from "../../components/canvas/canvas";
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
import { reportError } from "../../lib/error-reports";
import { useLabels } from "../../lib/labels";
import { run } from "../../lib/run";
import { projectName, useApp, useSnapshot } from "../../state/app";
import { sameState } from "../../state/draft-steps";
import { formatRoute, navigate, useRoute } from "../../state/router";
import type { PosterStep, Route } from "../../state/router";
import { nameFontOf, PosterArt, POSTER_FONTS, POSTER_THEMES } from "./art";
import type { PosterStyle } from "./art";
import { artWordsData } from "./art-words";
import { coverOnly } from "./back-parts";
import type { FoldBack } from "./back-parts";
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
import type { GroupHues } from "./colour-choice";
import { entryWidth } from "./colours";
import { CreaseLines } from "./crease-art";
import { firstReach, reachNow } from "./cut";
import { DesignBar } from "./design-bar";
import { DesignPanel, PANEL_SECTIONS } from "./design-panel";
import type { PanelSection } from "./design-panel";
import { designFrom, useDesignPlace, useSubjectOf } from "./designs";
import { canDrawApart, releaseDrawer } from "./draw/client";
import { DrawnSheet, NO_PICKS } from "./draw/drawn-sheet";
import { pickOnSheet } from "./draw/pick";
import type { SheetData } from "./draw/protocol";
import type { PickArea } from "./draw/scene";
import { drawingOfSvg } from "./export";
import type { PosterDrawing, PosterPage } from "./export";
import type { KinScope, LeaveWay } from "./families-choice";
import { areasOnPage, namedOn, nameHeightOf, placesIn } from "./find";
import type { TextMeasure } from "./fold";
import { FoldBackArt } from "./fold-back";
import { coverBox } from "./fold-cover";
import { fontFilesFor } from "./fonts";
import {
  ClearMark,
  FindButton,
  FindDialog,
  FoundFrame,
  FoundNotice,
} from "./found";
import type { Found } from "./found";
import {
  keptPerson,
  keptPoster,
  personChosen,
  useKept,
  withoutPerson,
  withPerson,
  withPoster,
  posterKey,
} from "./kept";
import type { Kept, LastPoster } from "./kept";
import { useGone } from "./kin";
import {
  drawnIn,
  hueOrderOf,
  layoutPoster,
  POSTER_PARTS,
  treeBefore,
} from "./layout";
import type {
  PosterKind,
  PosterLayout,
  PosterOptions,
  PosterPart,
} from "./layout";
import {
  cancelLayout,
  layoutInWorker,
  releaseLayoutWorker,
} from "./layout-client";
import {
  DEFAULT_LOOK,
  drawsPartners,
  isPosterStart,
  reachOffered,
  sideOf,
  usePosterLook,
  usePosterRoute,
  colouringKeyOf,
  useWall,
} from "./look";
import type { Format, PosterLook } from "./look";
import { measureWith } from "./metrics";
import type { FontMetrics } from "./metrics";
import {
  fitPapers,
  PAPERS,
  planTiles,
  READABLE,
  recommendedPaper,
  withBleed,
} from "./paper";
import type { Output, PaperFit, SheetSide, TilePlan } from "./paper";
import { paperName } from "./paper-name";
import { pickAt } from "./pick";
import type { Pick } from "./pick";
import { PickPopover } from "./pick-popover";
import { PlanPanel } from "./plan-panel";
import type { PlanSide } from "./plan-panel";
import {
  bleedOf,
  CardPrintPanel,
  ExportFoot,
  onePage,
  useSaving,
  PrintPanel,
  usePaperSummary,
} from "./print-step";
import { drawingHeight, footLegend, frameOf } from "./register";
import { useRegister, RegisterDocument } from "./register-page";
import {
  anyDiffers,
  lookDiffers,
  lookKeysOf,
  lookOf,
  startsAs,
} from "./resets";
import { PosterStart } from "./start";
import { PosterTiles, TileGrid } from "./tiles";
import { stretchTimeline } from "./timeline";
import { FoldedPlan } from "./unfold-view";
import { useFontMetrics } from "./use-metrics";
import {
  NO_GROUPS,
  useArtWords,
  useIncludeOf,
  usePosterOptions,
  useWordsData,
} from "./use-options";
import {
  useBacks,
  usePlan,
  usePlanBack,
  usePlanLook,
  useTextMeasure,
} from "./use-plan";
import { Veil } from "./veil";
import { OnTheWall, wallScene } from "./wall";

const AUTO = "auto";
const MAX_ZOOM = 40;
const FIT_MAX_ZOOM = 4;
const PERCENT = 100;
/** Of the wait for a large poster, laying it out is about this share. */
const LAID_SHARE = 0.85;
/** So high, in pixels, a name found on the poster is shown. */
const READ_AT = 15;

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
  const who = useSubjectOf()(part, rootId, ownTitle);
  const paperOf = (shown: PaperFit): string =>
    shown.paper.id === READABLE
      ? t("sheetSize", {
          height: Math.round(shown.height / 10),
          width: Math.round(shown.width / 10),
        })
      : paperName(shown, t);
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
  const reaches = reachOffered(kind, part, plain);
  return [
    card ? t("file.card") : null,
    ready?.fit.panels ? t("format.plan") : null,
    t(`kind.${kind}`),
    who,
    reaches && reach !== null ? t("file.reach", { count: reach }) : null,
    !card && ready ? sheetOf(ready.fit) : null,
  ]
    .filter((piece) => piece !== null)
    .join(" – ");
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
  /** A layout runs in the worker: a change meanwhile waits a moment. */
  const laying = useRef(false);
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
      laying.current = true;
      void run(async () => {
        const layout = await inWorker();
        if (layout) {
          laying.current = false;
          // Drawing thousands of shapes takes a moment more.
          setProgress(LAID_SHARE);
          startTransition(() => {
            setDone({ layout, options, snapshot });
          });
        }
      });
    };
    // A change starts at once; one that comes while a layout runs waits
    // for the hand to rest, so a row of presses starts one layout.
    const timer = setTimeout(begin, laying.current ? SETTLE_MS : 0);
    return () => {
      clearTimeout(timer);
      cancelLayout();
    };
  }, [snapshot, options, heavy, wordsData]);
  useEffect(
    () => () => {
      releaseLayoutWorker();
      releaseDrawer();
    },
    []
  );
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

/**
 * What the page draws of `value`: it waits for its layout and lets the
 * panel answer first. `pending` while that is still the poster from before
 * the last change, which is then not the one to save.
 */
const useShown = <T,>(value: T, stale: boolean) => {
  const shown = useDeferredValue(useHeld(value, stale));
  return { pending: stale || shown !== value, shown };
};

/**
 * Whether the note that a changed poster is being made stands, and its
 * bar: until the changed poster stands, while it is laid out, while the
 * page takes it up, and while the worker paints it. A large one keeps its
 * bar meanwhile, at the share its layout ended with.
 */
const makingNote = ({
  stale,
  pending,
  drawing,
  shown,
  options,
  progress,
}: {
  stale: boolean;
  pending: boolean;
  drawing: boolean;
  /** A poster stands to say it over; before, the page waits as a whole. */
  shown: boolean;
  options: PosterOptions | null;
  progress: number | null;
}): { progress: number | null } | null => {
  if (!(shown && (stale || pending || drawing))) {
    return null;
  }
  const heavy = options !== null && isHeavy(options);
  return { progress: stale || !heavy ? progress : LAID_SHARE };
};

const NO_ACTIONS = (): [] => [];

/** The widths of the letters of a poster's two faces. */
interface Faces {
  names: FontMetrics;
  title: FontMetrics;
}

/** A sheet drawn by the worker, and where the page finds it. */
interface Apart {
  sheet: SheetData;
  drawingRef: RefObject<(() => PosterDrawing) | null>;
  onBroken: (error: unknown) => void;
  onBusy: (busy: boolean) => void;
}

/**
 * What the worker draws `laid` from; `null` where the browser cannot draw
 * apart, which leaves the drawing to the page.
 */
const useSheetData = (
  laid: { fit: PaperFit; layout: PosterLayout } | null,
  style: PosterStyle,
  faces: Faces,
  bleed: number,
  greeting: string | null,
  back: FoldBack | null
): SheetData | null => {
  const layout = laid?.layout ?? null;
  const { words, nameStyle, font } = style;
  // The words of every person: not gathered again for a colour or a title.
  const wordsData = useMemo(
    () => (layout ? artWordsData(words, layout, nameStyle) : null),
    [words, layout, nameStyle]
  );
  const fonts = useMemo(
    () => fontFilesFor(`${POSTER_FONTS[font]},${nameFontOf(font)}`),
    [font]
  );
  return useMemo(() => {
    if (!(laid && wordsData && canDrawApart())) {
      return null;
    }
    const { fit } = laid;
    const {
      measure: _measure,
      titleMeasure: _title,
      words: _words,
      ...plain
    } = style;
    return {
      back: back && fit.panels ? { back, panels: fit.panels } : null,
      bleed,
      card: greeting === null ? null : { fit, greeting },
      fonts,
      height: fit.height,
      layout: laid.layout,
      scale: fit.scale,
      style: {
        ...plain,
        metrics: faces.names,
        titleMetrics: faces.title,
        words: wordsData,
      },
      width: fit.width,
    };
  }, [laid, style, faces, bleed, greeting, back, wordsData, fonts]);
};

/**
 * The places where the person found stands on the sheet, and the one the
 * view is led to: once for each search and each "next", not again when the
 * poster is drawn anew.
 */
const useFoundPlace = ({
  found,
  laid,
  picks,
  offset,
  controller,
  onPlaces,
  ledToRef,
}: {
  found: Found | null;
  laid: { fit: PaperFit; layout: PosterLayout };
  picks: readonly PickArea[];
  /** Where the sheet lies in the canvas (on the wall). */
  offset: { x: number; y: number } | null;
  controller: CanvasController;
  onPlaces: (count: number) => void;
  /** The search the view was led to last. */
  ledToRef: RefObject<Found | null>;
}) => {
  const { fit, layout } = laid;
  const personId = found?.personId;
  const places = useMemo(
    () => (personId === undefined ? [] : placesIn(picks, personId)),
    [picks, personId]
  );
  const place = found ? places[found.at % places.length] : undefined;
  useEffect(() => {
    onPlaces(places.length);
  }, [onPlaces, places]);
  useEffect(() => {
    if (!(found && place) || ledToRef.current === found) {
      return;
    }
    ledToRef.current = found;
    const { x, y } = offset ?? { x: 0, y: 0 };
    const { box } = place;
    controller.show(
      {
        bottom: box.bottom + y,
        left: box.left + x,
        right: box.right + x,
        top: box.top + y,
      },
      READ_AT / Math.max(nameHeightOf(layout, found.personId) * fit.scale, 0.1)
    );
  }, [found, place, offset, controller, layout, fit.scale, ledToRef]);
  return place;
};

/** The poster or card on its paper, on a surface that pans and zooms. */
const Preview = ({
  art,
  width,
  height,
  title,
  svgRef,
  drawing,
  onPick,
  wall = false,
  apart = null,
  overlay,
  veiled = null,
  found,
  laid,
  onPlaces,
  ledToRef,
  paper,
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
   * What a press on the poster that was not a drag, or a right click,
   * picked, and where it was on screen.
   */
  onPick?: (pick: Pick, at: ScreenPoint) => void;
  /** The poster framed on a wall, to see how big it is. */
  wall?: boolean;
  /**
   * A poster painted by the worker is not drawn by the page: `art` is then not drawn
   * here.
   */
  apart?: Apart | null;
  /** Lies over the sheet, in its millimetres, and is not part of a saved file. */
  overlay?: ReactNode;
  /** Whom the poster shows as if they were gone, painted by the worker. */
  veiled?: ReadonlySet<string> | null;
  /** Whom the search led to: framed, and brought into view. */
  found: Found | null;
  laid: { fit: PaperFit; layout: PosterLayout };
  /** Told at how many places the person found stands. */
  onPlaces: (count: number) => void;
  /** Kept outside: a folded plan takes this view away and brings it back. */
  ledToRef: RefObject<Found | null>;
  /** The paper's colour. */
  paper: string;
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
  const [picks, setPicks] = useState(NO_PICKS);
  const drawnApart = apart !== null;
  const foundId = found?.personId;
  // A sheet drawn apart sends its shapes; of one the page draws itself only
  // those of the person looked for are read.
  const drawnHere = drawnApart ? null : art;
  useLayoutEffect(() => {
    if (drawnHere && svgRef.current) {
      setPicks(
        foundId === undefined ? NO_PICKS : areasOnPage(svgRef.current, foundId)
      );
    }
  }, [drawnHere, foundId, svgRef]);
  const place = useFoundPlace({
    controller,
    found,
    laid,
    ledToRef,
    offset: scene,
    onPlaces,
    picks,
  });
  const frame = place ? <FoundFrame colour={paper} place={place} /> : null;
  const onPress = useMemo(
    () =>
      onPick
        ? (target: Element, at: ScreenPoint): boolean => {
            const pick = drawnApart
              ? pickOnSheet(target, at, picks, width)
              : pickAt(target, at);
            if (pick) {
              onPick(pick, at);
            }
            return pick !== null;
          }
        : undefined,
    [onPick, drawnApart, picks, width]
  );
  const className = scene ? "block max-w-none" : "block max-w-none shadow-lg";
  const sheet = apart ? (
    <DrawnSheet
      {...apart}
      background={paper}
      className={className}
      label={label}
      onPicks={setPicks}
    >
      {overlay || frame ? (
        <svg
          aria-hidden="true"
          className="absolute inset-0 size-full overflow-visible [--canvas-zoom:inherit]"
          viewBox={`0 0 ${width} ${height}`}
        >
          {overlay}
          {frame}
        </svg>
      ) : null}
      {veiled ? (
        <Veil
          colour={paper}
          height={height}
          personIds={veiled}
          picks={picks}
          width={width}
        />
      ) : null}
    </DrawnSheet>
  ) : (
    <svg
      aria-label={label}
      className={`${className} [--canvas-zoom:inherit]`}
      ref={svgRef}
      role="img"
      style={{ height, width }}
      viewBox={`0 0 ${width} ${height}`}
    >
      {art}
      <g className="[--canvas-zoom:inherit]" data-export="skip">
        {overlay}
        {frame}
      </g>
    </svg>
  );
  return (
    <Canvas
      bounds={bounds}
      controller={controller}
      description={onPick ? t("pick.previewHint") : t("previewHint")}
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

const NEXT_PAGE = { breakBefore: "page" } as const;

/** What the printer gets: the whole sheet, or the sheets to glue. */
const PrintOut = ({
  backs,
  bleed,
  fit,
  layout,
  style,
  tiles,
  card,
}: {
  /** A folded plan's back, on a page of its own; with several covers the front comes again before each. */
  backs: readonly FoldBack[];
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
  const sheet = {
    height: `${height}mm`,
    style: { display: "block" },
    viewBox: `${-bleed} ${-bleed} ${width} ${height}`,
    width: `${width}mm`,
  };
  const front = (
    <PosterArt
      bleed={bleed}
      height={fit.height}
      layout={layout}
      scale={fit.scale}
      style={style}
      width={fit.width}
    />
  );
  const { panels } = fit;
  const pages =
    panels && backs.length > 0
      ? backs.flatMap((back) => [
          front,
          <FoldBackArt
            back={back}
            bleed={bleed}
            height={fit.height}
            key="back"
            panels={panels}
            style={style}
            width={fit.width}
          />,
        ])
      : [front];
  return (
    <PrintSheet page={`${width}mm ${height}mm`}>
      {pages.map((page, index) => (
        <svg
          {...sheet}
          // Pages are told apart by their place alone.
          // oxlint-disable-next-line react/no-array-index-key
          key={index}
          style={{ ...sheet.style, ...(index > 0 ? NEXT_PAGE : {}) }}
        >
          {page}
        </svg>
      ))}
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
  const frame = frameOf(layout, fit.width, fit.height);
  const timeline = stretchTimeline(layout.timeline, frame.room / fit.scale);
  return {
    ...layout,
    height: timeline.height + (layout.foot ?? 0),
    timeline,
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
  livingYears,
  posterHref,
  progress,
  title,
}: {
  laid: { fit: PaperFit; layout: PosterLayout } | null;
  livingYears: boolean;
  posterHref: string;
  progress: number | null;
  title: string;
}) => {
  const { t } = useTranslation("poster");
  const letters = useRegister(laid?.layout ?? null, laid?.fit, livingYears);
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
        ? fitPapers(
            layout.width,
            drawingHeight(layout),
            layout.nameSizes,
            side,
            footLegend(layout).map(entryWidth)
          )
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
  onPick,
  tiles,
  style,
  faces,
  drawnRef,
  onBusy,
  backs,
  side,
  backsRef,
  frontRef,
  found,
  ...preview
}: {
  /** Whom the search led to. */
  found: Found | null;
  onPlaces: (count: number) => void;
  /** A folded plan's back, once for each cover; else none. */
  backs: readonly FoldBack[];
  /** How a folded plan is looked at; anything else shows its front. */
  side: PlanSide;
  /** The backs, the first one whole and of the others the covers, drawn out of sight for the PDF, and the front while it is not shown itself. */
  backsRef: RefObject<HTMLDivElement | null>;
  frontRef: RefObject<SVGSVGElement | null>;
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
  onPick: (pick: Pick, at: ScreenPoint) => void;
  style: PosterStyle;
  /** The widths of the letters `style` measures with, as data. */
  faces: Faces;
  /** Where the export finds the drawing of a poster drawn apart. */
  drawnRef: RefObject<(() => PosterDrawing) | null>;
  /** Told while the poster shown is not yet the one asked for. */
  onBusy: (busy: boolean) => void;
  svgRef: RefObject<SVGSVGElement | null>;
  tiles: TilePlan | null;
  /** Whom a choice pointed at would take off the poster. */
  veiled: ReadonlySet<string> | null;
}) => {
  const { t } = useTranslation("poster");
  const { fit, layout } = laid;
  const [back = null] = backs;
  const turned = side === "back";
  const [broken, setBroken] = useState(false);
  const onBroken = useCallback((error: unknown) => {
    // The page draws the poster itself from here on; said, so it is mended.
    reportError(error, "recovered");
    // A worker that failed is not asked again: the next poster gets a new one.
    releaseDrawer();
    setBroken(true);
  }, []);
  const sheet = useSheetData(
    broken ? null : laid,
    style,
    faces,
    bleed,
    card?.greeting ?? null,
    turned ? back : null
  );
  const apart = useMemo(
    () => (sheet ? { drawingRef: drawnRef, onBroken, onBusy, sheet } : null),
    [sheet, onBroken, onBusy, drawnRef]
  );
  // The same as long as that side of a folded plan would look the same.
  const frontShows = useMemo(() => ({ laid, style }), [laid, style]);
  const backShows = useMemo(() => ({ back, fit, style }), [back, fit, style]);
  // One back is drawn whole; of the others only the covers differ.
  const reversed = useMemo(
    () => backs.map((each, index) => (index === 0 ? each : coverOnly(each))),
    [backs]
  );
  const ledToRef = useRef<Found>(null);
  const shown = {
    ...preview,
    found: turned ? null : found,
    height: fit.height,
    laid,
    ledToRef,
    onPick: printing || turned ? undefined : onPick,
    paper: POSTER_THEMES[style.theme].background,
    title: style.title,
    width: fit.width,
  };
  if (card) {
    return (
      <>
        <Preview
          {...shown}
          apart={apart}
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
  const front = (
    <PosterArt
      bleed={bleed}
      height={fit.height}
      layout={layout}
      scale={fit.scale}
      style={style}
      width={fit.width}
    />
  );
  const { panels } = fit;
  if (panels) {
    const reverses = reversed.map((each, index) => (
      <FoldBackArt
        back={each}
        bleed={bleed}
        height={fit.height}
        // Two plans can be for the same person: the place makes the key.
        // oxlint-disable-next-line react/no-array-index-key
        key={index}
        panels={panels}
        style={style}
        width={fit.width}
      />
    ));
    const viewBox = `0 0 ${fit.width} ${fit.height}`;
    return (
      <>
        {side === "folded" ? (
          <FoldedPlan
            back={backShows}
            backsRef={backsRef}
            front={frontShows}
            frontRef={frontRef}
            ground={POSTER_THEMES[style.theme].background}
            height={fit.height}
            key={fit.paper.id}
            label={t("plan.unfold.preview", { title: style.title })}
            panels={panels}
            width={fit.width}
          />
        ) : (
          <Preview
            {...shown}
            apart={apart}
            art={turned ? reverses[0] : front}
            overlay={
              <CreaseLines
                height={fit.height}
                panels={panels}
                width={fit.width}
              />
            }
          />
        )}
        <div hidden>
          <div ref={backsRef}>
            {reverses.map((reverse) => (
              <svg key={reverse.key} viewBox={viewBox}>
                {reverse}
              </svg>
            ))}
          </div>
          {side === "front" ? null : (
            <svg ref={frontRef} viewBox={viewBox}>
              {front}
            </svg>
          )}
        </div>
      </>
    );
  }
  return (
    <Preview
      {...shown}
      wall={printing && wall}
      apart={apart}
      art={front}
      overlay={printing && tiles ? <TileGrid plan={tiles} /> : null}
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
  <div
    data-slot="poster-workspace"
    className="grid h-full min-h-0 grid-cols-[minmax(0,1fr)] grid-rows-[minmax(0,1fr)_minmax(0,1.2fr)] md:grid-cols-[minmax(0,1fr)_22rem] md:grid-rows-1"
  >
    <div className="bg-muted relative overflow-hidden contain-strict">
      {stage}
    </div>
    <aside
      data-beside=""
      className="border-border flex min-h-0 flex-col border-t md:border-s md:border-t-0"
    >
      <div className="urahn-scroll flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-4 pb-[calc(1rem+env(safe-area-inset-bottom))]">
        {panel}
      </div>
      {foot ? (
        <div
          className="border-border border-t p-4 pb-[calc(1rem+env(safe-area-inset-bottom))]"
          data-slot="panel-foot"
        >
          {foot}
        </div>
      ) : null}
    </aside>
  </div>
);

type KeptChange = (before: Kept) => Kept;
type ChangeKept = (change: KeptChange) => void;

const unchanged: KeptChange = (kept) => kept;

/**
 * How far a poster reaches from its person. Stems draw everyone: in a
 * large family the first poster holds to the relatives a sheet can carry
 * (`comfortableReach`), and "Wer aufs Poster kommt" widens it.
 * `startedAt` is that first reach while the poster still has it. A degree
 * chosen holds for every kind that can be held to one.
 */
const useReach = (
  rootId: string,
  kept: Kept,
  changeKept: ChangeKept
): {
  reach: number | null;
  setReach: (reach: number | null) => void;
  startedAt: number | null;
} => {
  const { kind, part, plain } = usePosterRoute();
  const snapshot = useSnapshot();
  const first = useMemo(
    () => (plain ? null : firstReach(snapshot, kind, rootId)),
    [kind, plain, snapshot, rootId]
  );
  const chosen = keptPerson(kept, rootId).reach;
  const setReach = (reach: number | null) => {
    changeKept((before) =>
      withPerson(before, rootId, { ...keptPerson(before, rootId), reach })
    );
  };
  return {
    ...reachNow(chosen, first, reachOffered(kind, part, plain)),
    setReach,
  };
};

/** The families of a poster: who is left out, and how that changes. */
const useKin = (
  rootId: string,
  kept: Kept,
  changeKept: ChangeKept,
  reach: number | null,
  look: PosterLook
): KinScope => {
  const { kind, part } = usePosterRoute();
  const { left } = keptPerson(kept, rootId);
  const { families, gone } = useGone(rootId, left);
  const snapshot = useSnapshot();
  const everyone = part === "everyone";
  const include = useIncludeOf(look);
  const there = useMemo(
    () =>
      treeBefore(snapshot, { part, reach, rootId }, include).reached.snapshot,
    [include, part, reach, rootId, snapshot]
  );
  return useMemo(
    (): KinScope => ({
      families,
      left,
      onLeft: (next) => {
        changeKept((before) =>
          withPerson(before, rootId, {
            ...keptPerson(before, rootId),
            left: next,
          })
        );
      },
      everyone,
      gone,
      there,
      children: part !== "ancestors",
      partners: drawsPartners(kind, part),
      rootId,
    }),
    [changeKept, everyone, families, gone, kind, left, part, rootId, there]
  );
};

/** Says that something changed the poster, with the way back. */
const sayChanged = (
  title: string,
  description: string | undefined,
  undoLabel: string,
  onUndo: () => void
): void => {
  toast.success(title, {
    action: { label: undoLabel, onAction: onUndo },
    description,
  });
};

/** Everything chosen for a poster, to go back to. */
interface Chosen {
  look: PosterLook;
  kept: Kept;
}

/**
 * The ways back to how a poster starts: one for each section of the panel
 * where something in it differs, and one for everything.
 */
const useResets = (
  { look, kept }: Chosen,
  changeLook: (change: Partial<PosterLook>) => void,
  changeKept: ChangeKept,
  shown: { rootId: string; shownAs: string; groups: GroupHues }
): {
  resets: Partial<Record<PanelSection, () => void>>;
  resetAll: (() => void) | null;
} => {
  const { t } = useTranslation("poster");
  const { format, kind, part } = usePosterRoute();
  const { rootId, shownAs, groups } = shown;
  const person = keptPerson(kept, rootId);
  const { mark, paper, recipients, title } = keptPoster(kept, shownAs);
  /** The dedications stand under "Format", but only of a folded plan. */
  const dedicated = format === "plan" && recipients !== undefined;
  /** `before` is what the reset changes; "undo" puts back only that. */
  const said =
    (
      reset: Partial<PosterLook>,
      forget: KeptChange,
      before: Partial<PosterLook>,
      restore: KeptChange
    ) =>
    () => {
      changeLook(reset);
      changeKept(forget);
      sayChanged(t("reset.done"), undefined, t("common:actions.undo"), () => {
        changeLook(before);
        changeKept(restore);
      });
    };
  const chosenFor = personChosen(person);
  const poster =
    (change: Parameters<typeof withPoster>[2]): KeptChange =>
    (now) =>
      withPoster(now, shownAs, change);
  const forgetPerson: KeptChange = (now) => withoutPerson(now, rootId);
  const restorePerson: KeptChange = (now) => withPerson(now, rootId, person);
  /** What a section holds besides the look: whether it differs, both ways. */
  const beside: Partial<
    Record<PanelSection, [boolean, forget: KeptChange, restore: KeptChange]>
  > = {
    paper: [
      paper !== undefined || dedicated,
      poster({ paper: null, ...(dedicated ? { recipients: null } : {}) }),
      poster({
        paper: paper ?? null,
        ...(dedicated ? { recipients } : {}),
      }),
    ],
    scope: [chosenFor, forgetPerson, restorePerson],
    text: [
      title !== undefined,
      poster({ title: null }),
      poster({ title: title ?? null }),
    ],
  };
  const resets: Partial<Record<PanelSection, () => void>> = {};
  const keysOf = lookKeysOf(kind, part, format);
  for (const section of PANEL_SECTIONS) {
    const keys = keysOf[section];
    const [differs, forget, restore] = beside[section] ?? [
      false,
      unchanged,
      unchanged,
    ];
    const recoloured = section === "colours" && groups.changed;
    if (differs || recoloured || lookDiffers(look, keys)) {
      resets[section] = said(
        { ...startsAs(keys), ...(recoloured ? { own: groups.others } : {}) },
        forget,
        lookOf(look, recoloured ? [...keys, "own"] : keys),
        restore
      );
    }
  }
  const chosen =
    chosenFor ||
    [mark, paper, recipients, title].some((value) => value !== undefined);
  return {
    resetAll:
      chosen || anyDiffers(look)
        ? said(
            DEFAULT_LOOK,
            (now) =>
              poster({
                mark: null,
                paper: null,
                recipients: null,
                title: null,
              })(forgetPerson(now)),
            look,
            (now) =>
              poster({
                mark: mark ?? null,
                paper: paper ?? null,
                recipients: recipients ?? null,
                title: title ?? null,
              })(restorePerson(now))
          )
        : null,
    resets,
  };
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
 * alike, everyone else pale.
 */
const useMarked = (markId: string | null) => {
  const snapshot = useSnapshot();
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
  return { markId: marked ? markId : null, marked };
};

/** What is kept for this one poster: its title, its paper, whom it marks and whom it is for. */
const useOwn = (kept: Kept, changeKept: ChangeKept, shownAs: string) => {
  const {
    mark = null,
    paper = AUTO,
    recipients = "",
    title = null,
  } = keptPoster(kept, shownAs);
  return {
    ...useMarked(mark),
    changePoster: (change: Parameters<typeof withPoster>[2]) => {
      changeKept((before) => withPoster(before, shownAs, change));
    },
    ownTitle: title,
    paperId: paper,
    recipients,
  };
};

/**
 * Said over the first poster of a large family, which holds to the close
 * relatives: why so few, and the way to everyone.
 */
const ReachNotice = ({
  reach,
  onAll,
}: {
  /** The reach the poster began with, while it still has it. */
  reach: number | null;
  onAll: () => void;
}) => {
  const { t } = useTranslation("poster");
  if (reach === null) {
    return null;
  }
  return (
    <output data-slot="poster-notice">
      {t("reach.first", { reach: t("file.reach", { count: reach }) })}
      <Button data-variant="ghost" onClick={onAll}>
        {t("reach.all")}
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
      <ClearMark onClear={onClear} />
    </output>
  );
};

const NO_ONE: ReadonlySet<string> = new Set();
/** A poster of no one, until its options are there. */
const ABOUT_NO_ONE = { gone: NO_ONE, rootId: "" };

/** Remembers the poster on screen, for the start of "Gestalten" to lead back. */
const useLastPoster = (
  changeKept: ChangeKept,
  { design, format, id, kind, part, plain }: LastPoster
): void => {
  useEffect(() => {
    changeKept((before) => ({
      ...before,
      last: { design, format, id, kind, part, plain },
    }));
  }, [changeKept, design, format, id, kind, part, plain]);
};

/**
 * Everything chosen for the poster on screen, kept on this device: with the
 * design it was opened from, else with the project's other posters. Whom it
 * leaves out holds for every poster of the person, title and paper for this
 * one. `now` is all of it as a design to keep.
 */
const useChoices = (rootId: string) => {
  const { format, kind, part, plain } = usePosterRoute();
  const place = useDesignPlace(rootId);
  const { opened } = place;
  const [look, changeLook] = usePosterLook(place.look);
  const [kept, changeKept] = useKept(place.kept);
  const [, changeFree] = useKept(place.free);
  useLastPoster(changeFree, {
    design: opened?.id,
    format,
    id: rootId,
    kind,
    part,
    plain,
  });
  const reached = useReach(rootId, kept, changeKept);
  // Only stems begin at a reach the size of the tree decides.
  const begins =
    kind === "stems" && reachOffered(kind, part, plain)
      ? reached.reach
      : undefined;
  const now = useMemo(
    () =>
      designFrom(
        { format, kind, part, personId: rootId, plain },
        look,
        kept,
        begins
      ),
    [format, kind, part, rootId, plain, look, kept, begins]
  );
  const changed = opened !== null && !sameState(now, opened.design);
  // What is tried out on a design is kept beside it until it is taken over.
  useEffect(() => {
    opened?.leave(changed ? now : null);
  }, [opened, changed, now]);
  return {
    changed,
    changeKept,
    changeLook,
    kept,
    look,
    /** What the open design is called. */
    named: opened?.name,
    now,
    opened,
    ...reached,
  };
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

/** How names are written on a poster. */
const nameStyleOf = ({ shortNames }: PosterLook): NameStyle =>
  shortNames ? "short" : "full";

/**
 * The sheet the poster is on: the paper that suits it, or for a plan to fold
 * the panels that do, with what its back carries.
 */
const useSheet = ({
  format,
  kind,
  layout,
  look,
  options,
  output,
  paperId,
  recipients,
  text,
}: {
  format: Format;
  kind: PosterKind;
  layout: PosterLayout | null;
  look: PosterLook;
  options: PosterOptions | null;
  output: Output;
  paperId: string;
  /** Who the plans are for, one a line. */
  recipients: string;
  text: TextMeasure;
}) => {
  const asPlan = format === "plan";
  const plan = usePlan(
    asPlan ? layout : null,
    options,
    useSnapshot(),
    look,
    paperId,
    text
  );
  const paper = usePaper(
    asPlan ? null : layout,
    paperId,
    output,
    format,
    sideOf(kind, look.sheet)
  );
  const { back, counts } = usePlanBack(
    useRegister(plan.ready?.layout ?? null, plan.ready?.fit, look.livingYears),
    plan.ready?.fit,
    options ?? ABOUT_NO_ONE,
    look,
    text
  );
  return {
    ...paper,
    backs: useBacks(back, recipients),
    counts,
    plan,
    ready: asPlan ? plan.ready : paper.ready,
  };
};

/**
 * How a folded plan is looked at, and what files are made of.
 * Designing is done on the front; the rest is looked at under "Format".
 */
const useTurned = (
  ready: { fit: PaperFit } | null,
  {
    bleed,
    blank,
    printing,
    sheetRef,
    shown,
  }: {
    bleed: number;
    /** Nothing is printed on the back. */
    blank: boolean;
    printing: boolean;
    /** A folded card's whole sheet, where there is one. */
    sheetRef: RefObject<SVGSVGElement | null>;
    shown: () => PosterDrawing | null;
  }
) => {
  const fit = ready?.fit;
  const backsRef = useRef<HTMLDivElement>(null);
  const frontRef = useRef<SVGSVGElement>(null);
  const [chosen, setChosen] = useState<PlanSide>("front");
  const planSide = blank && chosen === "back" ? "front" : chosen;
  const side = fit?.panels && printing ? planSide : "front";
  const frontOf = () =>
    side !== "front" && frontRef.current
      ? drawingOfSvg(frontRef.current)
      : shown();
  return {
    backsRef,
    /** What a picture is made of: the side shown, and of a folded plan its front. */
    drawingOf: () => (side === "folded" ? frontOf() : shown()),
    /** The front, whichever side is looked at. */
    frontOf,
    frontRef,
    /** The pages of the PDF: a folded card's sheet, or the front, and a plan's back after it: once for each cover, which lies over the first back. */
    pagesOf: (): PosterPage[] => {
      if (sheetRef.current) {
        return onePage(drawingOfSvg(sheetRef.current));
      }
      const [front] = onePage(frontOf());
      const [whole, ...covers] = [
        ...(backsRef.current?.querySelectorAll("svg") ?? []),
      ].map((svg) => ({ drawing: drawingOfSvg(svg) }));
      if (!front) {
        return [];
      }
      if (!(whole && fit?.panels)) {
        return [front];
      }
      const part = coverBox(fit.panels, fit, bleed);
      return [
        [whole],
        ...covers.map((cover) => [whole, { ...cover, part }]),
      ].flatMap((back) => [front, back]);
    },
    planSide,
    setPlanSide: setChosen,
    side,
  };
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
  const {
    changed,
    changeKept,
    changeLook,
    kept,
    look,
    named,
    now,
    opened,
    reach,
    setReach,
    startedAt,
  } = useChoices(rootId);
  const asPlan = format === "plan";
  const planLook = usePlanLook(look, asPlan);
  const { theme, font, grid, output } = look;
  const [wall, setWall] = useWall();
  const shownAs = posterKey(kind, part, rootId);
  const { ownTitle, markId, marked, paperId, recipients, changePoster } =
    useOwn(kept, changeKept, shownAs);
  const setOwnTitle = (next: string | null) => {
    changePoster({ title: next });
  };
  /** Another depth is another drawing: the paper is advised anew. */
  const onLook = (change: Partial<PosterLook>) => {
    changeLook(change);
    if (change.generations !== undefined && paperId !== AUTO) {
      changePoster({ paper: null });
    }
  };
  const pickPopover = useMemo(() => createPopoverController<Pick>(), []);
  const kin = useKin(rootId, kept, changeKept, reach, look);
  /** Whom the choice pointed at in the popover would take off. */
  const [veiled, setVeiled] = useState<ReadonlySet<string> | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const drawnRef = useRef<() => PosterDrawing>(null);
  const saving = useSaving();
  /** The poster shown now, for a file: on the page, or the worker's. */
  const shownDrawing = (): PosterDrawing | null =>
    svgRef.current
      ? drawingOfSvg(svgRef.current)
      : (drawnRef.current?.() ?? null);
  const sheetRef = useRef<SVGSVGElement>(null);
  const greeting = useGreeting(format, look.greeting);
  const card = useCardSetup(greeting, look);
  // No layout until the font is measured: names are fitted once, to the widths they print at.
  const measured = useFontMetrics(nameFontOf(font));
  const { metrics } = measured;
  const measure = useMemo(() => measureWith(metrics), [metrics]);
  const titleMetrics = useFontMetrics(POSTER_FONTS[font]).metrics;
  const titleMeasure = useMemo(() => measureWith(titleMetrics), [titleMetrics]);
  const faces = useMemo(
    () => ({ names: metrics, title: titleMetrics }),
    [metrics, titleMetrics]
  );
  const nameStyle = nameStyleOf(look);
  const options = usePosterOptions(
    planLook,
    nameStyle,
    {
      card: format === "card",
      gone: kin.gone,
      kind,
      part,
      plain,
      reach,
      rootId,
    },
    measured
  );
  const { layout, progress, stale } = usePosterLayout(options, metrics);
  // The worker still paints the poster that was laid out.
  const [drawing, setDrawing] = useState(false);
  const groups = useGroupHues(
    look,
    layout?.groups ?? NO_GROUPS,
    (own) => {
      changeLook({ own });
    },
    hueOrderOf(kind, part, look[colouringKeyOf(kind)])
  );
  const { resets, resetAll } = useResets(
    { kept, look },
    changeLook,
    changeKept,
    { groups, rootId, shownAs }
  );
  const defaultTitle = usePosterTitle(kind, part, rootId);
  const subtitle = useSubtitle(layout);
  const words = useArtWords();
  const { backs, counts, fits, plan, ready, recommended, tiles } = useSheet({
    format,
    kind,
    layout,
    look,
    options,
    output,
    paperId,
    recipients,
    text: useTextMeasure(measure, words, nameStyle),
  });
  const paperSummary = usePaperSummary(ready?.fit, card);
  const [section, setSection] = useState<PanelSection | null>(null);
  const [found, setFound] = useState<Found | null>(null);
  const [places, setPlaces] = useState(0);
  const [finding, setFinding] = useState(false);
  const fileTitle = useFileTitle(
    { kind, ownTitle, part, plain, reach, rootId },
    { card, output, ready, tiles }
  );

  const title = ownTitle ?? defaultTitle;
  const printing = step === "print";
  const bleed = bleedOf(output, card);
  const {
    backsRef,
    drawingOf,
    frontOf,
    frontRef,
    pagesOf,
    planSide,
    setPlanSide,
    side,
  } = useTurned(ready, {
    bleed,
    blank: backs.length === 0,
    printing,
    sheetRef,
    shown: shownDrawing,
  });
  const { hues, tone } = groups;
  // Of its own: the print step, the wall and the tiles change no drawing,
  // and the worker is handed the sheet anew whenever this changes.
  const style = useMemo(
    (): PosterStyle => ({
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
      words,
    }),
    [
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
      words,
    ]
  );
  const drawn = useMemo(
    () => ({
      backs,
      bleed,
      card,
      faces,
      laid: ready,
      printing,
      side,
      style,
      tiles,
      wall,
    }),
    [backs, bleed, card, faces, ready, printing, side, style, tiles, wall]
  );
  const { pending, shown } = useShown(drawn, stale);
  const drawnIds = useMemo(() => (layout ? drawnIn(layout) : NO_ONE), [layout]);
  const namedIds = useMemo(() => (layout ? namedOn(layout) : NO_ONE), [layout]);
  const making = makingNote({
    drawing,
    options,
    pending,
    progress,
    shown: ready !== null,
    stale,
  });
  const onPick = useCallback(
    (pick: Pick, at: ScreenPoint) => {
      void pickPopover.open({ anchor: at, payload: pick });
    },
    [pickPopover]
  );

  const onLeave = ({ label, next, personIds }: LeaveWay) => {
    const { left, onLeft } = kin;
    setVeiled(null);
    onLeft(next);
    sayChanged(
      label,
      t("kin.left", { count: personIds.size }),
      t("common:actions.undo"),
      () => {
        onLeft(left);
      }
    );
  };

  /** Kind, part, person and step live in the address. */
  const routeOf = (next: Shown): Route => {
    const nextKind = next.kind ?? kind;
    const nextFormat = next.format ?? format;
    return {
      design: opened?.id,
      ...(nextFormat === "poster" ? {} : { format: nextFormat }),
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

  if (step === "register") {
    return (
      <RegisterPage
        laid={ready}
        livingYears={look.livingYears}
        posterHref={formatRoute(routeOf({ step: "print" }))}
        progress={progress}
        title={style.title}
      />
    );
  }

  const stage = (
    <Staged
      {...shown}
      backsRef={backsRef}
      frontRef={frontRef}
      drawing={`${format}:${kind}:${part}:${rootId}`}
      drawnRef={drawnRef}
      found={found}
      onBusy={setDrawing}
      onPick={onPick}
      onPlaces={setPlaces}
      progress={progress}
      sheetRef={sheetRef}
      svgRef={svgRef}
      veiled={veiled}
    />
  );
  const planPanel = (
    <PlanPanel
      blank={backs.length === 0}
      counts={counts}
      look={look}
      onChoosePaper={(paper) => {
        changePoster({ paper: paper === AUTO ? null : paper });
      }}
      onLook={changeLook}
      onOutput={(next) => {
        changeLook({ output: next });
      }}
      onRecipients={(written) => {
        changePoster({ recipients: written || null });
      }}
      onSide={setPlanSide}
      output={output}
      plan={plan}
      recipients={recipients}
      side={planSide}
    />
  );
  const posterPanel = card ? (
    <CardPrintPanel
      card={card}
      drawingOf={drawingOf}
      fileTitle={fileTitle}
      laid={ready}
      onLook={changeLook}
      saving={saving}
      style={style}
    />
  ) : (
    <PrintPanel
      fit={ready?.fit}
      fits={fits}
      grid={grid}
      onChoosePaper={(paper) => {
        changePoster({ paper: paper === AUTO ? null : paper });
      }}
      onGrid={(next) => {
        changeLook({ grid: next });
      }}
      onOpenRegister={() => {
        changeLook({ grid: true });
        show({ step: "register" });
      }}
      onOutput={(next) => {
        changeLook({ output: next });
      }}
      onWall={setWall}
      output={output}
      recommended={recommended}
      tiles={tiles}
      wall={wall}
    />
  );
  const printPanel = asPlan ? planPanel : posterPanel;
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
      kin={kin}
      kind={kind}
      layout={ready ? layout : null}
      look={look}
      onLook={onLook}
      onOpen={onOpen}
      onResetAll={resetAll}
      onShow={show}
      onTitle={setOwnTitle}
      open={openSection}
      paper={printPanel}
      paperSummary={paperSummary}
      part={part}
      plain={plain}
      resets={resets}
      rootId={rootId}
      scope={{
        laid: ready?.layout,
        look,
        onLook,
        onReach: setReach,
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
          pagesOf={pagesOf}
          pending={pending}
          drawingOf={drawingOf}
          saving={saving}
          tiles={tiles}
          title={style.title}
        />
      }
      panel={panel}
      stage={
        <>
          {stage}
          {/*
            The note comes and goes inside an element that stays: a child
            put in or taken out beside the canvas has the browser work out
            the style of every shape of the poster anew (a third of a
            second for a large family), just when the panel should answer.
          */}
          <div className="contents">
            {making ? <Updating progress={making.progress} /> : null}
          </div>
          <div data-slot="poster-notices">
            <div data-beside="" className="contents">
              <AloneNotice part={part} shown={ready?.layout.shown} />
              <ReachNotice
                onAll={() => {
                  setReach(null);
                }}
                reach={startedAt}
              />
              <MarkNotice
                markId={markId}
                onClear={() => {
                  changePoster({ mark: null });
                }}
              />
            </div>
            <FoundNotice
              found={found}
              onClear={() => {
                setFound(null);
              }}
              onNext={() => {
                setFound((before) =>
                  before ? { ...before, at: before.at + 1 } : null
                );
              }}
              places={places}
              shown={side === "front"}
            />
          </div>
        </>
      }
    />
  );

  return (
    <Page
      actions={
        <>
          <FindButton
            disabled={namedIds.size === 0}
            onOpen={() => {
              setFinding(true);
            }}
            shown={side === "front"}
          />
          <DesignBar
            background={POSTER_THEMES[theme].background}
            changed={changed}
            drawingOf={frontOf}
            now={now}
            opened={opened}
            routeOf={(design) => ({ ...routeOf({}), design })}
            laid={ready}
            waits={making !== null}
          />
        </>
      }
      stack
      subtitle={named}
      title={t("title")}
      variant="flush"
    >
      {body}
      <FindDialog
        named={namedIds}
        onFind={(personId) => {
          setFound({ at: 0, personId });
        }}
        onOpenChange={setFinding}
        open={finding}
      />
      {printing ? null : (
        <PickPopover
          context={{
            groups,
            kind,
            legend: layout?.groups ?? [],
            hrefOf: (next) => formatRoute(routeOf(next)),
            markId,
            drawn: drawnIds,
            kin,
            onLeave,
            onPreview: setVeiled,
            onMark: (mark) => {
              changePoster({ mark });
            },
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
          backs={backs}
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
  if (isPosterStart(route)) {
    return (
      <Page title={t("title")}>
        <PosterStart rootId={rootId} />
      </Page>
    );
  }
  return <Designing rootId={rootId} />;
};
