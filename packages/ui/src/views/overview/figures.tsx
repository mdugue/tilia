import { Button } from "@ui-sdk/react/button";
import { pickAgain, pickOfDay, todayAsJdn } from "@urahn/core";
import { ShuffleIcon } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { create } from "zustand";

import { MorphLink } from "../../components/morph";
import { useLocale, useTranslation } from "../../i18n";
import { KeyTip } from "../../keys/key-tip";
import { useLabels } from "../../lib/labels";
import { useApp } from "../../state/app";
import { figuresKey } from "../../state/storage-keys";
import { useStaged } from "../tree/glide";
import { followTreeLink } from "../tree/root";
import type { Figure } from "./figure-list";
import { useFigureSet } from "./figure-list";
import { markOf, pointHandlers } from "./point";
import { noteFigures, readSeen, writeSeen } from "./seen";

/** Figures drawn for the day beside the ones always shown. */
const DRAWN = 4;
/** The drawn keys as one value, so a new draw is a new value. */
const KEY_SEPARATOR = "\n";
const NOTHING_LEAVES: readonly string[] = [];

/** How a figure stands while the figures are shuffled. */
interface Motion {
  "data-figure"?: "leaving" | "entering";
  /** Its place among the figures that come, for a slight stagger. */
  "data-order"?: number;
}

interface FigureLinkProps {
  figure: Figure;
  motion: Motion;
  children: ReactNode;
}

const FigureLink = ({ figure, motion, children }: FigureLinkProps) => {
  const className = "group flex flex-col gap-0.5 rounded-lg no-underline";
  const events = { ...pointHandlers(markOf(figure)), ...motion };
  if ("href" in figure.target) {
    return (
      <a
        className={className}
        href={figure.target.href}
        onClick={followTreeLink}
        {...events}
      >
        {children}
      </a>
    );
  }
  return (
    <MorphLink
      className={className}
      id={figure.target.id}
      section={figure.target.section}
      slot={`overview-figure-${figure.key}`}
      {...events}
    >
      {children}
    </MorphLink>
  );
};

/** The line under a figure: whom it is about, or how often a name occurs. */
const useFigureNote = () => {
  const { t } = useTranslation("shell");
  const locale = useLocale();
  const labels = useLabels();
  const list = new Intl.ListFormat(locale, { type: "conjunction" });
  return (figure: Figure): string | null => {
    if (figure.detail) {
      return figure.detail;
    }
    if (figure.personIds.length === 0) {
      return null;
    }
    const names = figure.personIds.map((id) => labels.person(id));
    return figure.more > 0
      ? list.format([
          ...names,
          t("overview.figures.more", { count: figure.more }),
        ])
      : list.format(names);
  };
};

/**
 * The figures of the day: the ones that changed since the last visit
 * first, then a draw weighted by how remarkable each is. The draw is made
 * from the date and the project, so it stays the same all day on every
 * device and changes the next day, with no server involved.
 */
interface FiguresOfDay {
  /** The figures always shown. */
  fixed: Figure[];
  /** The keys of the figures drawn beside them. */
  drawn: readonly string[];
  figureOf: (key: string) => Figure | undefined;
  /** Whether there are others to show than the ones drawn. */
  canShuffle: boolean;
  /** Draws others and says which. */
  shuffle: () => string[];
}

/**
 * The figures shuffled to, kept until the app is closed, so that a page
 * opened from one of them closes back into it (ADR 009). The next visit
 * starts again from the day's draw.
 */
const useShuffled = create<{
  projectId: string;
  day: number;
  turn: number;
  keys: string[];
} | null>(() => null);

