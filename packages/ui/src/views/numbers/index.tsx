import { birthYears, personsNamed, upcomingAnniversaries } from "@urahn/core";
import type { NamePart, PersonYears } from "@urahn/core";
import { ChartColumnIcon } from "lucide-react";
import { useMemo } from "react";
import type { HTMLAttributes, ReactNode } from "react";

import { VirtualList } from "../../components/data-table/virtual-list";
import { MorphLink } from "../../components/morph";
import { EmptyState, Page, Section } from "../../components/page";
import { PersonChip } from "../../components/person-chip";
import { useLocale, useTranslation } from "../../i18n";
import { useLabels } from "../../lib/labels";
import { useSnapshot } from "../../state/app";
import { formatRoute } from "../../state/router";
import { FamilyBandChart } from "../overview/band";
import {
  ancestorsLabel,
  homeIdOf,
  useTreeFigures,
} from "../overview/figure-list";
import { pointHandlers } from "../overview/point";
import { UPCOMING_DAYS, UpcomingRow } from "../overview/upcoming";

const SLOT = "numbers";
/** One line of the list of dates, in pixels. */
const DATE_ROW = 40;
/** Up to this many dates stand in the page; more scroll in a box. */
const DATES_INLINE = 12;
/** Ancestors who stand twice, named before the list is left to a count. */
const IMPLEX_SHOWN = 24;

interface RowProps extends HTMLAttributes<HTMLDivElement> {
  label: string;
  children: ReactNode;
}

/** A figure as a line: what it is on the left, the value on the right. */
const Row = ({ label, children, ...events }: RowProps) => (
  <div
    className="border-border flex min-h-10 flex-wrap items-center justify-between gap-x-4 border-b py-1.5 last:border-b-0"
    {...events}
  >
    <dt className="text-muted-foreground text-sm">{label}</dt>
    <dd className="flex min-w-0 items-center gap-2 text-sm tabular-nums">
      {children}
    </dd>
  </div>
);

interface PersonValueProps {
  personId: string;
  value: string;
  /** The row's own place, since one person may stand in several rows. */
  slot: string;
}

const PersonValue = ({ personId, value, slot }: PersonValueProps) => (
  <>
    <PersonChip
      className="min-w-0"
      inline
      morphSlot={`${SLOT}-${slot}`}
      personId={personId}
    />
    <span className="font-medium">{value}</span>
  </>
);

/** A life on the band: its years shaded, its birth ticked. */
const lifeMark = ({ span }: PersonYears) => ({ births: [span[0]], span });

interface BarsProps {
  rows: readonly [name: string, count: number][];
  label: string;
  /** Which name the rows count; pointing at one ticks its bearers' births. */
  part: NamePart;
}

/** Names with how often they occur, as bars of one scale. */
const Bars = ({ rows, label, part }: BarsProps) => {
  const locale = useLocale();
  const snapshot = useSnapshot();
  const most = Math.max(1, ...rows.map(([, count]) => count));
  return (
    <ul aria-label={label} className="flex flex-col gap-1.5">
      {rows.map(([name, count]) => (
        <li
          className="grid grid-cols-[minmax(0,8rem)_minmax(0,1fr)_3rem] items-center gap-3 text-sm"
          key={name}
          {...pointHandlers({
            births: birthYears(snapshot, personsNamed(snapshot, part, name)),
            span: null,
          })}
        >
          <span className="truncate">{name}</span>
          <span
            className="bg-muted-foreground/30 h-2 rounded-full"
            style={{ width: `${(count / most) * 100}%` }}
          />
          <span className="text-muted-foreground text-end tabular-nums">
            {count.toLocaleString(locale)}
          </span>
        </li>
      ))}
    </ul>
  );
};

const Block = ({ title, children }: { title: string; children: ReactNode }) => (
  <Section title={title}>
    <dl className="flex flex-col">{children}</dl>
  </Section>
);

/** All dates of the next weeks, in a box of its own once there are many. */
const Dates = () => {
  const { t } = useTranslation("shell");
  const snapshot = useSnapshot();
  const rows = useMemo(
    () => upcomingAnniversaries(snapshot, UPCOMING_DAYS),
    [snapshot]
  );
  if (rows.length === 0) {
    return (
      <p className="text-muted-foreground text-sm">{t("numbers.noUpcoming")}</p>
    );
  }
  if (rows.length <= DATES_INLINE) {
    return (
      <ul className="-mx-2 flex flex-col">
        {rows.map((row) => (
          <li key={row.eventId}>
            <UpcomingRow row={row} />
          </li>
        ))}
      </ul>
    );
  }
  return (
    <div className="border-border -mx-2 h-96 rounded-lg border">
      <VirtualList
        itemHeight={DATE_ROW}
        itemKey={(row) => row.eventId}
        items={rows}
        label={t("numbers.upcoming")}
        renderItem={(row) => <UpcomingRow row={row} />}
      />
    </div>
  );
};

/**
 * Everything the tree lets count, in one place: how large the family is,
 * its lives and families, names, the band through time and every date of
 * the next weeks. What the overview draws for the day comes from here.
 */
