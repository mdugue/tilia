import type { ReactNode } from "react";

import { useTranslation } from "../../i18n";
import { useLabels } from "../../lib/labels";
import { useSnapshot } from "../../state/app";
import { formatRoute } from "../../state/router";
import { POSTER_KINDS } from "./layout";
import type { PosterKind } from "./layout";

/** From here on a family does not fit one sheet legibly, whatever the kind. */
const LARGE_FAMILY = 300;

const STROKE = {
  fill: "none",
  stroke: "currentColor",
  strokeLinecap: "round",
  strokeWidth: 1.5,
} as const;

/** What each kind looks like, in a few strokes: not a poster, a promise of one. */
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

/**
 * Where "Gestalten" begins when the address names no kind yet: what is
 * made here, and the four kinds to choose from, each with a sketch and a
 * sentence. A first poster of whatever comes first would say less, and for
 * a large family it is the one that looks worst.
 */
export const PosterStart = ({ rootId }: { rootId: string }) => {
  const { t, i18n } = useTranslation("poster");
  const labels = useLabels();
  const snapshot = useSnapshot();
  const persons = snapshot.persons.size;
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 p-4 py-8 md:py-12">
      <header className="flex flex-col gap-2">
        <h2 className="m-0 text-2xl font-semibold text-balance">
          {t("start.title")}
        </h2>
        <p className="text-muted-foreground m-0 text-pretty">
          {t("start.intro")}
        </p>
      </header>
      <ul className="m-0 grid list-none gap-3 p-0 sm:grid-cols-2">
        {POSTER_KINDS.map((kind) => (
          <li key={kind}>
            <a
              className="border-border bg-card hover:bg-accent focus-visible:outline-ring flex h-full items-center gap-4 rounded-xl border p-4 text-inherit no-underline transition-colors focus-visible:outline-2"
              href={formatRoute({ id: rootId, kind, view: "poster" })}
            >
              <svg
                aria-hidden="true"
                className="text-primary size-20 shrink-0"
                viewBox="0 0 80 64"
              >
                {SKETCHES[kind]}
              </svg>
              <span className="flex flex-col gap-1">
                <span className="font-medium">{t(`kind.${kind}`)}</span>
                <span className="text-muted-foreground text-sm text-pretty">
                  {t(`start.kind.${kind}`)}
                </span>
              </span>
            </a>
          </li>
        ))}
      </ul>
      <p className="text-muted-foreground m-0 text-sm text-pretty">
        {t("start.around", { name: labels.person(rootId) })}{" "}
        {persons >= LARGE_FAMILY
          ? t("start.large", { persons: persons.toLocaleString(i18n.language) })
          : null}
      </p>
    </div>
  );
};
