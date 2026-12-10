import {
  Collapsible,
  CollapsiblePanel,
  CollapsibleTrigger,
} from "@ui-sdk/react/collapsible";
import { SEXES } from "@urahn/core";
import type { Sex } from "@urahn/core";
import { ChartColumnIcon, ChevronRightIcon } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";

import { applyFilters } from "../../components/filters/model";
import type { ActiveFilter } from "../../components/filters/model";
import {
  resetRegisterFilter,
  updateRegisterFilter,
} from "../../components/filters/store";
import { MorphLink } from "../../components/morph";
import { EmptyState, Page, Section } from "../../components/page";
import { PersonChip } from "../../components/person-chip";
import { useLocale, useTranslation } from "../../i18n";
import { useLabels } from "../../lib/labels";
import { useSnapshot } from "../../state/app";
import { formatRoute } from "../../state/router";
import { FAMILIES_REGISTER } from "../families/filters";
import { FamilyBandChart } from "../overview/band";
import {
  ancestorsLabel,
  homeIdOf,
  useTreeFigures,
} from "../overview/figure-list";
import { lifeMark, pointHandlers } from "../overview/point";
import type { BandMark } from "../overview/point";
import { personFilterFields, PERSONS_REGISTER } from "../persons/filters";
import { buildPersonRows } from "../persons/rows";
import type { PersonRow } from "../persons/rows";

const SLOT = "numbers";
const PERCENT = 100;
/** Names and places listed with their count, most frequent first. */
const TOP_ROWS = 8;
/** Ancestors who stand twice, named before the rest folds away. */
const IMPLEX_SHOWN = 6;
/** "Recently changed" plays no part here; any fixed moment will do. */
const OPENED_AT = Date.now();

/**
 * Where the band may stay at the top: a window wide and tall enough that it
 * leaves most of the page free. A phone has no pointer to light anything.
 * The page's column scrolls with 2rem of padding; the band covers it.
 */
const STICKY_BAND = [
  "bg-background",
  "[@media(min-width:48rem)_and_(min-height:40rem)]:sticky",
  "[@media(min-width:48rem)_and_(min-height:40rem)]:-top-8",
  "[@media(min-width:48rem)_and_(min-height:40rem)]:z-20",
  "[@media(min-width:48rem)_and_(min-height:40rem)]:-mt-8",
  "[@media(min-width:48rem)_and_(min-height:40rem)]:pt-8",
  "[@media(min-width:48rem)_and_(min-height:40rem)]:pb-3",
  "data-stuck:border-b",
  "border-border",
].join(" ");

/**
 * Whether the band has come to rest at the top: then a hairline parts it
 * from what scrolls under it. Stuck, it rests on the very top edge of the
 * column it scrolls in, which it never reaches while it moves.
 */
const StickyBand = ({ children }: { children: ReactNode }) => {
  const ref = useRef<HTMLDivElement>(null);
  const [stuck, setStuck] = useState(false);
  useEffect(() => {
    const element = ref.current;
    const observer = new IntersectionObserver(
      ([entry]) => {
        setStuck((entry?.intersectionRatio ?? 1) < 1);
      },
      {
        root: element?.closest(".urahn-scroll") ?? null,
        // One pixel off the top edge, where the band rests once stuck.
        rootMargin: "-1px 0px 0px 0px",
        threshold: 1,
      }
    );
    if (element) {
      observer.observe(element);
    }
    return () => {
      observer.disconnect();
    };
  }, []);
  return (
    <div className={STICKY_BAND} data-stuck={stuck ? "" : undefined} ref={ref}>
      {children}
    </div>
  );
};

const PERSONS_HREF = formatRoute({ view: "persons" });
const FAMILIES_HREF = formatRoute({ view: "families" });

/** Where a figure leads: an address, and what to set up before going. */
interface FigureLink {
  href: string;
  /** Runs before the link is followed, to narrow the register. */
  before?: () => void;
}

/** The persons register, narrowed to exactly what a figure counts. */
const personsWith = (filters: ActiveFilter[]): FigureLink => ({
  href: PERSONS_HREF,
  before: () => {
    updateRegisterFilter(PERSONS_REGISTER, { filters, query: "" });
  },
});

const ALL_PERSONS: FigureLink = {
  href: PERSONS_HREF,
  before: () => {
    resetRegisterFilter(PERSONS_REGISTER);
  },
};

const ALL_FAMILIES: FigureLink = {
  href: FAMILIES_HREF,
  before: () => {
    resetRegisterFilter(FAMILIES_REGISTER);
  },
};

