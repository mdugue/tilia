import { Button } from "@ui-sdk/react/button";
import { pickAgain, pickOfDay, todayAsJdn } from "@urahn/core";
import { ShuffleIcon } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import { create } from "zustand";

import { MorphLink } from "../../components/morph";
import { useLocale, useTranslation } from "../../i18n";
import { KeyTip } from "../../keys/key-tip";
import { useLabels } from "../../lib/labels";
import { useApp } from "../../state/app";
import type { Figure } from "./figure-list";
import { useFigureSet } from "./figure-list";
import { pointHandlers } from "./point";
import { noteFigures, readSeen, writeSeen } from "./seen";

/** Figures drawn for the day beside the ones always shown. */
const DRAWN = 4;
/** How long the figures that go take to fade, before the new ones come. */
const LEAVE_MS = 160;

const reducedMotion = (): boolean =>
  globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

/** How a figure stands while the figures are shuffled. */
type Phase = "leaving" | "entering";

interface FigureLinkProps {
  figure: Figure;
  phase: Phase | undefined;
  /** Its place among the figures that come, for a slight stagger. */
  order: number | undefined;
  children: ReactNode;
}

const FigureLink = ({ figure, phase, order, children }: FigureLinkProps) => {
  const className = "group flex flex-col gap-0.5 rounded-lg no-underline";
  const events = {
    ...pointHandlers(figure),
    "data-figure": phase,
    "data-order": order,
  };
  if ("href" in figure.target) {
    return (
      <a className={className} href={figure.target.href} {...events}>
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
  figures: Figure[];
  /** The keys of the figures drawn, without the ones always shown. */
  drawn: readonly string[];
  /** Whether there are others to show than the ones drawn. */
  canShuffle: boolean;
  /** The figures a shuffle would draw next, and how to show them. */
  nextDraw: () => { keys: string[]; show: () => void };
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
  const seenKey = projectId ? `${projectId}.${locale}` : "";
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
    figures: [
      ...fixed,
      ...drawn.flatMap((key) => {
        const figure = byKey.get(key);
        return figure ? [figure] : [];
      }),
    ],
    drawn,
    nextDraw: () => {
      const turn = (shuffled?.turn ?? 0) + 1;
      const keys = pickAgain(pool, {
        count: DRAWN,
        seed: projectId,
        shown: drawn,
        turn,
      });
      return {
        keys,
        show: () => {
          useShuffled.setState({ day, keys, projectId, turn }, true);
        },
      };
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
  const { canShuffle, drawn, figures, nextDraw } = useFiguresOfDay(homeId);
  const note = useFigureNote();
  // The figures that go fade first, then the new ones come in turn.
  const [leaving, setLeaving] = useState<readonly string[]>([]);
  const [entering, setEntering] = useState<readonly string[]>([]);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (timer.current) {
        clearTimeout(timer.current);
      }
    },
    []
  );
  const shuffle = () => {
    if (leaving.length > 0) {
      return;
    }
    const { keys, show } = nextDraw();
    const gone = drawn.filter((key) => !keys.includes(key));
    const fresh = keys.filter((key) => !drawn.includes(key));
    if (reducedMotion() || gone.length === 0) {
      show();
      return;
    }
    setLeaving(gone);
    timer.current = setTimeout(() => {
      show();
      setLeaving([]);
      setEntering(fresh);
    }, LEAVE_MS);
  };
  const phaseOf = (key: string): Phase | undefined => {
    if (leaving.includes(key)) {
      return "leaving";
    }
    return entering.includes(key) ? "entering" : undefined;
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
              onClick={shuffle}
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
            order={
              entering.includes(figure.key)
                ? entering.indexOf(figure.key)
                : undefined
            }
            phase={phaseOf(figure.key)}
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
