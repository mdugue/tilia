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
import type { RefObject } from "react";

import { OptionSelect } from "../../components/editors/form-parts";
import { PlusMark } from "../../components/plus-mark";
import { printNow } from "../../components/print";
import { useLocale, useTranslation } from "../../i18n";
import { startLongWork } from "../../lib/long-work";
import { run } from "../../lib/run";
import { usePlatform } from "../../state/app";
import { POSTER_THEMES } from "./art";
import type { PosterStyle } from "./art";
import { cardSheet, SheetSketch } from "./card";
import type { CardSetup } from "./card";
import {
  dpiFor,
  drawingOfSvg,
  EXPORT_FORMATS,
  exportPoster,
  exportTiles,
} from "./export";
import type { ExportFormat, PosterDrawing, PosterFile } from "./export";
import { BLEED, isLargePaper, READABLE, tileName, withBleed } from "./paper";
import type { PaperFit, TilePlan } from "./paper";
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
export type Output = "sheet" | "shop" | "A4" | "A3";
const OUTPUTS: readonly Output[] = ["sheet", "shop", "A4", "A3"];

/** How far the colour runs past the sheet: only a poster for a print shop. */
export const bleedOf = (output: Output, card: CardSetup | null): number =>
  output === "shop" && !card ? BLEED : 0;
const PERCENT = 100;

export const centimetres = (mm: number, locale: string): string =>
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
            <span className="font-medium">{t(`paper.${fit.paper.id}`)}</span>
            <span className="text-xs tabular-nums opacity-75">
              {centimetres(fit.width, locale)} ×{" "}
              {centimetres(fit.height, locale)} cm
            </span>
          </span>
          <span className="text-xs tabular-nums">
            {judgedOf(fit, fit === recommended, t, locale)}
          </span>
        </Button>
      </li>
    );
  };
  const home = fits.filter((fit) => !isLargePaper(fit.paper));
  const large = fits.filter((fit) => isLargePaper(fit.paper));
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
  return t("sheetInfo", { paper: t(`paper.${fit.paper.id}`) });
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

type Making = (progress: (share: number) => void) => Promise<PosterFile>;

/**
 * Makes a file as long work and saves it where the user says; `share` is
 * how far it is (0 to 1) while one is made, else `null`. One at a time: a
 * second press while one is made does nothing.
 */
const useSaving = () => {
  const { t } = useTranslation("poster");
  const platform = usePlatform();
  const [share, setShare] = useState<number | null>(null);
  const busy = useRef(false);
  /**
   * Makes the file and saves it, and says so once it is saved: a save
   * dialog closed without saving says nothing. The long work ends either way.
   */
  const makeAndSave = async (make: Making): Promise<void> => {
    const work = startLongWork();
    const report = (next: number) => {
      setShare(next);
      work.report(next);
    };
    try {
      const file = await make(report);
      work.end();
      if (await platform.files.saveFile(file)) {
        toast.success(t("export.done"));
      }
    } catch (error) {
      work.end();
      throw error;
    }
  };
  const save = async (make: Making): Promise<void> => {
    if (busy.current) {
      return;
    }
    busy.current = true;
    setShare(0);
    await run(async () => {
      await makeAndSave(make);
    });
    busy.current = false;
    setShare(null);
  };
  return { save, share };
};

/** How far the file being made is, under the buttons that make it. */
const SavingBar = ({ share }: { share: number | null }) => {
  const { t } = useTranslation("poster");
  if (share === null) {
    return null;
  }
  return (
    <Progress
      aria-label={t("export.making")}
      className="flex w-full flex-col gap-1"
      value={Math.round(share * PERCENT)}
    >
      <span className="text-muted-foreground text-xs">
        {t("export.making")}
      </span>
      <ProgressTrack>
        <ProgressIndicator />
      </ProgressTrack>
    </Progress>
  );
};