const valuesFilter = (field: string, value: string): ActiveFilter[] => [
  { field, kind: "values", op: "is", values: [value] },
];

const flagFilter = (field: string): ActiveFilter[] => [
  { field, kind: "flag", value: true },
];

/** A link that makes its whole row (the nearest `relative`) clickable. */
const RowLink = ({
  link,
  children,
}: {
  link: FigureLink;
  children: ReactNode;
}) => (
  <a
    className="text-inherit no-underline after:absolute after:inset-0 after:rounded-md after:content-['']"
    href={link.href}
    onClick={() => {
      link.before?.();
    }}
  >
    {children}
  </a>
);

const ROW_HOVER = "has-[a:hover]:bg-muted/70 transition-colors";

/** A row that can light up: as wide as its text plus a little room. */
const ROW_BOX = "-mx-2 rounded-md px-2";

/** The hairline between two rows, kept to the width of the text. */
const ROW_RULE =
  "before:border-border before:absolute before:inset-x-2 before:top-0 before:border-t first:before:hidden";

interface RowProps {
  label: string;
  value: ReactNode;
  /** Who or what the figure is about, named under its label. */
  about?: ReactNode;
  /** Makes the row lead there. */
  link?: FigureLink;
  /** What the band marks while the row is pointed at. */
  mark?: BandMark | null;
}

/**
 * A figure as a line: what it is on the left (and whom it is about under
 * it), the number on the right. Every value stands the same way.
 */
const Row = ({ label, value, about, link, mark = null }: RowProps) => (
  <div
    className={`relative grid min-h-11 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-6 rounded-md px-2 py-2 ${ROW_RULE} ${link ? ROW_HOVER : ""}`}
    {...pointHandlers(mark)}
  >
    <dt className="min-w-0 text-sm">
      <span className="text-muted-foreground">
        {link ? <RowLink link={link}>{label}</RowLink> : label}
      </span>
      {about ? (
        <span className="relative z-10 -ms-1.5 mt-0.5 flex min-w-0">
          {about}
        </span>
      ) : null}
    </dt>
    <dd className="text-foreground m-0 text-end text-sm tabular-nums">
      {value}
    </dd>
  </div>
);

/** A list of figures, separated by hairlines. */
const Rows = ({ children }: { children: ReactNode }) => (
  <dl className="m-0 -mx-2 flex flex-col">{children}</dl>
);

interface Bar {
  key: string;
  label: string;
  /** The whole name where the label is a short form of it. */
  fullLabel?: string;
  /** How full the bar is, 0 to 1. */
  share: number;
  value: string;
  link: FigureLink;
  mark: BandMark | null;
}

/** Figures of one kind side by side as bars; each row leads to its persons. */
const Bars = ({ rows, label }: { rows: readonly Bar[]; label: string }) => (
  <ul aria-label={label} className="m-0 flex list-none flex-col p-0">
    {rows.map((row) => (
      <li
        className={`relative grid min-h-9 grid-cols-[minmax(0,11rem)_minmax(0,1fr)_3.5rem] items-center gap-x-4 text-sm ${ROW_BOX} ${ROW_HOVER}`}
        key={row.key}
        {...pointHandlers(row.mark)}
      >
        <span className="truncate" title={row.fullLabel}>
          <RowLink link={row.link}>{row.label}</RowLink>
        </span>
        <span aria-hidden="true" className="bg-muted h-1.5 rounded-full">
          <span
            className="bg-muted-foreground/45 block h-full rounded-full"
            style={{ width: `${Math.max(row.share * 100, 1)}%` }}
          />
        </span>
        <span className="text-end tabular-nums">{row.value}</span>
      </li>
    ))}
  </ul>
);

/** A titled block of the page, set off from the one before by a hairline. */
const Block = ({ title, children }: { title: string; children: ReactNode }) => (
  <div className="border-border border-t pt-6">
    <Section title={title}>{children}</Section>
  </div>
);

interface KeyFigure {
  key: string;
  label: string;
  value: string;
  link?: FigureLink;
}

/** The few numbers that say how large the family is, set large. */
const KeyFigures = ({
  figures,
  label,
}: {
  figures: KeyFigure[];
  label: string;
}) => (
  <dl
    aria-label={label}
    className="m-0 grid grid-cols-2 gap-x-6 gap-y-8 sm:grid-cols-4"
  >
    {figures.map((figure) => (
      <div
        className={`relative flex flex-col-reverse justify-end gap-1 py-1 ${ROW_BOX} ${figure.link ? ROW_HOVER : ""}`}
        key={figure.key}
      >
        <dt className="text-muted-foreground text-sm">{figure.label}</dt>
        <dd className="font-display m-0 text-3xl leading-tight font-semibold tracking-tight tabular-nums">
          {figure.link ? (
            <RowLink link={figure.link}>{figure.value}</RowLink>
          ) : (
            figure.value
          )}
        </dd>
      </div>
    ))}
  </dl>
);