export const NumbersView = () => {
  const { t } = useTranslation("shell");
  const locale = useLocale();
  const labels = useLabels();
  const snapshot = useSnapshot();
  const homeId = homeIdOf(snapshot);
  const figures = useTreeFigures(homeId);
  const number = (value: number) => value.toLocaleString(locale);
  const years = (count: number) => t("numbers.years", { count });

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

  return (
    <Page title={t("numbers.title")}>
      <div className="mx-auto flex max-w-4xl flex-col gap-12">
        <Section title={t("numbers.band")}>
          <FamilyBandChart showUndated />
        </Section>
        <div className="grid gap-x-12 gap-y-10 md:grid-cols-2">
          <Block title={t("numbers.size")}>
            <Row label={t("numbers.persons")}>
              {number(snapshot.persons.size)}
            </Row>
            <Row label={t("numbers.familyCount")}>
              {number(snapshot.families.size)}
            </Row>
            <Row label={t("numbers.generations")}>
              {number(figures.generations)}
            </Row>
            <Row label={t("numbers.surnameCount")}>
              {number(figures.surnames.count)}
            </Row>
            {figures.earliest ? (
              <Row label={t("numbers.span")}>
                {t("numbers.spanValue", {
                  from: String(figures.earliest.year),
                })}
              </Row>
            ) : null}
            <Row label={t("numbers.living")}>{number(figures.living)}</Row>
          </Block>
          <Block title={t("numbers.life")}>
            {figures.longestLife ? (
              <Row
                label={t("numbers.longestLife")}
                {...pointHandlers(lifeMark(figures.longestLife))}
              >
                <PersonValue
                  personId={figures.longestLife.personId}
                  slot="longest"
                  value={years(figures.longestLife.years)}
                />
              </Row>
            ) : null}
            {figures.averageLife ? (
              <Row label={t("numbers.averageLife")}>
                {years(figures.averageLife.years)}
              </Row>
            ) : null}
            {figures.oldestLiving ? (
              <Row
                label={t("numbers.oldestLiving")}
                {...pointHandlers(lifeMark(figures.oldestLiving))}
              >
                <PersonValue
                  personId={figures.oldestLiving.personId}
                  slot="oldest"
                  value={years(figures.oldestLiving.years)}
                />
              </Row>
            ) : null}
            {figures.youngestLiving &&
            figures.youngestLiving.personId !==
              figures.oldestLiving?.personId ? (
              <Row
                label={t("numbers.youngestLiving")}
                {...pointHandlers(lifeMark(figures.youngestLiving))}
              >
                <PersonValue
                  personId={figures.youngestLiving.personId}
                  slot="youngest"
                  value={years(figures.youngestLiving.years)}
                />
              </Row>
            ) : null}
          </Block>
          <Block title={t("numbers.families")}>
            {figures.averageChildren ? (
              <Row label={t("numbers.averageChildren")}>
                {figures.averageChildren.children.toLocaleString(locale, {
                  maximumFractionDigits: 1,
                })}
              </Row>
            ) : null}
            {figures.largestFamily ? (
              <Row
                label={t("numbers.largestFamily")}
                {...pointHandlers({
                  births: birthYears(snapshot, figures.largestFamily.childIds),
                  span: figures.largestFamily.span,
                })}
              >
                <MorphLink
                  className="inline-block no-underline hover:underline"
                  id={figures.largestFamily.familyId}
                  section="families"
                  slot={`${SLOT}-family`}
                >
                  {figures.largestFamily.partnerIds
                    .map((id) => labels.person(id))
                    .join(" & ")}
                </MorphLink>
                <span className="font-medium">
                  {t("numbers.children", {
                    count: figures.largestFamily.children,
                  })}
                </span>
              </Row>
            ) : null}
          </Block>
          {homeId && (figures.ancestors || figures.implex) ? (
            <Section
              title={t("numbers.fromHome", { name: labels.person(homeId) })}
            >
              <dl className="flex flex-col">
                {figures.ancestors ? (
                  <Row label={ancestorsLabel(t, figures.ancestors.generation)}>
                    <a
                      className="no-underline hover:underline"
                      href={formatRoute({
                        id: homeId,
                        mode: "fan",
                        view: "tree",
                      })}
                    >
                      {t("overview.figures.ancestorsValue", {
                        known: number(figures.ancestors.known),
                        possible: number(figures.ancestors.possible),
                      })}
                    </a>
                  </Row>
                ) : null}
              </dl>
              {figures.implex ? (
                <div className="flex flex-col gap-2">
                  <p className="text-sm">
                    <span className="font-medium">{t("numbers.implex")}: </span>
                    {t("numbers.implexText", {
                      count: figures.implex.personIds.length,
                      times: figures.implex.times,
                    })}
                  </p>
                  <div className="-mx-2 flex flex-wrap gap-x-1">
                    {figures.implex.personIds
                      .slice(0, IMPLEX_SHOWN)
                      .map((id) => (
                        <PersonChip
                          className="py-1"
                          key={id}
                          morphSlot={`${SLOT}-implex`}
                          personId={id}
                        />
                      ))}
                  </div>
                  {figures.implex.personIds.length > IMPLEX_SHOWN ? (
                    <p className="text-muted-foreground text-xs">
                      {t("overview.figures.more", {
                        count: figures.implex.personIds.length - IMPLEX_SHOWN,
                      })}
                    </p>
                  ) : null}
                </div>
              ) : null}
            </Section>
          ) : null}
          <Section title={t("numbers.surnames")}>
            <Bars
              label={t("numbers.surnames")}
              part="surname"
              rows={figures.surnames.top}
            />
          </Section>
          <Section title={t("numbers.givenNames")}>
            <Bars
              label={t("numbers.givenNames")}
              part="given"
              rows={figures.givenNames}
            />
          </Section>
        </div>
        <Section title={t("numbers.upcoming")}>
          <Dates />
        </Section>
      </div>
    </Page>
  );
};
