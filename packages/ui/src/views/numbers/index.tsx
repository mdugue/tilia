import {
  Collapsible,
  CollapsiblePanel,
  CollapsibleTrigger,
} from "@ui-sdk/react/collapsible";
import {
  SegmentedControl,
  SegmentedControlIndicator,
  SegmentedControlItem,
} from "@ui-sdk/react/segmented-control";
import { homePersonOf, SEXES } from "@urahn/core";
import type { Sex } from "@urahn/core";
import { ChevronRightIcon } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";

import { hashLinkOf } from "../../components/edit-guards";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "../../components/empty";
import { EmptyPicture } from "../../components/empty-picture";
import {
  applyFilters,
  EMPTY_VALUE,
  facetOptions,
  valueIs,
} from "../../components/filters/model";
import type { ActiveFilter, FilterField } from "../../components/filters/model";
import {
  resetRegisterFilter,
  narrowRegister,
} from "../../components/filters/store";
import { DrillSource, markDrill, MorphLink } from "../../components/morph";
import { Page, Section } from "../../components/page";
import { PersonChip } from "../../components/person-chip";
import { useLocale, useTranslation } from "../../i18n";
import { useLabels } from "../../lib/labels";
import { useSnapshot } from "../../state/app";
import { registerRoute, formatRoute } from "../../state/router";
import type { Route } from "../../state/router";
import { FAMILIES_REGISTER } from "../families/filters";
import { FamilyFilterProvider, useFamilyFilter } from "../family/filter";
import { FamilyBandChart } from "../overview/band";
import {
  ancestorsLabel,
  useTreeFigures,
  withRecorded,
} from "../overview/figure-list";
import { lifeMark, pointHandlers } from "../overview/point";
import type { BandMark } from "../overview/point";
import { personFilterFields, PERSONS_REGISTER } from "../persons/filters";
import type { PersonRow } from "../persons/rows";
import { useTreeRootId } from "../tree/root";
import { narrowedTo } from "./narrowed";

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
  "roomy:sticky",
  "roomy:-top-8",
  "roomy:z-20",
  "roomy:-mt-8",
  "roomy:pt-8",
  "roomy:pb-3",
  "roomy:data-stuck:border-b",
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
        // Cut off at its top edge, not merely scrolled out at the bottom.
        setStuck(
          entry !== undefined &&
            entry.intersectionRatio < 1 &&
            entry.boundingClientRect.top <= (entry.rootBounds?.top ?? 0)
        );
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

/** Where a figure leads: a page, and what to set up before going. */
interface FigureLink {
  to: Route;
  /** Runs before the link is followed, to narrow the register. */
  before?: () => void;
  /** The filter field it narrows by, whose chip the row becomes. */
  field?: string;
}

/**
 * The list of persons, narrowed to exactly what a figure counts. Counted
 * among those the filter of "Familie" lets through, it is narrowed further.
 */
const personsWith = (
  filters: ActiveFilter[],
  isNarrowed: boolean
): FigureLink => ({
  to: registerRoute("persons"),
  field: filters[0]?.field,
  before: () => {
    narrowRegister(PERSONS_REGISTER, filters, isNarrowed);
  },
});

const ALL_PERSONS: FigureLink = {
  to: registerRoute("persons"),
  before: () => {
    resetRegisterFilter(PERSONS_REGISTER);
  },
};

/** The list of families, of everybody or of those who are counted. */
const familiesOf = (isNarrowed: boolean): FigureLink => ({
  to: registerRoute("families"),
  before: () => {
    resetRegisterFilter(FAMILIES_REGISTER);
    if (!isNarrowed) {
      resetRegisterFilter(PERSONS_REGISTER);
    }
  },
});

/** A link that makes its whole row (the nearest `relative`) clickable. */
const RowLink = ({
  link,
  slot,
  children,
}: {
  link: FigureLink;
  /** The row's place (`DrillSource`) when it leads into a register. */
  slot: string;
  children: ReactNode;
}) => (
  <a
    className="text-inherit no-underline after:absolute after:inset-0 after:rounded-md after:content-['']"
    href={formatRoute(link.to)}
    onClick={(event) => {
      // A press that opens another tab leaves this one as it is.
      if (!(link.before && hashLinkOf(event.nativeEvent))) {
        return;
      }
      // What narrows a register opens it out of this row.
      markDrill(slot, formatRoute(link.to), link.field ?? null);
      link.before();
    }}
  >
    {children}
  </a>
);

