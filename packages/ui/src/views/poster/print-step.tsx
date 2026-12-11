import { Button } from "@ui-sdk/react/button";
import { Switch, SwitchThumb } from "@ui-sdk/react/switch";
import {
  FileCodeIcon,
  FileImageIcon,
  FileTextIcon,
  ListIcon,
  PrinterIcon,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useRef } from "react";
import type { RefObject } from "react";

import { OptionSelect } from "../../components/editors/form-parts";
import { printNow } from "../../components/print";
import { useLocale, useTranslation } from "../../i18n";
import { asLongWork } from "../../lib/long-work";
import { run } from "../../lib/run";
import { usePlatform } from "../../state/app";
import { POSTER_THEMES } from "./art";
import type { PosterStyle } from "./art";
import { CardFront, cardSheet } from "./card";
import { dpiFor, EXPORT_FORMATS, exportPoster } from "./export";
import type { ExportFormat } from "./export";
import type { PosterLayout } from "./layout";
import { READABLE } from "./paper";
import type { PaperFit, TilePlan } from "./paper";
import { SectionTitle } from "./section-title";

/*
 * The second step of a poster, after designing it: which paper, one sheet
 * or many, the name register, and the poster as a file or on the printer.
 */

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
export type Output = "sheet" | "A4" | "A3";
const OUTPUTS: readonly Output[] = ["sheet", "A4", "A3"];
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
    </section>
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

/** Saves what an SVG on the page draws as a file of the chosen format. */
const useSaveFile = () => {
  const { t } = useTranslation("poster");
  const platform = usePlatform();
  return async ({
    svg,
    ...drawn
  }: {
    svg: SVGSVGElement | null;
    format: ExportFormat;
    width: number;
    height: number;
    title: string;
    background: string;
  }): Promise<void> => {
    if (!svg) {
      return;
    }
    await run(
      async () => {
        const file = await asLongWork(
          async () => await exportPoster({ ...drawn, svg })
        );
        await platform.files.saveFile(file);
      },
      { success: t("export.done") }
    );
  };
};

/** The poster as a file: PDF, SVG, PNG or JPEG. */
const FileSection = ({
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
  const saveFile = useSaveFile();
  const save = async (format: ExportFormat) => {
    await saveFile({
      background,
      format,
      height: fit.height,
      svg: svgRef.current,
      title,
      width: fit.width,
    });
  };
  return (
    <section className="flex flex-col gap-2">
      <SectionTitle>{t("export.label")}</SectionTitle>
      <ul className="m-0 flex list-none flex-col gap-0.5 p-0">
        {EXPORT_FORMATS.map((format) => {
          const Icon = FORMAT_ICONS[format];
          return (
            <li key={format}>
              <Button
                className="h-auto w-full items-start justify-start py-1.5 text-start"
                data-variant="ghost"
                onClick={() => {
                  void save(format);
                }}
              >
                <Icon aria-hidden="true" className="mt-0.5" />
                <span className="flex min-w-0 flex-col gap-0.5">
                  <span className="font-medium">{t(`export.${format}`)}</span>
                  <span className="text-muted-foreground text-xs leading-snug font-normal whitespace-normal">
                    {t(FORMAT_HINTS[format], {
                      dpi:
                        format === "svg"
                          ? 0
                          : dpiFor(format, fit.width, fit.height),
                    })}
                  </span>
                </span>
              </Button>
            </li>
          );
        })}
      </ul>
    </section>
  );
};

/**
 * Everything about paper, files and printing, in the order it is decided:
 * the size, how it is printed, the register, then out it goes.
 */
export const PrintPanel = ({
  background,
  fit,
  fits,
  grid,
  onChoosePaper,
  onGrid,
  onOpenRegister,
  onOutput,
  output,
  recommended,
  svgRef,
  tiles,
  title,
}: {
  background: string;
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
  svgRef: RefObject<SVGSVGElement | null>;
  tiles: TilePlan | null;
  title: string;
}) => {
  const { t } = useTranslation("poster");
  if (!fit) {
    return null;
  }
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
      <OutputSection
        fit={fit}
        onOutput={onOutput}
        output={output}
        tiles={tiles}
      />
      <RegisterSection grid={grid} onGrid={onGrid} onOpen={onOpenRegister} />
      <FileSection
        background={background}
        fit={fit}
        svgRef={svgRef}
        title={title}
      />
    </>
  );
};

/** The way out at the foot of the panel, always in reach. */
export const PrintButton = () => {
  const { t } = useTranslation("poster");
  return (
    <div className="flex flex-col gap-2">
      <Button data-variant="solid" onClick={printNow}>
        <PrinterIcon aria-hidden="true" />
        {t("print")}
      </Button>
      <p className="text-muted-foreground m-0 text-xs">{t("printHint")}</p>
    </div>
  );
};

/**
 * A card's way out: how the sheet is folded, how readable the names are,
 * the sheet as a PDF and the front alone as a picture to send.
 */
export const CardPrintPanel = ({
  greeting,
  laid,
  style,
  svgRef,
}: {
  greeting: string;
  /** The card once laid out; until then there is nothing to say. */
  laid: { fit: PaperFit; layout: PosterLayout } | null;
  style: PosterStyle;
  /** The whole sheet, as the preview shows it. */
  svgRef: RefObject<SVGSVGElement | null>;
}) => {
  const { t } = useTranslation("poster");
  const saveFile = useSaveFile();
  const frontRef = useRef<SVGSVGElement>(null);
  if (!laid) {
    return null;
  }
  const { fit, layout } = laid;
  const { background } = POSTER_THEMES[style.theme];
  const title = greeting;
  const sheet = cardSheet(fit);
  const files = [
    {
      format: "pdf",
      hint: t("card.files.pdfHint"),
      icon: FileTextIcon,
      label: t("card.files.pdf"),
      ref: svgRef,
      size: sheet,
    },
    {
      format: "png",
      hint: t("card.files.pictureHint"),
      icon: FileImageIcon,
      label: t("card.files.picture"),
      ref: frontRef,
      size: { height: fit.height, width: fit.width },
    },
  ] as const;
  return (
    <>
      <section className="flex flex-col gap-2">
        <SectionTitle>{t("card.fold.title")}</SectionTitle>
        <p className="text-muted-foreground m-0 text-xs">
          {t(fit.landscape ? "card.fold.across" : "card.fold.upright")}
        </p>
        <p className="text-muted-foreground m-0 text-xs">
          {t("card.fold.paper")}
        </p>
        <p className="text-muted-foreground m-0 text-xs">
          {t(`card.readability.${fit.readability}`, {
            percent: Math.floor(fit.share * PERCENT),
          })}
        </p>
      </section>
      <section className="flex flex-col gap-2">
        <SectionTitle>{t("export.label")}</SectionTitle>
        <ul className="m-0 flex list-none flex-col gap-0.5 p-0">
          {files.map(({ format, hint, icon: Icon, label, ref, size }) => (
            <li key={label}>
              <Button
                className="h-auto w-full items-start justify-start py-1.5 text-start"
                data-variant="ghost"
                onClick={() => {
                  void saveFile({
                    ...size,
                    background,
                    format,
                    svg: ref.current,
                    title,
                  });
                }}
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
          ))}
        </ul>
      </section>
      {/* The front alone, out of sight, for the picture to send. */}
      <div className="hidden">
        <svg ref={frontRef} viewBox={`0 0 ${fit.width} ${fit.height}`}>
          <CardFront
            fit={fit}
            greeting={greeting}
            layout={layout}
            style={style}
          />
        </svg>
      </div>
    </>
  );
};
