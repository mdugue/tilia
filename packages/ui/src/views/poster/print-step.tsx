import { Button } from "@ui-sdk/react/button";
import {
  Menu,
  MenuContent,
  MenuItem,
  MenuSeparator,
  MenuTrigger,
} from "@ui-sdk/react/menu";
import {
  Progress,
  ProgressIndicator,
  ProgressTrack,
} from "@ui-sdk/react/progress";
import { toast } from "@ui-sdk/react/toast";
import type { TFunction } from "i18next";
import {
  ChevronDownIcon,
  FileCodeIcon,
  FileDownIcon,
  FileImageIcon,
  ListIcon,
  PrinterIcon,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useRef, useState } from "react";

import { OptionSelect } from "../../components/editors/form-parts";
import { PlusMark } from "../../components/plus-mark";
import { printNow } from "../../components/print";
import { useLocale, useTranslation } from "../../i18n";
import { KeyTip } from "../../keys/key-tip";
import { asLongWork } from "../../lib/long-work";
import { run } from "../../lib/run";
import { usePlatform } from "../../state/app";
import { POSTER_THEMES } from "./art";
import type { PosterStyle } from "./art";
import { SheetSketch } from "./card";
import { cardSheet } from "./card-fit";
import type { CardSetup } from "./card-fit";
import { dpiFor, EXPORT_FORMATS, exportPoster, exportTiles } from "./export";
import type {
  ExportFormat,
  PosterDrawing,
  PosterFile,
  PosterPage,
} from "./export";
import {
  BLEED,
  isLargePaper,
  isReadable,
  OUTPUTS,
  READABLE,
  tileName,
  withBleed,
} from "./paper";
import type { Output, PaperFit, TilePlan } from "./paper";
import { paperName } from "./paper-name";
import { SwitchRow } from "./section-title";

/*
 * The second step of a poster, after designing it: which paper, one sheet
 * or many, the name register, and the poster as a file or on the printer.
 */

/** Besides the PDF at the panel's foot, the poster as these files. */
type OtherFormat = Exclude<ExportFormat, "pdf">;
const OTHER_FORMATS = EXPORT_FORMATS.filter(
  (format): format is OtherFormat => format !== "pdf"
);
const FORMAT_ICONS: Record<OtherFormat, LucideIcon> = {
  jpg: FileImageIcon,
  png: FileImageIcon,
  svg: FileCodeIcon,
};
const FORMAT_HINTS = {
  jpg: "export.pictureHint",
  png: "export.pictureHint",
  svg: "export.svgHint",
} as const satisfies Record<OtherFormat, string>;

/** How far the colour runs past the sheet: only a poster for a print shop. */
export const bleedOf = (output: Output, card: CardSetup | null): number =>
  output === "shop" && !card ? BLEED : 0;
const PERCENT = 100;

export const centimetres = (mm: number, locale: string): string =>
  (mm / 10).toLocaleString(locale, { maximumFractionDigits: 1 });

/** The papers listed first: what a home printer and a copy shop have. */
const COMMON_PAPER = /^A[2-4]/u;
const FRAME_SIZE = /^\d+x/u;
/** A frame named by its measures: they need not stand beside it again, unless it lies across. */
const saysItsSize = ({ panels, paper, width, height }: PaperFit): boolean =>
  !panels && FRAME_SIZE.test(paper.id) && width <= height;

/** Paper choices, each with how readable the names become on it. */
export const PaperAdvice = ({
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
  const [allListed, setAllListed] = useState(false);
  const common = fits.filter(
    (fit) =>
      COMMON_PAPER.test(fit.paper.id) ||
      fit.paper.id === READABLE ||
      fit.paper.id === chosen.paper.id ||
      fit.paper.id === recommended?.paper.id
  );
  const listed = allListed ? fits : common;
  // The readable size is made to measure and can be large: whole centimetres do.
  const measure = (fit: PaperFit, mm: number) =>
    centimetres(
      fit.paper.id === READABLE ? Math.round(mm / 10) * 10 : mm,
      locale
    );
  const paperButton = (fit: PaperFit) => {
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
            <span className="font-medium">{paperName(fit, t)}</span>
            {saysItsSize(fit) ? null : (
              <span className="text-xs tabular-nums opacity-75">
                {measure(fit, fit.width)} × {measure(fit, fit.height)} cm
              </span>
            )}
          </span>
          <span className="text-xs tabular-nums">
            {judgedOf(fit, fit === recommended, t, locale)}
          </span>
        </Button>
      </li>
    );
  };
  const home = listed.filter((fit) => !isLargePaper(fit.paper));
  const large = listed.filter((fit) => isLargePaper(fit.paper));
  return (
    <ul className="m-0 flex list-none flex-col gap-0.5 p-0">
      {home.map(paperButton)}
      {large.length > 0 ? (
        <li className="text-muted-foreground flex items-center gap-2 px-3 pt-2 pb-1 text-xs">
          <PlusMark />
          <span>{t("plusPapers")}</span>
        </li>
      ) : null}
      {large.map(paperButton)}
      {listed.length < fits.length ? (
        <li>
          <Button
            className="w-full justify-start"
            data-variant="ghost"
            onClick={() => {
              setAllListed(true);
            }}
          >
            {t("allPapers", { count: fits.length })}
          </Button>
        </li>
      ) : null}
    </ul>
  );
};