const ROW_HOVER = "has-[a:hover]:bg-control transition-colors";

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
  <DrillSource slot={label}>
    <div
      className={`relative grid min-h-11 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-6 rounded-md px-2 py-2 ${ROW_RULE} ${link ? ROW_HOVER : ""}`}
      {...pointHandlers(mark)}
    >
      <dt className="min-w-0 text-sm">
        <span className="text-muted-foreground">
          {link ? (
            <RowLink link={link} slot={label}>
              {label}
            </RowLink>
          ) : (
            label
          )}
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
  </DrillSource>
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
  link: FigureLink | undefined;
  mark: BandMark | null;
}

/** Figures of one kind side by side as bars; each row leads to its persons. */
const Bars = ({ rows, label }: { rows: readonly Bar[]; label: string }) => (
  <ul aria-label={label} className="m-0 flex list-none flex-col p-0">
    {rows.map((row) => {
      const slot = `${label}:${row.key}`;
      return (
        <DrillSource key={row.key} slot={slot}>
          <li
            className={`relative grid min-h-9 grid-cols-[minmax(0,11rem)_minmax(0,1fr)_3.5rem] items-center gap-x-4 text-sm ${ROW_BOX} ${ROW_HOVER}`}
            {...pointHandlers(row.mark)}
          >
            <span className="truncate" title={row.fullLabel}>
              {row.link ? (
                <RowLink link={row.link} slot={slot}>
                  {row.label}
                </RowLink>
              ) : (
                row.label
              )}
            </span>
            <span aria-hidden="true" className="bg-muted h-1.5 rounded-full">
              <span
                className="bg-muted-foreground/45 block h-full rounded-full"
                style={{ width: `${Math.max(row.share * 100, 1)}%` }}
              />
            </span>
            <span className="text-end tabular-nums">{row.value}</span>
          </li>
        </DrillSource>
      );
    })}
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
      <DrillSource key={figure.key} slot={figure.key}>
        <div
          className={`relative flex flex-col-reverse justify-end gap-1 py-1 ${ROW_BOX} ${figure.link ? ROW_HOVER : ""}`}
        >
          <dt className="text-muted-foreground text-sm">{figure.label}</dt>
          <dd className="font-display m-0 text-3xl leading-tight font-semibold tracking-tight tabular-nums">
            {figure.link ? (
              <RowLink link={figure.link} slot={figure.key}>
                {figure.value}
              </RowLink>
            ) : (
              figure.value
            )}
          </dd>
        </div>
      </DrillSource>
    ))}
  </dl>
);

/**
 * A figure that counts persons is a filter of the persons register: its
 * number is what the filter lets through, a click sets exactly it, and
 * pointing at it ticks those persons' births on the band.
 */
interface Counted {
  count: number;
  /** None where the list cannot be asked for exactly these. */
  link: FigureLink | undefined;
  mark: BandMark;
}

/**
 * The most frequent values of one register field, counted the way its
 * filter counts (a place holds the births of every place inside it); with
 * `among`, only values some row has itself, so a region does not outrank
 * the towns in it.
 */
const topValues = (
  rows: readonly PersonRow[],
  field: FilterField<PersonRow> | undefined,
  locale: string,
  among?: (row: PersonRow) => string | null
): string[] => {
  if (field?.kind !== "values") {
    return [];
  }
  const own = among ? new Set(rows.map(among)) : null;
  return facetOptions(rows, field, locale)
    .filter(
      (option) =>
        option.value !== EMPTY_VALUE && (own?.has(option.value) ?? true)
    )
    .slice(0, TOP_ROWS)
    .map((option) => option.value);
};

const COVERAGE = [
  ["birthDate", "withBirthDate"],
  ["hasParents", "withParents"],
  ["hasSources", "withSources"],
  ["hasPortrait", "withPortrait"],
] as const;

/**
 * Every figure the persons register can show, worked out once per tree:
 * the register's own rows and fields, so each count is what its filter
 * lets through there.
 */