/** What the band marks for a set of persons: their births. */
const birthsMark = (rows: readonly PersonRow[]): BandMark => ({
  personIds: rows.map((row) => row.id),
  span: null,
});

/**
 * Every person as the register sees them, with the register's own filters:
 * a figure here is a filter there, so a click shows exactly what it counted.
 */
const usePersonRows = () => {
  const { t } = useTranslation("registers");
  const snapshot = useSnapshot();
  const labels = useLabels();
  const unnamed = t("common:unnamed");
  return useMemo(() => {
    const rows = buildPersonRows(snapshot, unnamed);
    const fields = personFilterFields(
      t,
      (placeId) => labels.place(placeId),
      OPENED_AT
    );
    return {
      rows,
      select: (filters: ActiveFilter[]) => applyFilters(rows, fields, filters),
    };
  }, [snapshot, unnamed, t, labels]);
};

/** How often each value occurs, most frequent first; empty values left out. */
const mostFrequent = (values: Iterable<string | null>, locale: string) => {
  const counts = new Map<string, number>();
  for (const value of values) {
    if (value) {
      counts.set(value, (counts.get(value) ?? 0) + 1);
    }
  }
  return [...counts]
    .toSorted(
      (left, right) =>
        right[1] - left[1] || left[0].localeCompare(right[0], locale)
    )
    .slice(0, TOP_ROWS);
};

const implexChip = (id: string) => (
  <li className="min-w-0" key={id}>
    <PersonChip
      className="py-1"
      lifespan={false}
      morphSlot={`${SLOT}-implex`}
      personId={id}
    />
  </li>
);

/** Ancestors who stand more than once, the first few named, the rest folded. */
const ImplexPersons = ({ personIds }: { personIds: readonly string[] }) => {
  const { t } = useTranslation("shell");
  const [open, setOpen] = useState(false);
  const rest = personIds.length - IMPLEX_SHOWN;
  return (
    <div className="flex flex-col gap-1 pt-2">
      <ul className="m-0 -mx-2 grid list-none gap-x-4 p-0 sm:grid-cols-2">
        {personIds.slice(0, IMPLEX_SHOWN).map(implexChip)}
      </ul>
      {rest > 0 ? (
        <Collapsible onOpenChange={setOpen} open={open}>
          <CollapsiblePanel>
            <ul className="m-0 -mx-2 grid list-none gap-x-4 p-0 sm:grid-cols-2">
              {personIds.slice(IMPLEX_SHOWN).map(implexChip)}
            </ul>
          </CollapsiblePanel>
          <CollapsibleTrigger className="hover:bg-muted text-muted-foreground -mx-1.5 mt-1 flex min-h-9 items-center gap-1.5 rounded-md px-1.5 text-start text-sm">
            <ChevronRightIcon
              aria-hidden="true"
              className={`size-4 shrink-0 transition-transform ${open ? "-rotate-90" : "rotate-90"}`}
            />
            {open
              ? t("numbers.implexFewer")
              : t("numbers.implexAll", { count: rest })}
          </CollapsibleTrigger>
        </Collapsible>
      ) : null}
    </div>
  );
};

const SEX_KEYS: Record<Sex, "women" | "men" | null> = {
  F: "women",
  M: "men",
  U: null,
  X: null,
};

/**
 * Everything the tree lets count, in one place: how large the family is,
 * the band through time, lives and families, names and places, how much is
 * recorded, and the ancestry of the home person. Each figure that counts
 * persons leads to the register showing exactly those persons.
 */
