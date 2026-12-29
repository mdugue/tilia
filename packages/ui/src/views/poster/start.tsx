import { ArrowRightIcon } from "lucide-react";
import { useDeferredValue, useMemo } from "react";
import type { CSSProperties, ReactNode } from "react";

import { PlusMark } from "../../components/plus-mark";
import { useLocale, useTranslation } from "../../i18n";
import { useLabels } from "../../lib/labels";
import { useApp, useSnapshot } from "../../state/app";
import { formatRoute, navigate, useRoute } from "../../state/router";
import { Drawing, nameFontOf, POSTER_FONTS, POSTER_THEMES } from "./art";
import { artWordsData } from "./art-words";
import { useSeasonGreeting } from "./card";
import { useGroupHues } from "./colour-choice";
import { firstReach, LARGE_FAMILY, reachNow } from "./cut";
import { DesignList } from "./design-list";
import { MarkArt } from "./draw/mark-art";
import { FormatChoice } from "./format-choice";
import { keptPerson, usePostersSlot, useKept, addressOf } from "./kept";
import type { KeptPerson, LastPoster } from "./kept";
import { useGone } from "./kin";
import { POSTER_KINDS, POSTER_PARTS } from "./kinds";
import type { PosterKind } from "./kinds";
import { hueOrderOf } from "./layout";
import type { PosterOptions } from "./layout";
import {
  colouringKeyOf,
  nameStyleOf,
  reachOffered,
  usePosterLook,
  usePosterRoute,
} from "./look";
import type { Format } from "./look";
import { measureWith } from "./metrics";
import { SeriesTeaser } from "./series-teaser";
import { isHeavy, usePosterLayout } from "./use-layout";
import { useFontMetrics } from "./use-metrics";
import { NO_GROUPS, useArtWords, usePosterOptions } from "./use-options";

/** A small poster shows this many generations: enough to tell its form. */
const SMALL_GENERATIONS = 4;
/** Fewer persons than this make no picture of a kind. */
const FEWEST_SHOWN = 3;

/**
 * Everyone of a large family, laid out in the worker. With fewer relatives
 * the page is faster than sending the worker the tree.
 */
const isCrowd = (options: PosterOptions, persons: number): boolean =>
  isHeavy(options) && options.reach === null && persons >= LARGE_FAMILY;

const keepColours = () => {
  // A small poster shows the colours; it changes none.
};

const STROKE = {
  fill: "none",
  stroke: "currentColor",
  strokeLinecap: "round",
  strokeWidth: 1.5,
} as const;

/** What each kind looks like, in a few strokes: shown until the small poster is drawn, and where the family gives none. */
const SKETCHES: Record<PosterKind, ReactNode> = {
  fan: (
    <g {...STROKE}>
      <path d="M12 46a28 28 0 0 1 56 0" opacity="0.35" strokeWidth="9" />
      <path d="M23 46a17 17 0 0 1 34 0" opacity="0.6" strokeWidth="9" />
      <circle cx="40" cy="46" fill="currentColor" r="5" stroke="none" />
      <path d="M40 9v24M20 26l12 12M60 26 48 38" opacity="0.5" />
    </g>
  ),
  stems: (
    <g fill="currentColor" stroke="none">
      <circle cx="26" cy="24" opacity="0.3" r="16" />
      <circle cx="26" cy="24" opacity="0.5" r="9" />
      <circle cx="26" cy="24" r="3" />
      <circle cx="56" cy="18" opacity="0.3" r="10" />
      <circle cx="56" cy="18" r="2.5" />
      <circle cx="54" cy="42" opacity="0.3" r="12" />
      <circle cx="54" cy="42" opacity="0.5" r="6" />
      <circle cx="54" cy="42" r="2.5" />
      <circle cx="24" cy="48" opacity="0.3" r="6" />
      <circle cx="24" cy="48" r="2" />
    </g>
  ),
  timeline: (
    <g {...STROKE} strokeWidth="5">
      <path d="M8 14h30" opacity="0.4" />
      <path d="M22 24h34" opacity="0.6" />
      <path d="M30 34h26" opacity="0.4" />
      <path d="M44 44h28" />
      <path d="M8 54h64" opacity="0.3" strokeWidth="1.5" />
    </g>
  ),
  tree: (
    <g {...STROKE}>
      <path d="M40 40v-8M20 32h40M20 32v-6M60 32v-6M10 16h20M50 16h20" />
      <rect height="10" opacity="0.4" rx="2" width="20" x="10" y="16" />
      <rect height="10" opacity="0.4" rx="2" width="20" x="50" y="16" />
      <rect
        fill="currentColor"
        height="10"
        rx="2"
        stroke="none"
        width="24"
        x="28"
        y="40"
      />
    </g>
  ),
};

