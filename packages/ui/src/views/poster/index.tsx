import { Button } from "@ui-sdk/react/button";
import { META_KEYS } from "@urahn/core";
import { FrameIcon, PrinterIcon, TriangleAlertIcon } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

import { OptionSelect, TextField } from "../../components/editors/form-parts";
import { ActionLabel, EmptyState, Page } from "../../components/page";
import { RootPersonButton } from "../../components/person-picker/root-button";
import { PrintSheet, printNow } from "../../components/print";
import { useLocale, useTranslation } from "../../i18n";
import { useLabels } from "../../lib/labels";
import { projectName, useApp, useSnapshot } from "../../state/app";
import { navigate, useRoute } from "../../state/router";
import { PosterArt } from "./art";
import type { PosterFont, PosterStyle, PosterTheme } from "./art";
import { layoutPoster } from "./layout";
import type { PosterLayout, PosterScope } from "./layout";
import {
  fitPapers,
  READABLE,
  PAPERS,
  planTiles,
  recommendedPaper,
  TITLE_BAND,
  POSTER_MARGIN,
} from "./paper";
import type { PaperFit, TilePlan } from "./paper";
import { PosterTiles, TileGrid } from "./tiles";

const SCOPES: readonly PosterScope[] = [
  "ancestors",
  "fan",
  "descendants",
  "all",
  "lines",
];
/** Scopes that show everyone, not a part around one person. */
const everyone = (scope: PosterScope): boolean =>
  scope === "all" || scope === "lines";
const MM_PER_POINT = 0.3528;
const SMALL_POINTS = 6;
const GENERATIONS = ["3", "4", "5", "6", "7", "8", "10"] as const;
type Generations = (typeof GENERATIONS)[number];
const THEMES: readonly PosterTheme[] = ["parchment", "white", "sage", "night"];
const FONTS: readonly PosterFont[] = ["classic", "modern", "typewriter"];
type Output = "sheet" | "A4" | "A3";
const OUTPUTS: readonly Output[] = ["sheet", "A4", "A3"];
const AUTO = "auto";

/** Share of names, in per cent, that are at least 6 pt high at `scale`. */
const readableShare = (sizes: readonly number[], scale: number): number => {
  const least = (SMALL_POINTS * MM_PER_POINT) / scale;
  const readable = sizes.filter((size) => size >= least).length;
  return Math.round((readable / Math.max(1, sizes.length)) * 100);
};

/** What the sun fans show and how many names are readable on the paper. */
const SunNotes = ({
  personId,
  sizes,
  scale,
}: {
  personId: string;
  sizes: readonly number[];
  scale: number;
}) => {
  const { t } = useTranslation("poster");
  const labels = useLabels();
  return (
    <>
      <p className="text-muted-foreground m-0 text-xs">
        {t("linesHint", { name: labels.person(personId) })}
      </p>
      <p className="m-0 text-xs">
        {t("linesReadable", { percent: readableShare(sizes, scale) })}
      </p>
    </>
  );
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
                {fit === recommended ? `${t("recommended")} · ` : ""}
                {t(`readability.${fit.readability}`, {
                  points: Math.round(fit.points),
                })}
              </span>
            </Button>
          </li>
        );
      })}
    </ul>
  );
};

const usePosterTitle = (scope: PosterScope, rootId: string): string => {
  const { t } = useTranslation("poster");
  const labels = useLabels();
  const project = useApp(projectName);
  if (everyone(scope)) {
    return project;
  }
  return t(`defaultTitle.${scope}`, { name: labels.person(rootId) });
};

/** The screen preview: the poster on its paper, with the sheets drawn over it. */
const Preview = ({
  layout,
  style,
  fit,
  tiles,
}: {
  layout: PosterLayout;
  style: PosterStyle;
  fit: PaperFit;
  tiles: TilePlan | null;
}) => {
  const { t } = useTranslation("poster");
  return (
    <svg
      aria-label={t("previewLabel", { title: style.title })}
      className="max-h-full max-w-full shadow-lg"
      role="img"
      style={{ aspectRatio: `${fit.width} / ${fit.height}` }}
      viewBox={`0 0 ${fit.width} ${fit.height}`}
    >
      <PosterArt
        height={fit.height}
        layout={layout}
        scale={fit.scale}
        style={style}
        width={fit.width}
      />
      {tiles ? <TileGrid plan={tiles} /> : null}
    </svg>
  );
};