const useFiguresOfDay = (homeId: string | null): FiguresOfDay => {
  const projectId = useApp((state) => state.project?.ref.id ?? "");
  const locale = useLocale();
  // Values are kept as they read, so each language remembers its own.
  const seenKey = projectId ? figuresKey(projectId, locale) : "";
  const { fixed, pool } = useFigureSet(homeId);
  const day = todayAsJdn();
  const values = useMemo(
    () =>
      Object.fromEntries(
        [...fixed, ...pool].map((figure) => [figure.key, figure.value])
      ),
    [fixed, pool]
  );
  const seen = useMemo(
    () => noteFigures(seenKey ? readSeen(seenKey) : null, values, day),
    [seenKey, values, day]
  );
  useEffect(() => {
    if (seenKey) {
      writeSeen(seenKey, seen);
    }
  }, [seenKey, seen]);
  const ofDay = pickOfDay(pool, {
    count: DRAWN,
    day,
    first: seen.changed,
    seed: projectId,
  });
  const stored = useShuffled();
  const shuffled =
    stored?.projectId === projectId && stored.day === day ? stored : null;
  const drawn = shuffled?.keys ?? ofDay;
  const byKey = new Map(pool.map((figure) => [figure.key, figure]));
  return {
    canShuffle: pool.length > DRAWN,
    drawn,
    figureOf: (key) => byKey.get(key),
    fixed,
    shuffle: () => {
      const turn = (shuffled?.turn ?? 0) + 1;
      const keys = pickAgain(pool, {
        count: DRAWN,
        seed: projectId,
        shown: drawn,
        turn,
      });
      useShuffled.setState({ day, keys, projectId, turn }, true);
      return keys;
    },
  };
};

interface FiguresProps {
  homeId: string | null;
}

/**
 * A row of quiet numbers about the tree. Each leads to where the number
 * can be seen; pointing at one names whom it is about and marks its years
 * on the band.
 */
export const Figures = ({ homeId }: FiguresProps) => {
  const { t } = useTranslation("shell");
  const { canShuffle, drawn, figureOf, fixed, shuffle } =
    useFiguresOfDay(homeId);
  const note = useFigureNote();
  // A new draw in two beats: the figures that go fade, then the new ones
  // come in turn. Only the newcomers of a shuffle, not when the page opens.
  const [arriving, setArriving] = useState<readonly string[]>([]);
  const { leaving, shown } = useStaged(
    drawn.join(KEY_SEPARATOR),
    NOTHING_LEAVES,
    (from, next) => {
      const stays = next.split(KEY_SEPARATOR);
      const gone = from
        .split(KEY_SEPARATOR)
        .filter((key) => !stays.includes(key));
      return gone.length > 0 ? gone : null;
    }
  );
  const shownKeys = shown ? shown.split(KEY_SEPARATOR) : [];
  const figures = [
    ...fixed,
    ...shownKeys.flatMap((key) => figureOf(key) ?? []),
  ];
  const motionOf = (key: string): Motion => {
    if (leaving.includes(key)) {
      return { "data-figure": "leaving" };
    }
    const order = arriving.indexOf(key);
    return order === -1
      ? {}
      : { "data-figure": "entering", "data-order": order };
  };
  if (figures.length === 0) {
    return null;
  }
  return (
    <section
      aria-label={t("overview.figures.label")}
      className="border-border relative grid grid-cols-2 gap-x-6 gap-y-6 border-y py-6 sm:grid-cols-3"
    >
      {canShuffle ? (
        <div className="absolute end-0 top-3 z-10">
          <KeyTip
            command={undefined}
            iconOnly
            label={t("overview.figures.shuffle")}
          >
            <Button
              aria-label={t("overview.figures.shuffle")}
              data-variant="ghost"
              onClick={() => {
                const keys = shuffle();
                setArriving(keys.filter((key) => !drawn.includes(key)));
              }}
            >
              <ShuffleIcon aria-hidden="true" />
            </Button>
          </KeyTip>
        </div>
      ) : null}
      {figures.map((figure) => {
        const line = note(figure);
        return (
          <FigureLink
            figure={figure}
            key={figure.key}
            motion={motionOf(figure.key)}
          >
            <span className="font-display group-hover:text-accent truncate text-3xl leading-none tabular-nums transition-colors">
              {figure.value}
            </span>
            <span className="text-muted-foreground text-xs text-pretty">
              {figure.label}
            </span>
            {line ? (
              <span
                className="text-muted-foreground truncate text-xs"
                data-slot="figure-names"
              >
                {line}
              </span>
            ) : null}
          </FigureLink>
        );
      })}
    </section>
  );
};