/** What printing gives: one sheet, the readable size, or many sheets. */
const useOutputInfo = (
  fit: PaperFit,
  tiles: TilePlan | null,
  output: Output
): string => {
  const { t } = useTranslation("poster");
  const locale = useLocale();
  if (output === "shop") {
    const bled = withBleed(fit, BLEED);
    return t("shopInfo", {
      bleed: BLEED,
      height: centimetres(bled.height, locale),
      width: centimetres(bled.width, locale),
    });
  }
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
  return t("sheetInfo", { paper: paperName(fit, t) });
};

/** One sheet in full size, or the poster cut into A4 or A3 sheets. */
const OutputSection = ({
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
    <section className="flex flex-col gap-1">
      <OptionSelect
        label={t("output.label")}
        onChange={onOutput}
        options={OUTPUTS.map((value) => ({
          label:
            value === "sheet"
              ? t(`output.${value}`)
              : `${t(`output.${value}`)} · ${t("common:plus.mark")}`,
          value,
        }))}
        value={output}
      />
      <p className="text-muted-foreground m-0 text-xs">
        {useOutputInfo(fit, tiles, output)}
      </p>
    </section>
  );
};

/** `drawing` as the only page of a file; none without one. */
export const onePage = (drawing: PosterDrawing | null): PosterPage[] =>
  drawing ? [[{ drawing }]] : [];

type Making = (
  progress: (share: number) => void,
  signal: AbortSignal
) => Promise<PosterFile>;

/** What `exportPoster` needs besides the pages, who hears of progress and what stops it. */
type PosterSaving = Omit<
  Parameters<typeof exportPoster>[0],
  "pages" | "progress" | "signal"
>;

/**
 * Makes a file as long work and saves it where the user says; `share` is
 * how far it is (0 to 1) while one is made, else `null`. One at a time: a
 * second press while one is made does nothing. `stop` calls it off, as long
 * as the file is not made yet.
 */
export const useSaving = () => {
  const { t } = useTranslation("poster");
  const platform = usePlatform();
  const [share, setShare] = useState<number | null>(null);
  const [stop, setStop] = useState<(() => void) | null>(null);
  const busy = useRef(false);
  const save = async (make: Making): Promise<void> => {
    if (busy.current) {
      return;
    }
    busy.current = true;
    setShare(0);
    const controller = new AbortController();
    const { signal } = controller;
    // A part being painted cannot be broken off; nobody waits for it.
    const stopped = Promise.withResolvers<null>();
    setStop(() => () => {
      controller.abort();
      stopped.resolve(null);
    });
    await run(async () => {
      const file = await asLongWork(
        async (report) =>
          await Promise.race([
            make((next) => {
              if (!signal.aborted) {
                setShare(next);
                report(next);
              }
            }, signal),
            stopped.promise,
          ])
      );
      setStop(null);
      // Called off, or a save dialog closed without saving, says nothing.
      if (file && (await platform.files.saveFile(file))) {
        toast.success(t("export.done"));
      }
    });
    busy.current = false;
    setStop(null);
    setShare(null);
  };
  /** Saves `pages` as one file; without any there is nothing to save yet. */
  const savePoster = async (
    pages: readonly PosterPage[],
    options: PosterSaving
  ): Promise<void> => {
    if (pages.length > 0) {
      await save(
        async (progress, signal) =>
          await exportPoster({ ...options, pages, progress, signal })
      );
    }
  };
  return { save, savePoster, share, stop };
};

type Saving = ReturnType<typeof useSaving>;