/** One way out as a file: an icon, its name and what it is good for. */
const FileButton = ({
  icon: Icon,
  label,
  hint,
  onSave,
}: {
  icon: LucideIcon;
  label: string;
  hint: string;
  onSave: () => void;
}) => (
  <li>
    <Button
      className="h-auto w-full items-start justify-start py-1.5 text-start"
      data-variant="ghost"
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
      <section className="flex flex-col gap-2">
        <PaperAdvice
          chosen={fit}
          fits={fits}
          onChoose={onChoosePaper}
          recommended={recommended}
        />
        <SmallestNote fit={fit} />
      </section>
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
  const verdict = recommended ? t("recommended") : verdictOf(fit, t);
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

/** Under the papers: how small the smallest name comes out on the chosen one. */
const SmallestNote = ({ fit }: { fit: PaperFit }) => {
  const line = useSmallestLine(fit);
  return line ? <p className="m-0 text-sm font-medium">{line}</p> : null;
};

/** The line under the way out: how to print what it gives. */
const hintOf = (tiled: boolean, bleed: number) => {
  if (tiled) {
    return "printHintTiles";
  }
  return bleed > 0 ? "printHintShop" : "printHint";
};

/**
 * The way out, at the head of the panel where it is seen first: the PDF
 * made here, and the printer. The PDF is the poster as previewed: on one
 * sheet, on sheets to glue (a page each, after a page that shows how they
 * fit), a folded card's whole sheet (drawn out of sight) or a card's front
 * alone. Split onto sheets, the whole poster in one piece is in the menu.
 */
export const ExportFoot = ({
  background,
  bleed,
  card,
  drawnRef,
  explains,
  fileTitle,
  fit,
  pending,
  sheetRef,
  svgRef,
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
  sheetRef: RefObject<SVGSVGElement | null>;
  svgRef: RefObject<SVGSVGElement | null>;
  /** A painted poster is not in the page: its drawing is read from here. */
  drawnRef: RefObject<PosterDrawing | null>;
  /** The sheets to glue the poster from, where it is split. */
  tiles: TilePlan | null;
  title: string;
}) => {
  const { t } = useTranslation("poster");
  const locale = useLocale();
  const { save, share } = useSaving();
  const saving = share !== null;
  const tiled = tiles !== null && card === null;
  const trimmed = fit && (card ? cardSheet(fit, card.folded) : fit);
  // A poster for a print shop is saved with its bleed around it.
  const sheet = trimmed && withBleed(trimmed, bleed);
  const bled = fit && withBleed(fit, bleed);
  const origin = [-bleed, -bleed] as const;
  const smallest = useSmallestLine(fit);
  /** The drawing on the page, or the one the worker holds. */
  const drawingOf = (): PosterDrawing | null =>
    svgRef.current ? drawingOfSvg(svgRef.current) : drawnRef.current;
  const savePdf = async () => {
    const drawing = drawingOf();
    if (tiles && !card && fit && drawing) {
      await save(
        async (progress) =>
          await exportTiles({
            background,
            drawing,
            fit,
            plan: tiles,
            progress,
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
    const drawing =
      card?.folded && sheetRef.current
        ? drawingOfSvg(sheetRef.current)
        : drawingOf();
    if (!(sheet && drawing)) {
      return;
    }
    await save(
      async (progress) =>
        await exportPoster({
          background,
          drawing,
          format: "pdf",
          height: sheet.height,
          origin,
          progress,
          title: fileTitle,
          width: sheet.width,
        })
    );
  };
  const saveAs = (format: OtherFormat) => {
    void saveOther(format);
  };
  const saveOther = async (format: OtherFormat) => {
    const drawing = drawingOf();
    if (!(fit && drawing)) {
      return;
    }
    await save(
      async (progress) =>
        await exportPoster({
          background,
          drawing,
          format,
          ...withBleed(fit, bleed),
          origin,
          progress,
          title: fileTitle,
        })
    );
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
          disabled={!sheet || pending || saving}
          onClick={() => {
            void savePdf();
          }}
        >
          <FileDownIcon aria-hidden="true" />
          {t("savePdf")}
        </Button>
        <Menu>
          <MenuTrigger
            render={
              <Button
                aria-label={t("moreWays")}
                className="border-background/30 rounded-s-none border-s"
                data-variant="solid"
                disabled={!fit || pending || saving}
              />
            }
          >
            <ChevronDownIcon aria-hidden="true" />
          </MenuTrigger>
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
      <SavingBar share={share} />
      {explains ? (
        <p className="text-muted-foreground m-0 text-xs">
          {t(hintOf(tiled, bleed))}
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
  style,
  svgRef,
  drawnRef,
}: {
  card: CardSetup;
  /** The name a saved file is offered under, without its ending. */
  fileTitle: string;
  /** The card once laid out; until then there is nothing to say. */
  laid: { fit: PaperFit } | null;
  onLook: (change: { folded?: boolean; foldMarks?: boolean }) => void;
  style: PosterStyle;
  /** The front, as the preview shows it. */
  svgRef: RefObject<SVGSVGElement | null>;
  /** The front where it is not in the page but drawn apart. */
  drawnRef: RefObject<PosterDrawing | null>;
}) => {
  const { t } = useTranslation("poster");
  const locale = useLocale();
  const { save, share } = useSaving();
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
        <p className="text-muted-foreground m-0 text-xs">
          {t(`card.readability.${fit.readability}`, {
            percent: Math.floor(fit.share * PERCENT),
            points: pointsOf(fit, locale) ?? "–",
          })}
        </p>
      </section>
      <ul className="m-0 flex list-none flex-col gap-0.5 p-0">
        <FileButton
          hint={t("card.files.pictureHint")}
          icon={FileImageIcon}
          label={t("card.files.picture")}
          onSave={() => {
            const drawing = svgRef.current
              ? drawingOfSvg(svgRef.current)
              : drawnRef.current;
            if (!drawing) {
              return;
            }
            void save(
              async (progress) =>
                await exportPoster({
                  background,
                  drawing,
                  format: "png",
                  height: fit.height,
                  progress,
                  title: fileTitle,
                  width: fit.width,
                })
            );
          }}
        />
      </ul>
      <SavingBar share={share} />
    </>
  );
};

/**
 * What the section "Format" says while closed: a card, folded or not; a
 * poster, its paper and how its names read there.
 */
export const usePaperSummary = (
  fit: PaperFit | undefined,
  card: CardSetup | null
): string => {
  const { t } = useTranslation("poster");
  if (card) {
    return t(card.folded ? "card.summary.folded" : "card.summary.single");
  }
  if (!fit) {
    return "";
  }
  return [
    t("format.poster"),
    t(`paper.${fit.paper.id}`),
    verdictOf(fit, t),
  ].join(" · ");
};