/**
 * Packing every line as a fan takes a second or two for a large family, so
 * it runs after the page has drawn and shows a note meanwhile.
 */
const useSunLayout = (rootId: string, unnamed: string): PosterLayout | null => {
  const snapshot = useSnapshot();
  const [done, setDone] = useState<{
    key: unknown[];
    layout: PosterLayout;
  } | null>(null);
  const key = [snapshot, rootId, unnamed];
  const current =
    done && done.key.every((part, index) => part === key[index])
      ? done.layout
      : null;
  useEffect(() => {
    const timer = setTimeout(() => {
      if (!rootId) {
        return;
      }
      setDone({
        key: [snapshot, rootId, unnamed],
        layout: layoutPoster(snapshot, "lines", rootId, 0, unnamed),
      });
    }, 30);
    return () => {
      clearTimeout(timer);
    };
  }, [snapshot, rootId, unnamed]);
  return current;
};

/** The layout of the chosen scope; `laying` while the fans are packed. */
const usePosterLayout = (
  scope: PosterScope,
  rootId: string,
  generations: Generations
): { layout: PosterLayout | null; laying: boolean } => {
  const { t } = useTranslation("poster");
  const snapshot = useSnapshot();
  const lines = scope === "lines";
  const quick = useMemo(
    () =>
      rootId && !lines
        ? layoutPoster(snapshot, scope, rootId, Number(generations))
        : null,
    [snapshot, scope, lines, rootId, generations]
  );
  const sun = useSunLayout(lines ? rootId : "", t("common:unnamed"));
  if (!lines) {
    return { laying: false, layout: quick };
  }
  return { laying: sun === null && rootId !== "", layout: sun };
};

/**
 * The family tree as a poster (prototype): a part around one person or
 * everyone, advice on the paper size from how large the names become, and
 * printing either on one sheet (for a print shop) or split onto A4 or A3
 * sheets with crop marks and an overlap for glueing.
 */