/** The drawing as marks, made while rendering and kept. */
const artOf = (drawn: Parameters<typeof Drawing>[0]) => Drawing(drawn);

/**
 * A kind as a small poster of this family, around the same person and in
 * the look kept on this device: a few generations, without legend or
 * portraits, laid out after the page stands. Where the family gives too
 * little for a picture (no ancestors known), the sketch stays.
 */
const SmallPoster = ({
  kind,
  rootId,
  kept,
  gone,
}: {
  kind: PosterKind;
  rootId: string;
  /** Whom the user left out. */
  gone: ReadonlySet<string>;
  /** What was chosen for this person before. */
  kept: KeptPerson;
}) => {
  const snapshot = useSnapshot();
  const [look] = usePosterLook();
  const measured = useFontMetrics(nameFontOf(look.font));
  const { metrics } = measured;
  const measure = useMemo(() => measureWith(metrics), [metrics]);
  const words = useArtWords();
  const part = POSTER_PARTS[kind][0] ?? "ancestors";
  const small = useMemo(
    () => ({
      ...look,
      generations: Math.min(look.generations, SMALL_GENERATIONS),
      legend: false,
      portraits: false,
      umfeld: false,
    }),
    [look]
  );
  // Stems as they will begin: everyone, or in a large family the close relatives.
  const first = useMemo(
    () => firstReach(snapshot, kind, rootId),
    [kind, snapshot, rootId]
  );
  const { reach } = reachNow(
    kept.reach,
    first,
    reachOffered(kind, part, false)
  );
  const options = usePosterOptions(
    small,
    nameStyleOf(look),
    {
      card: false,
      gone,
      kind,
      part,
      plain: false,
      reach,
      rootId,
    },
    measured
  );
  // The page and its words first, the drawings after.
  const asked = useDeferredValue(options, null);
  const { layout } = usePosterLayout(asked, metrics, isCrowd);
  const { hues, tone } = useGroupHues(
    look,
    layout?.groups ?? NO_GROUPS,
    keepColours,
    hueOrderOf(kind, part, look[colouringKeyOf(kind)])
  );
  const art = useMemo(
    () =>
      layout && layout.shown >= FEWEST_SHOWN
        ? artOf({
            layout,
            marks: false,
            scale: 1,
            style: {
              ...look,
              hues,
              marked: null,
              measure,
              tone,
              words: artWordsData(words),
            },
          })
        : null,
    [layout, look, hues, measure, tone, words]
  );
  if (!(layout && art)) {
    return (
      <svg
        aria-hidden="true"
        className="absolute inset-0 m-auto size-20"
        style={{ color: POSTER_THEMES[look.theme].line }}
        viewBox="0 0 80 64"
      >
        {SKETCHES[kind]}
      </svg>
    );
  }
  return (
    <svg
      aria-hidden="true"
      className="absolute inset-3 size-[calc(100%-1.5rem)]"
      data-slot="poster-small"
      viewBox={`0 0 ${layout.width} ${layout.height}`}
    >
      <MarkArt of={art} />
    </svg>
  );
};

/** The creases of a plan, faint over its small picture: three across, one along. */
const creases = (line: string): CSSProperties => {
  const crease = `color-mix(in srgb, ${line} 55%, transparent)`;
  const at = (place: string) =>
    `transparent calc(${place} - 0.5px), ${crease} calc(${place} - 0.5px) calc(${place} + 0.5px), transparent calc(${place} + 0.5px)`;
  return {
    backgroundImage: [
      `linear-gradient(to right, ${at("25%")})`,
      `linear-gradient(to right, ${at("50%")})`,
      `linear-gradient(to right, ${at("75%")})`,
      `linear-gradient(to bottom, ${at("50%")})`,
    ].join(", "),
  };
};

/**
 * What the small picture lies on: a poster fills its tile, a plan shows its
 * creases, a card stands upright with its greeting over the drawing.
 */
const SmallSheet = ({
  format,
  children,
}: {
  format: Format;
  children: ReactNode;
}) => {
  const [{ font, greeting, theme }] = usePosterLook();
  const season = useSeasonGreeting();
  const { background, ink, line } = POSTER_THEMES[theme];
  const card = format === "card";
  // The picture keeps its place in every format, so it is not laid out anew.
  return (
    <span
      aria-hidden="true"
      className={
        card
          ? "border-border bg-muted grid aspect-[2/1] place-items-center border-b py-3"
          : "border-border grid aspect-[2/1] border-b"
      }
    >
      <span
        className={
          card
            ? "flex aspect-[1/1.414] h-full min-h-0 flex-col rounded-sm pt-3 shadow-md"
            : "flex min-h-0 flex-col"
        }
        style={{ background }}
      >
        {card ? (
          <span
            className="truncate px-2 text-center text-[0.625rem]"
            style={{ color: ink, fontFamily: POSTER_FONTS[font] }}
          >
            {greeting || season}
          </span>
        ) : null}
        <span className="relative min-h-0 flex-1">
          {children}
          {format === "plan" ? (
            <span className="absolute inset-0" style={creases(line)} />
          ) : null}
        </span>
      </span>
    </span>
  );
};