const usePersonFigures = (rows: readonly PersonRow[], isNarrowed: boolean) => {
  const { filters: active } = useFamilyFilter().context;
  // Somebody has several given names, and the list is asked for one set of
  // them: "Maria" among the Annas would show every Maria.
  const isNameTaken =
    isNarrowed && active.some(({ field }) => field === "givenName");
  const { t } = useTranslation("registers");
  const labels = useLabels();
  const locale = useLocale();
  return useMemo(() => {
    const fields = personFilterFields(
      t,
      (placeId) => labels.place(placeId),
      OPENED_AT
    );
    const counted = (filters: ActiveFilter[]): Counted => {
      const found = applyFilters(rows, fields, filters);
      return {
        count: found.length,
        link: personsWith(filters, isNarrowed),
        mark: { personIds: found.map((row) => row.id), span: null },
      };
    };
    const ranked = (
      fieldId: string,
      among?: (row: PersonRow) => string | null
    ) =>
      topValues(
        rows,
        fields.find((field) => field.id === fieldId),
        locale,
        among
      ).map((value) => ({ value, ...counted(valueIs(fieldId, value)) }));
    return {
      coverage: COVERAGE.map(([field, label]) => ({
        label,
        ...counted([{ field, kind: "flag", value: true }]),
      })),
      givenNames: ranked("givenName").map((name) =>
        isNameTaken ? { ...name, link: undefined } : name
      ),
      living: counted(valueIs("status", "living")),
      places: ranked("birthPlace", (row) => row.birthPlaceId),
      persons: rows.length,
      sexes: SEXES.map((sex) => ({
        sex,
        ...counted(valueIs("sex", sex)),
      })).filter((entry) => entry.count > 0),
      surnames: ranked("surname"),
    };
  }, [rows, isNarrowed, isNameTaken, t, labels, locale]);
};

/** Ranked values as bars of one scale, the most frequent filling its bar. */
const rankedBars = (
  rows: readonly (Counted & { value: string })[],
  number: (value: number) => string,
  labelOf: (value: string) => { label: string; fullLabel?: string } = (
    value
  ) => ({ label: value })
): Bar[] => {
  const most = Math.max(1, ...rows.map((row) => row.count));
  return rows.map((row) => ({
    ...labelOf(row.value),
    key: row.value,
    link: row.link,
    mark: row.mark,
    share: row.count / most,
    value: number(row.count),
  }));
};

const implexChip = (id: string) => (
  <li className="min-w-0" key={id}>
    <PersonChip className="py-1" morphSlot={`${SLOT}-implex`} personId={id} />
  </li>
);

const IMPLEX_LIST = "m-0 -mx-2 grid list-none p-0";