export const PosterView = () => {
  const { t } = useTranslation("poster");
  const locale = useLocale();
  const snapshot = useSnapshot();
  const route = useRoute();
  const [scope, setScope] = useState<PosterScope>("ancestors");
  const [generations, setGenerations] = useState<Generations>("4");
  const [theme, setTheme] = useState<PosterTheme>("parchment");
  const [font, setFont] = useState<PosterFont>("classic");
  const [ownTitle, setOwnTitle] = useState<string | null>(null);
  const [paperId, setPaperId] = useState<string>(AUTO);
  const [output, setOutput] = useState<Output>("sheet");
  const routed = route.view === "poster" ? route.id : undefined;
  const home = snapshot.meta.get(META_KEYS.homePersonId);
  const rootId =
    [routed, home, snapshot.persons.keys().next().value].find(
      (id): id is string => id !== undefined && snapshot.persons.has(id)
    ) ?? "";
  const { layout, laying } = usePosterLayout(scope, rootId, generations);
  const defaultTitle = usePosterTitle(scope, rootId);
  const fits = useMemo(
    () =>
      layout ? fitPapers(layout.width, layout.height, layout.nameSize) : [],
    [layout]
  );
  const recommended = recommendedPaper(fits);
  const fit =
    fits.find((candidate) => candidate.paper.id === paperId) ?? recommended;

  if (laying) {
    return (
      <Page title={t("title")}>
        <EmptyState
          description={t("layingHint")}
          icon={<FrameIcon />}
          title={t("laying")}
        />
      </Page>
    );
  }

  if (!(layout && fit && layout.shown > 0)) {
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

  const style: PosterStyle = {
    font,
    subtitle: t("subtitle", { count: layout.shown }),
    theme,
    title: ownTitle ?? defaultTitle,
  };
  const sheet = PAPERS.find((paper) => paper.id === output);
  const tiles = sheet ? planTiles(fit.width, fit.height, sheet) : null;
  const sheetInfo =
    fit.paper.id === READABLE
      ? t("readableInfo", {
          height: centimetres(fit.height, locale),
          width: centimetres(fit.width, locale),
        })
      : t("sheetInfo", { paper: t(`paper.${fit.paper.id}`) });
  const outputInfo = tiles
    ? t("tilesInfo", {
        columns: tiles.columns,
        count: tiles.columns * tiles.rows,
        paper: tiles.sheet.id,
        rows: tiles.rows,
      })
    : sheetInfo;
  const naturalW = layout.width + 2 * POSTER_MARGIN;
  const naturalH = layout.height + TITLE_BAND + 2 * POSTER_MARGIN;

  return (
    <Page
      actions={
        <Button data-variant="solid" onClick={printNow}>
          <PrinterIcon aria-hidden="true" />
          <ActionLabel>{t("print")}</ActionLabel>
        </Button>
      }
      lead={
        scope === "all" ? undefined : (
          <RootPersonButton
            label={scope === "lines" ? t("highlight") : t("aroundWhom")}
            onChange={(id) => {
              navigate({ id, view: "poster" }, { replace: true });
            }}
            personId={rootId}
          />
        )
      }
      stack
      title={t("title")}
      variant="flush"
    >
      <div className="grid h-full min-h-0 md:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="bg-muted grid min-h-[50svh] place-items-center overflow-hidden p-6 md:min-h-0">
          <Preview fit={fit} layout={layout} style={style} tiles={tiles} />
        </div>
        <aside className="urahn-scroll border-border flex min-h-0 flex-col gap-4 overflow-y-auto border-t p-4 md:border-s md:border-t-0">
          <section className="flex flex-col gap-2">
            <h2 className="text-muted-foreground m-0 text-xs font-medium">
              {t("sections.what")}
            </h2>
            <OptionSelect
              label={t("scope.label")}
              onChange={(next) => {
                setScope(next);
                setOwnTitle(null);
                setPaperId(AUTO);
              }}
              options={SCOPES.map((value) => ({
                label: t(`scope.${value}`),
                value,
              }))}
              value={scope}
            />
            {everyone(scope) ? null : (
              <OptionSelect
                label={t("generations")}
                onChange={(next) => {
                  setGenerations(next);
                  setPaperId(AUTO);
                }}
                options={GENERATIONS.map((value) => ({
                  label: t("generationCount", { count: Number(value) }),
                  value,
                }))}
                value={generations}
              />
            )}
            <p className="text-muted-foreground m-0 text-xs">
              {t("natural", {
                count: layout.shown,
                height: centimetres(naturalH, locale),
                width: centimetres(naturalW, locale),
              })}
            </p>
            {layout.sun ? (
              <SunNotes
                personId={rootId}
                scale={fit.scale}
                sizes={layout.sun.nameSizes}
              />
            ) : null}
            {scope === "all" && fit.readability !== "good" ? (
              <p className="text-warning m-0 flex items-start gap-1.5 text-xs">
                <TriangleAlertIcon
                  aria-hidden="true"
                  className="mt-0.5 size-3.5 shrink-0"
                />
                {t("allLarge")}
              </p>
            ) : null}
          </section>
          <section className="flex flex-col gap-2">
            <h2 className="text-muted-foreground m-0 text-xs font-medium">
              {t("sections.look")}
            </h2>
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
          <section className="flex flex-col gap-2">
            <h2 className="text-muted-foreground m-0 text-xs font-medium">
              {t("sections.paper")}
            </h2>
            <PaperAdvice
              chosen={fit}
              fits={fits}
              onChoose={setPaperId}
              recommended={recommended}
            />
            <p className="text-muted-foreground m-0 text-xs">
              {t("paperHint")}
            </p>
          </section>
          <section className="flex flex-col gap-2">
            <h2 className="text-muted-foreground m-0 text-xs font-medium">
              {t("sections.print")}
            </h2>
            <OptionSelect
              label={t("output.label")}
              onChange={setOutput}
              options={OUTPUTS.map((value) => ({
                label: t(`output.${value}`),
                value,
              }))}
              value={output}
            />
            <p className="text-muted-foreground m-0 text-xs">{outputInfo}</p>
            <p className="text-muted-foreground m-0 text-xs">
              {t("printHint")}
            </p>
          </section>
        </aside>
      </div>
      {tiles ? (
        <PrintSheet page={`${tiles.sheetWidth}mm ${tiles.sheetHeight}mm`}>
          <PosterTiles fit={fit} layout={layout} plan={tiles} style={style} />
        </PrintSheet>
      ) : (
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
      )}
    </Page>
  );
};