/** Back to the poster last worked on, as it was left. */
const Resume = ({ last }: { last: LastPoster }) => {
  const { t } = useTranslation("poster");
  const labels = useLabels();
  const designs = useApp((state) => state.designs);
  const { id, kind, part } = last;
  // A design deleted since leaves its poster to the others of the project.
  const design =
    last.design && designs.has(last.design) ? last.design : undefined;
  const what = [t(`kind.${kind}`), t(`part.${part}`), labels.person(id)];
  return (
    <a
      className="border-border bg-elevated hover:bg-muted flex items-center gap-4 rounded-xl border p-4 text-inherit no-underline transition-colors"
      href={formatRoute(addressOf({ ...last, design }))}
    >
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="font-medium">{t("start.resume")}</span>
        <span className="text-muted-foreground text-sm">
          {what.join(" · ")}
        </span>
      </span>
      <ArrowRightIcon
        aria-hidden="true"
        className="text-muted-foreground size-4 shrink-0"
      />
    </a>
  );
};

/**
 * Where "Gestalten" begins when the address names no kind yet: what is
 * made here (a poster, a plan, a card), and the four kinds to choose from,
 * each as a small picture of this very family with a sentence. A first poster of whatever comes first
 * would say less, and for a large family it is the one that looks worst.
 */
export const PosterStart = ({ rootId: home }: { rootId: string }) => {
  const { t } = useTranslation("poster");
  const locale = useLocale();
  const labels = useLabels();
  const snapshot = useSnapshot();
  const persons = snapshot.persons.size;
  const { format } = usePosterRoute();
  const [kept] = useKept(usePostersSlot());
  const route = useRoute();
  const last =
    kept.last && snapshot.persons.has(kept.last.id) ? kept.last : null;
  // Whom the address asks for, else whom the last poster was about.
  const asked = route.view === "poster" ? route.id : undefined;
  const rootId = asked ? home : (last?.id ?? home);
  const person = keptPerson(kept, rootId);
  const { gone } = useGone(rootId, person.left);
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 p-4 py-8 md:py-12">
      <h2 className="m-0 text-2xl font-semibold text-balance">
        {t("start.title")}
      </h2>
      {last ? <Resume last={last} /> : null}
      <DesignList />
      <div className="flex flex-col gap-2">
        <div className="max-w-md">
          <FormatChoice
            format={format}
            onChange={(next) => {
              navigate(
                {
                  format: next,
                  id: asked,
                  view: "poster",
                },
                { replace: true }
              );
            }}
          />
        </div>
        <p className="text-muted-foreground m-0 text-sm text-pretty">
          {t(`start.format.${format}`)}
        </p>
      </div>
      <ul className="m-0 grid list-none gap-3 p-0 sm:grid-cols-2">
        {POSTER_KINDS.map((kind) => (
          <li key={kind}>
            <a
              className="border-border bg-elevated hover:bg-muted flex h-full flex-col overflow-hidden rounded-xl border text-inherit no-underline transition-colors"
              href={formatRoute({ format, id: rootId, kind, view: "poster" })}
            >
              <SmallSheet format={format}>
                <SmallPoster
                  gone={gone}
                  kept={person}
                  kind={kind}
                  rootId={rootId}
                />
              </SmallSheet>
              <span className="flex flex-col gap-1 p-4">
                <span className="font-medium">{t(`kind.${kind}`)}</span>
                <span className="text-muted-foreground text-sm text-pretty">
                  {t(`start.kind.${kind}`)}
                </span>
              </span>
            </a>
          </li>
        ))}
      </ul>
      {format === "card" ? <SeriesTeaser /> : null}
      <div className="text-muted-foreground flex flex-col gap-2 text-sm text-pretty">
        {persons >= LARGE_FAMILY ? (
          <p className="m-0">
            {t("start.large", {
              name: labels.person(rootId),
              persons: persons.toLocaleString(locale),
            })}
          </p>
        ) : null}
        <p className="m-0 flex items-baseline gap-2">
          <PlusMark />
          <span>{t("start.plus")}</span>
        </p>
      </div>
    </div>
  );
};