/** How far the file being made is, under the buttons that make it, and the way to call it off. */
const SavingBar = ({ saving: { share, stop } }: { saving: Saving }) => {
  const { t } = useTranslation("poster");
  if (share === null) {
    return null;
  }
  return (
    <div className="flex items-center gap-2">
      <Progress
        aria-label={t("export.making")}
        className="flex min-w-0 flex-1 flex-col gap-1"
        value={Math.round(share * PERCENT)}
      >
        <span className="text-muted-foreground text-xs">
          {t("export.making")}
        </span>
        <ProgressTrack>
          <ProgressIndicator />
        </ProgressTrack>
      </Progress>
      <Button data-variant="ghost" disabled={!stop} onClick={() => stop?.()}>
        {t("common:actions.cancel")}
      </Button>
    </div>
  );
};

/** One way out as a file: an icon, its name and what it is good for. */
const FileButton = ({
  icon: Icon,
  label,
  hint,
  disabled,
  onSave,
}: {
  icon: LucideIcon;
  label: string;
  hint: string;
  disabled: boolean;
  onSave: () => void;
}) => (
  <li>
    <Button
      className="h-auto w-full items-start justify-start py-1.5 text-start"
      data-variant="ghost"
      disabled={disabled}
      onClick={onSave}
    >
      <Icon aria-hidden="true" className="mt-0.5" />
      <span className="flex min-w-0 flex-col gap-0.5">
        <span className="font-medium">{label}</span>
        <span className="text-muted-foreground text-xs leading-snug font-normal whitespace-normal">
          {hint}
        </span>
      </span>
    </Button>
  </li>
);

/**
 * Everything about paper, files and printing, in the order it is decided:
 * the size, how it is printed, the register, then out it goes.
 */
export const PrintPanel = ({
  fit,
  fits,
  grid,
  onChoosePaper,
  onGrid,
  onOpenRegister,
  onOutput,
  onWall,
  output,
  recommended,
  tiles,
  wall,
}: {
  /** The paper chosen; until the poster is laid out there is none. */
  fit: PaperFit | undefined;
  fits: readonly PaperFit[];
  grid: boolean;
  onChoosePaper: (id: string) => void;
  onGrid: (grid: boolean) => void;
  onOpenRegister: () => void;
  onOutput: (output: Output) => void;
  output: Output;
  recommended: PaperFit | undefined;
  tiles: TilePlan | null;
  wall: boolean;
  onWall: (wall: boolean) => void;
}) => {
  const { t } = useTranslation("poster");
  if (!fit) {
    return null;
  }
  return (
    <>
      <PaperAdvice
        chosen={fit}
        fits={fits}
        onChoose={onChoosePaper}
        recommended={recommended}
      />
      <OutputSection
        fit={fit}
        onOutput={onOutput}
        output={output}
        tiles={tiles}
      />
      <section className="flex flex-col gap-2">
        <SwitchRow checked={wall} onChange={onWall}>
          {t("wall.label")}
        </SwitchRow>
        <SwitchRow checked={grid} onChange={onGrid} plus>
          {t("register.grid")}
        </SwitchRow>
        <Button className="self-start" onClick={onOpenRegister}>
          <ListIcon aria-hidden="true" />
          {t("register.open")}
          <PlusMark />
        </Button>
      </section>
      {isLargePaper(fit.paper) || output !== "sheet" || grid ? (
        <p className="text-muted-foreground m-0 text-xs">{t("plusNote")}</p>
      ) : null}
    </>
  );
};

/** The smallest name on a paper, in points, as the reader's locale writes it. */
const pointsOf = (fit: PaperFit, locale: string): string | null =>
  fit.smallest === null
    ? null
    : fit.smallest.toLocaleString(locale, { maximumFractionDigits: 1 });

/** The verdict on a paper: one word, or the share of names at 6 pt or more. */
const verdictOf = (fit: PaperFit, t: TFunction<"poster">): string =>
  t(`readability.${fit.readability}`, {
    percent: Math.floor(fit.share * PERCENT),
  });

/**
 * A paper in the list, judged: the verdict (or "Empfehlung") with the size
 * of its smallest name, so every paper says both how it reads and how big.
 */
const judgedOf = (
  fit: PaperFit,
  recommended: boolean,
  t: TFunction<"poster">,
  locale: string
): string => {
  // The least bad of papers that are all too small is not a recommendation.
  const verdict =
    recommended && isReadable(fit) ? t("recommended") : verdictOf(fit, t);
  const points = pointsOf(fit, locale);
  return points ? t("judged", { points, verdict }) : verdict;
};

/** The chosen paper: how it reads, then the size of its smallest name. */
const useSmallestLine = (fit: PaperFit | undefined): string | null => {
  const { t } = useTranslation("poster");
  const locale = useLocale();
  if (!fit) {
    return null;
  }
  const points = pointsOf(fit, locale);
  const verdict = verdictOf(fit, t);
  return points ? `${verdict} · ${t("smallest", { points })}` : verdict;
};