// The page is one long list of blocks; splitting it would only move it.
// oxlint-disable-next-line max-lines-per-function, complexity
export const NumbersView = () => {
  const { t } = useTranslation("shell");
  const locale = useLocale();
  const labels = useLabels();
  const snapshot = useSnapshot();
  const homeId = homeIdOf(snapshot);
  const figures = useTreeFigures(homeId);
  const { rows, select } = usePersonRows();
  const number = (value: number) => value.toLocaleString(locale);
  const years = (count: number) => t("numbers.years", { count });
  // Rounded down, so 100 % means that nothing is missing.
  const percent = (part: number) =>
    (rows.length > 0
      ? Math.floor((part / rows.length) * PERCENT) / PERCENT
      : 0
    ).toLocaleString(locale, {
      maximumFractionDigits: 0,
      style: "percent",
    });

  /** A figure that counts persons: its number, its link, its births. */
  const counted = (filters: ActiveFilter[]) => {
    const found = select(filters);
    return {
      count: found.length,
      link: personsWith(filters),
      mark: birthsMark(found),
    };
  };

  const nameBars = (field: "surname" | "givenName"): Bar[] => {
    const top = mostFrequent(
      rows.map((row) => row[field]),
      locale
    );
    const most = top[0]?.[1] ?? 1;
    return top.map(([name, count]) => {
      const figure = counted(valuesFilter(field, name));
      return {
        key: name,
        label: name,
        link: figure.link,
        mark: figure.mark,
        share: count / most,
        value: number(count),
      };
    });
  };

  const placeBars = (): Bar[] => {
    const top = mostFrequent(
      rows.map((row) => row.birthPlaceId),
      locale
    );
    const most = top[0]?.[1] ?? 1;
    return top.map(([placeId, count]) => {
      const figure = counted(valuesFilter("birthPlace", placeId));
      return {
        fullLabel: labels.place(placeId),
        key: placeId,
        label: labels.place(placeId, 1),
        link: figure.link,
        mark: figure.mark,
        share: count / most,
        value: number(count),
      };
    });
  };

  const coverageBars = (): Bar[] =>
    (
      [
        ["birthDate", t("numbers.withBirthDate")],
        ["hasParents", t("numbers.withParents")],
        ["hasSources", t("numbers.withSources")],
        ["hasPortrait", t("numbers.withPortrait")],
      ] as const
    ).map(([field, label]) => {
      const figure = counted(flagFilter(field));
      return {
        key: field,
        label,
        link: figure.link,
        mark: figure.mark,
        share: rows.length > 0 ? figure.count / rows.length : 0,
        value: percent(figure.count),
      };
    });

  if (snapshot.persons.size === 0) {
    return (
      <Page title={t("numbers.title")}>
        <EmptyState
          description={t("numbers.empty")}
          icon={<ChartColumnIcon />}
          title={t("numbers.title")}
        />
      </Page>
    );
  }

  const living = counted(valuesFilter("status", "living"));
  const sexes = SEXES.map((sex) => ({
    sex,
    ...counted(valuesFilter("sex", sex)),
  })).filter((entry) => entry.count > 0);
  const sexLabel = (sex: Sex) => {
    const key = SEX_KEYS[sex];
    if (key) {
      return t(`numbers.${key}`);
    }
    return sex === "U" ? t("numbers.sexUnknown") : t(`domain:sex.${sex}`);
  };

  const { largestFamily, ancestors, implex } = figures;

  return (
    <Page title={t("numbers.title")}>
      <div className="mx-auto flex w-full max-w-4xl flex-col gap-14 pb-12">
        <KeyFigures
          figures={[
            {
              key: "persons",
              label: t("numbers.persons"),
              link: ALL_PERSONS,
              value: number(snapshot.persons.size),
            },
            {
              key: "families",
              label: t("numbers.familyCount"),
              link: ALL_FAMILIES,
              value: number(snapshot.families.size),
            },
            {
              key: "generations",
              label: t("numbers.generations"),
              value: number(figures.generations),
            },
            {
              key: "surnames",
              label: t("numbers.surnameCount"),
              value: number(figures.surnames.count),
            },
          ]}
          label={t("overview.figures.label")}
        />
        {/* The band stays in sight while the page scrolls, so pointing at
            any figure below still shows its persons in time. */}
        <StickyBand>
          <Section title={t("numbers.band")}>
            <FamilyBandChart compact showUndated />
          </Section>
        </StickyBand>
        <div className="grid gap-x-14 gap-y-14 md:grid-cols-2">
          <Block title={t("numbers.people")}>
            <Rows>
              <Row
                label={t("numbers.living")}
                link={living.link}
                mark={living.mark}
                value={number(living.count)}
              />
              {sexes.map((entry) => (
                <Row
                  key={entry.sex}
                  label={sexLabel(entry.sex)}
                  link={entry.link}
                  mark={entry.mark}
                  value={number(entry.count)}
                />
              ))}
            </Rows>
          </Block>
          <Block title={t("numbers.life")}>
            <Rows>
              {figures.earliest ? (
                <Row
                  about={
                    <PersonChip
                      inline
                      morphSlot={`${SLOT}-earliest`}
                      personId={figures.earliest.personId}
                    />
                  }
                  label={t("numbers.earliest")}
                  value={String(figures.earliest.year)}
                />
              ) : null}
              {figures.longestLife ? (
                <Row
                  about={
                    <PersonChip
                      inline
                      morphSlot={`${SLOT}-longest`}
                      personId={figures.longestLife.personId}
                    />
                  }
                  label={t("numbers.longestLife")}
                  mark={lifeMark(figures.longestLife)}
                  value={years(figures.longestLife.years)}
                />
              ) : null}
              {figures.averageLife ? (
                <Row
                  label={t("numbers.averageLife")}
                  value={years(figures.averageLife.years)}
                />
              ) : null}
              {figures.oldestLiving ? (
                <Row
                  about={
                    <PersonChip
                      inline
                      morphSlot={`${SLOT}-oldest`}
                      personId={figures.oldestLiving.personId}
                    />
                  }
                  label={t("numbers.oldestLiving")}
                  mark={lifeMark(figures.oldestLiving)}
                  value={years(figures.oldestLiving.years)}
                />
              ) : null}
              {figures.youngestLiving &&
              figures.youngestLiving.personId !==
                figures.oldestLiving?.personId ? (
                <Row
                  about={
                    <PersonChip
                      inline
                      morphSlot={`${SLOT}-youngest`}
                      personId={figures.youngestLiving.personId}
                    />
                  }
                  label={t("numbers.youngestLiving")}
                  mark={lifeMark(figures.youngestLiving)}
                  value={years(figures.youngestLiving.years)}
                />
              ) : null}
            </Rows>
          </Block>
          {figures.averageChildren || largestFamily ? (
            <Block title={t("numbers.families")}>
              <Rows>
                {figures.averageChildren ? (
                  <Row
                    label={t("numbers.averageChildren")}
                    value={figures.averageChildren.children.toLocaleString(
                      locale,
                      { maximumFractionDigits: 1 }
                    )}
                  />
                ) : null}
                {largestFamily ? (
                  <Row
                    about={
                      <MorphLink
                        className="hover:bg-control min-w-0 truncate rounded-md px-1.5 py-0.5 no-underline"
                        id={largestFamily.familyId}
                        section="families"
                        slot={`${SLOT}-family`}
                      >
                        {largestFamily.partnerIds
                          .map((id) => labels.person(id))
                          .join(" & ")}
                      </MorphLink>
                    }
                    label={t("numbers.largestFamily")}
                    mark={{
                      personIds: largestFamily.childIds,
                      span: largestFamily.span,
                    }}
                    value={t("numbers.children", {
                      count: largestFamily.children,
                    })}
                  />
                ) : null}
              </Rows>
            </Block>
          ) : null}
          {homeId && (ancestors || implex) ? (
            <Block
              title={t("numbers.fromHome", { name: labels.person(homeId) })}
            >
              <Rows>
                {ancestors ? (
                  <Row
                    label={ancestorsLabel(t, ancestors.generation)}
                    link={{
                      href: formatRoute({
                        id: homeId,
                        mode: "fan",
                        view: "tree",
                      }),
                    }}
                    mark={{
                      personIds: ancestors.personIds,
                      span: null,
                    }}
                    value={t("overview.figures.ancestorsValue", {
                      known: number(ancestors.known),
                      possible: number(ancestors.possible),
                    })}
                  />
                ) : null}
                {implex ? (
                  <Row
                    label={t("numbers.implex")}
                    mark={{
                      personIds: implex.personIds,
                      span: null,
                    }}
                    value={t("numbers.implexValue", {
                      count: implex.personIds.length,
                      times: implex.times,
                    })}
                  />
                ) : null}
              </Rows>
              {implex ? <ImplexPersons personIds={implex.personIds} /> : null}
            </Block>
          ) : null}
          <Block title={t("numbers.surnames")}>
            <Bars label={t("numbers.surnames")} rows={nameBars("surname")} />
          </Block>
          <Block title={t("numbers.givenNames")}>
            <Bars
              label={t("numbers.givenNames")}
              rows={nameBars("givenName")}
            />
          </Block>
          <Block title={t("numbers.birthPlaces")}>
            <Bars label={t("numbers.birthPlaces")} rows={placeBars()} />
          </Block>
          <Block title={t("numbers.coverage")}>
            <Bars label={t("numbers.coverage")} rows={coverageBars()} />
          </Block>
        </div>
      </div>
    </Page>
  );
};
