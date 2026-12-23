import { Button } from "@ui-sdk/react/button";
import { adoptRelative, findingsOf } from "@urahn/core";
import type {
  RecordPerson,
  ResearchFinding,
  ResearchMatch,
  ResearchNotice,
  ResearchWitness,
} from "@urahn/core";
import {
  CheckIcon,
  EqualNotIcon,
  NewspaperIcon,
  TriangleAlertIcon,
} from "lucide-react";
import { useId, useMemo } from "react";

import { OutboundMark } from "../../../components/outbound";
import { PersonChip } from "../../../components/person-chip";
import { useLocale, useTranslation } from "../../../i18n";
import type { Locale } from "../../../i18n";
import { formatDateValue } from "../../../lib/labels";
import { run } from "../../../lib/run";
import { mutate, useSnapshot } from "../../../state/app";
import { issueText } from "./issue";
import { Reasons } from "./reasons";

const nameOf = ({ given, surname }: RecordPerson, unnamed: string): string =>
  [given, surname].filter(Boolean).join(" ") || unnamed;

/** "* 1770, Lindenau, Sachsen · † 4.5.1830" */
const lifeOf = ({ birth, death }: RecordPerson, locale: Locale): string =>
  [
    { fact: birth, sign: "*" },
    { fact: death, sign: "†" },
  ]
    .map(({ fact, sign }) => {
      const text = [formatDateValue(fact.date, locale, "short"), fact.place]
        .filter(Boolean)
        .join(", ");
      return text && `${sign} ${text}`;
    })
    .filter(Boolean)
    .join(" · ");

const EntryLink = ({ entry }: { entry: RecordPerson }) => (
  <a
    className="text-primary inline-flex items-center gap-1 text-sm no-underline hover:underline"
    href={entry.url}
    rel="noopener noreferrer"
    target="_blank"
  >
    {entry.id}
    <OutboundMark />
  </a>
);

interface FindingRowProps {
  finding: ResearchFinding;
  match: ResearchMatch;
  personId: string;
}

/** A relative the entry names: to take over, or why there is nothing to do. */
const FindingRow = ({ finding, match, personId }: FindingRowProps) => {
  const { t } = useTranslation("persons");
  const locale = useLocale();
  const snapshot = useSnapshot();
  const { person, relation } = finding.relative;
  const name = nameOf(person, t("common:unnamedPerson"));
  const life = lifeOf(person, locale);
  const adopt = async () => {
    await run(
      async () =>
        await mutate((tx) =>
          adoptRelative(tx, snapshot, personId, match.record, finding.relative)
        ),
      { success: t("find.adopted", { name }) }
    );
  };
  return (
    <li className="border-border flex flex-wrap items-center gap-x-4 gap-y-1 border-t py-2">
      <div className="flex min-w-0 flex-1 basis-60 flex-col">
        <span className="text-muted-foreground text-xs">
          {t(`find.relation.${relation}`, { context: person.sex })}
        </span>
        <span className="flex flex-wrap items-baseline gap-x-3">
          <span className="font-medium">{name}</span>
          <EntryLink entry={person} />
        </span>
        {life ? (
          <span className="text-muted-foreground text-sm">{life}</span>
        ) : null}
        {finding.doubts.map((doubt) => (
          <span className="flex items-center gap-1.5 text-sm" key={doubt}>
            <TriangleAlertIcon
              aria-hidden="true"
              className="text-warning size-4 shrink-0"
            />
            {t(`find.doubt.${doubt}`)}
          </span>
        ))}
      </div>
      {finding.personId ? (
        <div className="flex flex-col text-sm">
          <span className="text-muted-foreground text-xs">
            {t(`find.state.${finding.state}`)}
          </span>
          <PersonChip className="-ms-2" personId={finding.personId} />
        </div>
      ) : (
        <Button aria-label={t("find.adoptLabel", { name })} onClick={adopt}>
          {t("common:actions.apply")}
        </Button>
      )}
    </li>
  );
};

interface FoundEntryProps {
  match: ResearchMatch;
  /** The notices of the same search, which the entry was held against. */
  notices: readonly ResearchNotice[];
  personId: string;
}

/**
 * An entry that may be about the person: first why it may be them and what
 * speaks against it, then what it knows that the tree does not.
 */
export const FoundEntry = ({ match, notices, personId }: FoundEntryProps) => {
  const { t } = useTranslation("persons");
  const snapshot = useSnapshot();
  const locale = useLocale();
  const id = useId();
  const { person, relatives, site } = match.record;
  const findings = useMemo(
    () => findingsOf(snapshot, personId, match.record),
    [snapshot, personId, match.record]
  );
  const life = lifeOf(person, locale);
  const said = (verdict: ResearchWitness["verdict"]): string[] =>
    match.witnesses
      .filter((witness) => witness.verdict === verdict)
      .map(({ passageId, reason }) => {
        const passage = notices.find(
          (notice) => notice.passage.id === passageId
        )?.passage;
        return passage ? `${issueText(passage, locale)}: ${reason}` : reason;
      });
  return (
    <section
      aria-labelledby={id}
      className="border-border flex flex-col gap-3 rounded-xl border p-4"
    >
      <div className="flex flex-col gap-0.5">
        <span className="text-muted-foreground text-xs">
          {t(`find.confidence.${match.confidence}`, { site })}
        </span>
        <div className="flex flex-wrap items-baseline gap-x-3">
          <h3 className="m-0 text-base font-semibold" id={id}>
            {nameOf(person, t("common:unnamedPerson"))}
          </h3>
          <EntryLink entry={person} />
        </div>
        {life ? (
          <p className="text-muted-foreground m-0 text-sm">{life}</p>
        ) : null}
      </div>
      <Reasons
        icon={CheckIcon}
        label={t("find.agrees")}
        reasons={match.agrees}
        tone="text-primary"
      />
      <Reasons
        icon={EqualNotIcon}
        label={t("find.differs")}
        reasons={match.differs}
        tone="text-muted-foreground"
      />
      <Reasons
        icon={TriangleAlertIcon}
        label={t("find.objections")}
        reasons={match.objections}
        tone="text-warning"
      />
      <Reasons
        icon={NewspaperIcon}
        label={t("find.notice.supports")}
        reasons={said("supports")}
        tone="text-primary"
      />
      <Reasons
        icon={NewspaperIcon}
        label={t("find.notice.contradicts")}
        reasons={said("contradicts")}
        tone="text-warning"
      />
      {findings.length > 0 ? (
        <ul
          aria-label={t("find.missing")}
          className="m-0 flex list-none flex-col p-0"
        >
          {findings.map((finding) => (
            <FindingRow
              finding={finding}
              key={finding.relative.person.id}
              match={match}
              personId={personId}
            />
          ))}
        </ul>
      ) : (
        <p className="text-muted-foreground m-0 text-sm">
          {t(relatives.length > 0 ? "find.complete" : "find.noRelatives")}
        </p>
      )}
    </section>
  );
};