/** The line under the way out: how to print what it gives. */
const hintOf = (tiled: boolean, bleed: number) => {
  if (tiled) {
    return "printHintTiles";
  }
  return bleed > 0 ? "printHintShop" : "printHint";
};

/**
 * The way out, at the foot of the panel where it stays in reach: the PDF
 * made here, and the printer. The PDF is the poster as previewed: on one
 * sheet, on sheets to glue (a page each, after a page that shows how they
 * fit), a folded card's whole sheet or a card's front
 * alone. Split onto sheets, the whole poster in one piece is in the menu.
 */
export const ExportFoot = ({
  background,
  bleed,
  card,
  drawingOf,
  explains,
  fileTitle,
  fit,
  pagesOf,
  pending,
  saving,
  tiles,
  title,
}: {
  background: string;
  /** For a print shop, how far the paper's colour runs past the sheet. */
  bleed: number;
  card: CardSetup | null;
  /** Whether to say how to print it: while paper and print are chosen. */
  explains: boolean;
  /** The name a saved file is offered under, without its ending. */
  fileTitle: string;
  /** Until the poster is laid out there is nothing to save. */
  fit: PaperFit | undefined;
  /** While the poster on the page is still the one before the last change: saving would save that one. */
  pending: boolean;
  saving: Saving;
  /** The poster or card front as it is shown now. */
  drawingOf: () => PosterDrawing | null;
  /** What the whole PDF shows: the poster, a folded card's sheet, or a plan's two sides. */
  pagesOf: () => PosterPage[];
  /** The sheets to glue the poster from, where it is split. */
  tiles: TilePlan | null;
  title: string;
}) => {
  const { t } = useTranslation("poster");
  const locale = useLocale();
  const { save, savePoster, share } = saving;
  const tiled = tiles !== null && card === null;
  const trimmed = fit && (card ? cardSheet(fit, card.folded) : fit);
  // A poster for a print shop is saved with its bleed around it.
  const sheet = trimmed && withBleed(trimmed, bleed);
  const bled = fit && withBleed(fit, bleed);
  const origin = [-bleed, -bleed] as const;
  const smallest = useSmallestLine(fit);
  const savePdf = async () => {
    const drawing = drawingOf();
    if (tiles && !card && fit && drawing) {
      await save(
        async (progress, signal) =>
          await exportTiles({
            background,
            drawing,
            fit,
            plan: tiles,
            progress,
            signal,
            title: fileTitle,
            words: {
              heading: t("tiles.heading", { title }),
              label: (column, row) =>
                t("tiles.label", {
                  column: column + 1,
                  columns: tiles.columns,
                  name: tileName(column, row),
                  row: row + 1,
                  rows: tiles.rows,
                }),
              steps: [
                t("tiles.step1"),
                t("tiles.step2"),
                t("tiles.step3", { overlap: tiles.overlap / 10 }),
              ],
            },
          })
      );
      return;
    }
    await saveWhole();
  };
  const saveWhole = async () => {
    if (!sheet) {
      return;
    }
    await savePoster(pagesOf(), {
      background,
      format: "pdf",
      height: sheet.height,
      origin,
      title: fileTitle,
      width: sheet.width,
    });
  };
  const saveAs = (format: OtherFormat) => {
    if (bled) {
      void savePoster(onePage(drawingOf()), {
        background,
        format,
        ...bled,
        origin,
        title: fileTitle,
      });
    }
  };
  return (
    <div className="flex flex-col gap-2">
      {sheet ? (
        <p className="text-muted-foreground m-0 text-xs tabular-nums">
          {[
            t("sheetSize", {
              height: centimetres(sheet.height, locale),
              width: centimetres(sheet.width, locale),
            }),
            smallest,
          ]
            .filter(Boolean)
            .join(" · ")}
        </p>
      ) : null}
      <div className="flex">
        <Button
          className="min-w-0 flex-1 rounded-e-none"
          data-variant="solid"
          disabled={!sheet || pending || share !== null}
          onClick={() => {
            void savePdf();
          }}
        >
          <FileDownIcon aria-hidden="true" />
          {t("savePdf")}
        </Button>
        <Menu>
          <KeyTip iconOnly label={t("moreWays")}>
            <MenuTrigger
              render={
                <Button
                  aria-label={t("moreWays")}
                  className="border-background/30 rounded-s-none border-s"
                  data-variant="solid"
                  disabled={!fit || pending || share !== null}
                />
              }
            >
              <ChevronDownIcon aria-hidden="true" />
            </MenuTrigger>
          </KeyTip>
          <MenuContent>
            <MenuItem onSelect={printNow} value="print">
              <PrinterIcon aria-hidden="true" />
              {t("print")}
            </MenuItem>
            <MenuSeparator />
            {tiled ? (
              <MenuItem
                onSelect={() => {
                  void saveWhole();
                }}
                value="whole"
              >
                <FileDownIcon aria-hidden="true" />
                <span className="flex flex-col">
                  <span>{t("export.whole")}</span>
                  <span className="text-muted-foreground text-xs">
                    {t("export.wholeHint")}
                  </span>
                </span>
              </MenuItem>
            ) : null}
            {OTHER_FORMATS.map((format) => (
              <FormatItem
                dpi={
                  format === "svg" || !bled
                    ? 0
                    : dpiFor(format, bled.width, bled.height)
                }
                format={format}
                key={format}
                onSave={saveAs}
              />
            ))}
          </MenuContent>
        </Menu>
      </div>
      <SavingBar saving={saving} />
      {explains ? (
        <p className="text-muted-foreground m-0 text-xs">
          {t(fit?.panels ? "plan.printHint" : hintOf(tiled, bleed))}
        </p>
      ) : null}
    </div>
  );
};