/** Ancestors who stand more than once, the first few named, the rest folded. */
const ImplexPersons = ({ personIds }: { personIds: readonly string[] }) => {
  const { t } = useTranslation("shell");
  const [open, setOpen] = useState(false);
  const rest = personIds.length - IMPLEX_SHOWN;
  return (
    <div className="flex flex-col gap-1 pt-2">
      <ul className={IMPLEX_LIST}>
        {personIds.slice(0, IMPLEX_SHOWN).map(implexChip)}
      </ul>
      {rest > 0 ? (
        <Collapsible onOpenChange={setOpen} open={open}>
          <CollapsiblePanel hiddenUntilFound>
            <ul className={IMPLEX_LIST}>
              {personIds.slice(IMPLEX_SHOWN).map(implexChip)}
            </ul>
          </CollapsiblePanel>
          <CollapsibleTrigger className="hover:bg-control text-muted-foreground -mx-1.5 mt-1 flex min-h-9 items-center gap-1.5 rounded-md px-1.5 text-start text-sm">
            <ChevronRightIcon
              aria-hidden="true"
              className="urahn-disclosure size-4 shrink-0"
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

/** A person a figure is about, named under its label. */
const aboutPerson = (personId: string, slot: string) => (
  <PersonChip inline morphSlot={`${SLOT}-${slot}`} personId={personId} />
);

/**
 * Everything the tree lets count, in one place: how large the family is,
 * the band through time, lives and families, names and places, how much is
 * recorded, and the ancestry of the home person. Each figure that counts
 * persons leads to the list showing exactly those persons. While "Familie"
 * is narrowed by a search or a filter, the same can be counted for those it
 * lets through; opened, the page counts everybody.
 */
// The page is one long list of blocks; splitting it would only move it.
// oxlint-disable-next-line max-lines-per-function, complexity
const Numbers = () => {
  const { t } = useTranslation("shell");
  const locale = useLocale();
  const labels = useLabels();
  const everybody = useSnapshot();
  const { matching, rows } = useFamilyFilter();
  const [asked, setAsked] = useState(false);
  const isFiltered = matching.length < rows.length;
  const isNarrowed = asked && isFiltered;
  const snapshot = useMemo(
    () =>
      isNarrowed
        ? narrowedTo(everybody, new Set(matching.map(({ id }) => id)))
        : everybody,
    [everybody, isNarrowed, matching]
  );
  // Seen from one person, everybody counts: a filter would tear holes.
  const homeId = isNarrowed ? null : homePersonOf(snapshot);
  const figures = useTreeFigures(snapshot, homeId);
  const people = usePersonFigures(isNarrowed ? matching : rows, isNarrowed);
  const number = (value: number) => value.toLocaleString(locale);
  const years = (count: number) => t("numbers.years", { count });

  if (everybody.persons.size === 0) {
    return (
      <Page title={t("numbers.title")}>
        <Empty>
          <EmptyHeader>
            <EmptyPicture motif="numbers" />
            <EmptyTitle>{t("numbers.title")}</EmptyTitle>
            <EmptyDescription>{t("numbers.empty")}</EmptyDescription>
          </EmptyHeader>
        </Empty>
      </Page>
    );
  }

  const sexLabels: Record<Sex, string> = {
    F: t("numbers.women"),
    M: t("numbers.men"),
    U: t("numbers.sexUnknown"),
    X: t("domain:sex.X"),
  };
  // Rounded down, so 100 % means that nothing is missing.
  const coverageBars: Bar[] = people.coverage.map((entry) => {
    const share =
      Math.floor((entry.count / Math.max(1, people.persons)) * PERCENT) /
      PERCENT;
    return {
      key: entry.label,
      label: t(`numbers.${entry.label}`),
      link: entry.link,
      mark: entry.mark,
      share,
      value: share.toLocaleString(locale, {
        maximumFractionDigits: 0,
        style: "percent",
      }),
    };
  });

  const { largestFamily, ancestors, implex } = figures;
  const { living, sexes } = people;

  return (
    <Page
      actions={
        isFiltered ? (
          <SegmentedControl
            aria-label={t("numbers.among")}
            onValueChange={(value) => {
              setAsked(value === "filtered");
            }}
            value={isNarrowed ? "filtered" : "all"}
          >
            <SegmentedControlIndicator />
            <SegmentedControlItem value="all">
              {t("numbers.amongAll")}
            </SegmentedControlItem>
            <SegmentedControlItem value="filtered">
              {t("numbers.amongFiltered", { count: matching.length })}
            </SegmentedControlItem>
          </SegmentedControl>
        ) : null
      }
      title={t("numbers.title")}
    >
      <div className="mx-auto flex w-full max-w-4xl flex-col gap-14 pb-12">
        <KeyFigures
          figures={[
            {
              key: "persons",
              label: t("numbers.persons"),
              link: isNarrowed ? personsWith([], true) : ALL_PERSONS,
              value: number(snapshot.persons.size),
            },
            {
              key: "families",
              label: t("numbers.familyCount"),
              link: familiesOf(isNarrowed),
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
            <FamilyBandChart
              compact
              isNarrowed={isNarrowed}
              of={snapshot}
              showUndated
            />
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
                  label={sexLabels[entry.sex]}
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
                  about={aboutPerson(figures.earliest.personId, "earliest")}
                  label={t("numbers.earliest")}
                  value={labels.year(figures.earliest.year)}
                />
              ) : null}
              {figures.longestLife ? (
                <Row
                  about={aboutPerson(figures.longestLife.personId, "longest")}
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
                  about={aboutPerson(figures.oldestLiving.personId, "oldest")}
                  label={withRecorded(
                    t,
                    t("numbers.oldestLiving"),
                    figures.oldestLiving
                  )}
                  mark={lifeMark(figures.oldestLiving)}
                  value={years(figures.oldestLiving.years)}
                />
              ) : null}
              {figures.youngestLiving &&
              figures.youngestLiving.personId !==
                figures.oldestLiving?.personId ? (
                <Row
                  about={aboutPerson(
                    figures.youngestLiving.personId,
                    "youngest"
                  )}
                  label={withRecorded(
                    t,
                    t("numbers.youngestLiving"),
                    figures.youngestLiving
                  )}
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
                      to: { id: homeId, mode: "fan", view: "family" },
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
            <Bars
              label={t("numbers.surnames")}
              rows={rankedBars(people.surnames, number)}
            />
          </Block>
          <Block title={t("numbers.givenNames")}>
            <Bars
              label={t("numbers.givenNames")}
              rows={rankedBars(people.givenNames, number)}
            />
          </Block>
          <Block title={t("numbers.birthPlaces")}>
            <Bars
              label={t("numbers.birthPlaces")}
              rows={rankedBars(people.places, number, (placeId) => ({
                fullLabel: labels.place(placeId),
                label: labels.place(placeId, 1),
              }))}
            />
          </Block>
          <Block title={t("numbers.coverage")}>
            <Bars label={t("numbers.coverage")} rows={coverageBars} />
          </Block>
        </div>
      </div>
    </Page>
  );
};

export const NumbersView = () => {
  const rootId = useTreeRootId();
  return (
    <FamilyFilterProvider rootId={rootId}>
      <Numbers />
    </FamilyFilterProvider>
  );
};