/** One more file format in the export menu, with what it is good for. */
const FormatItem = ({
  format,
  dpi,
  onSave,
}: {
  format: OtherFormat;
  dpi: number;
  onSave: (format: OtherFormat) => void;
}) => {
  const { t } = useTranslation("poster");
  const Icon = FORMAT_ICONS[format];
  return (
    <MenuItem
      onSelect={() => {
        onSave(format);
      }}
      value={format}
    >
      <Icon aria-hidden="true" />
      <span className="flex flex-col">
        <span>{t(`export.${format}`)}</span>
        <span className="text-muted-foreground text-xs">
          {t(FORMAT_HINTS[format], { dpi })}
        </span>
      </span>
    </MenuItem>
  );
};

/**
 * A card's way out: folded or not, how the sheet is folded, how readable
 * the names are, and the front alone as a picture to send; the PDF is at
 * the panel's foot.
 */
export const CardPrintPanel = ({
  card: { folded, foldMarks },
  fileTitle,
  laid,
  onLook,
  saving: { savePoster, share },
  style,
  drawingOf,
}: {
  card: CardSetup;
  /** The name a saved file is offered under, without its ending. */
  fileTitle: string;
  /** The card once laid out; until then there is nothing to say. */
  laid: { fit: PaperFit } | null;
  onLook: (change: { folded?: boolean; foldMarks?: boolean }) => void;
  style: Pick<PosterStyle, "theme">;
  saving: Saving;
  /** The front, as the preview shows it. */
  drawingOf: () => PosterDrawing | null;
}) => {
  const { t } = useTranslation("poster");
  const locale = useLocale();
  if (!laid) {
    return null;
  }
  const { fit } = laid;
  const { background } = POSTER_THEMES[style.theme];
  return (
    <>
      <section className="flex flex-col gap-2">
        <SwitchRow
          checked={folded}
          onChange={(next) => {
            onLook({ folded: next });
          }}
        >
          {t("card.fold.title")}
        </SwitchRow>
        {folded ? (
          <>
            <SheetSketch
              back={t("card.fold.back")}
              fit={fit}
              front={t("card.fold.front")}
            />
            <SwitchRow
              checked={foldMarks}
              onChange={(next) => {
                onLook({ foldMarks: next });
              }}
            >
              {t("card.fold.marks")}
            </SwitchRow>
          </>
        ) : null}
        {/* That all is well to read stands over the PDF already. */}
        {fit.readability === "partly" || fit.readability === "tooSmall" ? (
          <p className="text-muted-foreground m-0 text-xs">
            {t(`card.readability.${fit.readability}`, {
              percent: Math.floor(fit.share * PERCENT),
              points: pointsOf(fit, locale) ?? "–",
            })}
          </p>
        ) : null}
      </section>
      <ul className="m-0 flex list-none flex-col gap-0.5 p-0">
        <FileButton
          hint={t("card.files.pictureHint")}
          icon={FileImageIcon}
          label={t("card.files.picture")}
          disabled={share !== null}
          onSave={() => {
            void savePoster(onePage(drawingOf()), {
              background,
              format: "png",
              height: fit.height,
              title: fileTitle,
              width: fit.width,
            });
          }}
        />
      </ul>
    </>
  );
};
