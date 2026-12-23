import { Button } from "@ui-sdk/react/button";
import {
  ChildTies,
  familiesOfCouple,
  formatSanityIssue,
  mergeFamilies,
  sanityCodeLabel,
  tieClashesOf,
} from "@urahn/core";
import type { SanityIssue } from "@urahn/core";
import {
  EyeIcon,
  EyeOffIcon,
  FileTextIcon,
  GitCompareArrowsIcon,
  ImagesIcon,
  MergeIcon,
  UsersIcon,
} from "lucide-react";
import { useMemo, useRef } from "react";
import type { ReactNode } from "react";

import { useRowGlide } from "../../components/data-table/row-glide";
import { useListVirtualizer } from "../../components/data-table/use-list-virtualizer";
import { askTies } from "../../components/editors/child-ties";
import { openPerson } from "../../components/morph";
import { PersonChip } from "../../components/person-chip";
import { useLocale, useTranslation } from "../../i18n";
import { useLabels } from "../../lib/labels";
import { run } from "../../lib/run";
import { mutate, useSnapshot } from "../../state/app";
import { navigate } from "../../state/router";
import { showMissingMedia } from "../media/filters";
import { comparisonOf } from "./compare";
import type { IssueGroup, ListRow } from "./logic";
import { openMergeDialog } from "./merge-dialog";
import { SeverityIcon } from "./severity";

const HEADER_HEIGHT = 44;
const ISSUE_HEIGHT = 132;
const OVERSCAN = 8;

const GroupHeader = ({ group }: { group: IssueGroup }) => {
  const { t } = useTranslation("sanity");
  let title = <span className="font-semibold">{t("group.noPerson")}</span>;
  if (group.severity !== null) {
    title = (
      <span className="flex items-center gap-2 font-semibold">
        <SeverityIcon severity={group.severity} />
        {t(`severityTitle.${group.severity}`)}
      </span>
    );
  } else if (group.personId !== null) {
    title = (
      <PersonChip
        className="-ms-2"
        morphSlot="issue-group"
        personId={group.personId}
      />
    );
  }
  return (
    <div className="flex items-center gap-2 pt-3 pb-1">
      <h2 className="min-w-0 text-sm">{title}</h2>
      <span className="text-muted-foreground text-xs tabular-nums">
        {group.issues.length}
      </span>
    </div>
  );
};

interface IgnoreToggleProps {
  ignored: boolean;
  /** What the button says while the finding is shown. */
  label: string;
  onToggle: () => void;
}

/** Hides a finding, or shows it again. */
export const IgnoreToggle = ({
  ignored,
  label,
  onToggle,
}: IgnoreToggleProps) => {
  const { t } = useTranslation("sanity");
  return (
    <Button data-variant="ghost" onClick={onToggle}>
      {ignored ? (
        <EyeIcon aria-hidden="true" />
      ) : (
        <EyeOffIcon aria-hidden="true" />
      )}
      {ignored ? t("actions.restore") : label}
    </Button>
  );
};

interface IssueCardProps {
  issue: SanityIssue;
  ignored: boolean;
  onToggleIgnored: (issueId: string) => void;
}

/** Makes one family of a couple's families; the oldest one stays. */
const MergeFamiliesButton = ({ couple }: { couple: [string, string] }) => {
  const { t } = useTranslation("sanity");
  const snapshot = useSnapshot();
  const labels = useLabels();
  const [first, second] = couple;
  const merge = async () => {
    const [keepId, ...others] = familiesOfCouple(snapshot, first, second);
    if (!keepId) {
      return;
    }
    const ties = await askTies(tieClashesOf(snapshot, keepId, others));
    if (!ties) {
      return;
    }
    await run(
      async () => {
        await mutate((tx) => {
          mergeFamilies(tx, snapshot, keepId, others, new ChildTies(ties));
        });
      },
      {
        success: t("mergeFamilies.done", {
          first: labels.person(first, "short"),
          second: labels.person(second, "short"),
        }),
      }
    );
  };
  return (
    <Button
      onClick={() => {
        void merge();
      }}
    >
      <MergeIcon aria-hidden="true" />
      {t("mergeFamilies.action")}
    </Button>
  );
};

export const IssueCard = ({
  issue,
  ignored,
  onToggleIgnored,
}: IssueCardProps) => {
  const { t } = useTranslation("sanity");
  const snapshot = useSnapshot();
  const locale = useLocale();
  const message = formatSanityIssue(issue, snapshot, locale);
  const check = sanityCodeLabel(issue.code, locale);
  const [primaryId, secondId] = issue.personIds;
  const { familyId } = issue;
  // A duplicate is about two records alike: neither is the one to show.
  const pair =
    issue.code === "duplicate_candidate" && primaryId && secondId
      ? { first: primaryId, second: secondId }
      : null;
  const couple: [string, string] | null =
    issue.code === "duplicate_family" && primaryId && secondId
      ? [primaryId, secondId]
      : null;
  // A finding between relatives is seen whole on their family's page; each
  // of them is still a link in the row above.
  const showProfile =
    primaryId !== undefined && !pair && !(familyId && secondId);
  return (
    <article
      className={`border-border bg-elevated flex flex-col gap-2 rounded-lg border p-3 ${ignored ? "opacity-60" : ""}`}
    >
      <div className="flex items-start gap-2">
        <span className="pt-0.5">
          <SeverityIcon severity={issue.severity} />
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="font-medium text-balance">{message.title}</h3>
          <p className="text-muted-foreground text-sm">{message.detail}</p>
        </div>
        {check === message.title ? null : (
          <span className="bg-muted text-muted-foreground hidden shrink-0 rounded-full px-2 py-0.5 text-xs sm:block">
            {check}
          </span>
        )}
      </div>
      <ul className="flex flex-wrap gap-1">
        {issue.personIds.map((personId) => (
          <li className="max-w-full min-w-0" key={personId}>
            <PersonChip
              className="bg-surface max-w-full"
              morphSlot={`issue:${issue.id}`}
              personId={personId}
            />
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap gap-2">
        {pair ? (
          <Button
            onClick={() => {
              openMergeDialog({
                ...comparisonOf(
                  snapshot,
                  pair.first,
                  pair.second,
                  locale,
                  t("common:unnamedPerson")
                ),
                isQuestion: !ignored,
              });
            }}
          >
            <GitCompareArrowsIcon aria-hidden="true" />
            {t("actions.compare")}
          </Button>
        ) : null}
        {couple ? <MergeFamiliesButton couple={couple} /> : null}
        {showProfile ? (
          <Button
            onClick={() => {
              openPerson(primaryId, `issue:${issue.id}`);
            }}
          >
            <FileTextIcon aria-hidden="true" />
            {t("actions.openPerson")}
          </Button>
        ) : null}
        {familyId ? (
          <Button
            onClick={() => {
              navigate({ id: familyId, view: "families" });
            }}
          >
            <UsersIcon aria-hidden="true" />
            {t("actions.openFamily")}
          </Button>
        ) : null}
        {issue.code === "media_files_missing" ? (
          <Button onClick={showMissingMedia}>
            <ImagesIcon aria-hidden="true" />
            {t("actions.openMedia")}
          </Button>
        ) : null}
        <IgnoreToggle
          ignored={ignored}
          label={t(pair ? "merge.different" : "actions.ignore")}
          onToggle={() => {
            onToggleIgnored(issue.id);
          }}
        />
      </div>
    </article>
  );
};

interface IssueListProps {
  rows: ListRow[];
  ignored: ReadonlySet<string>;
  onToggleIgnored: (issueId: string) => void;
  /** Changes when the findings are narrowed or grouped anew (`useRowGlide`). */
  glideKey?: unknown;
  /** Shown above the findings and scrolled with them. */
  lead?: ReactNode;
}

const LEAD_ROW: ListRow = { key: "lead", kind: "lead" };
const LEAD_HEIGHT = 220;

const rowHeight = (row: ListRow | undefined): number => {
  if (row?.kind === "lead") {
    return LEAD_HEIGHT;
  }
  return row?.kind === "header" ? HEADER_HEIGHT : ISSUE_HEIGHT;
};

/** Grouped findings; only the rows in view are mounted. */
export const IssueList = ({
  rows: findings,
  ignored,
  onToggleIgnored,
  glideKey,
  lead,
}: IssueListProps) => {
  const { t } = useTranslation("sanity");
  const scrollRef = useRef<HTMLDivElement>(null);
  useRowGlide(scrollRef, glideKey);
  const hasLead = Boolean(lead);
  // A new array refreshes the virtualizer, so it is built only when needed.
  const rows = useMemo(
    () => (hasLead ? [LEAD_ROW, ...findings] : findings),
    [hasLead, findings]
  );
  const virtualizer = useListVirtualizer({
    estimateSize: (index) => rowHeight(rows[index]),
    overscan: OVERSCAN,
    restoreKey: "sanity",
    items: rows,
    rowKey: (index) => rows[index]?.key ?? String(index),
    scrollRef,
  });
  return (
    <div className="urahn-scroll absolute inset-0" ref={scrollRef}>
      <ul
        aria-label={t("title")}
        className="relative mx-auto max-w-3xl"
        style={{ height: virtualizer.size }}
      >
        {virtualizer.items.map((item) => {
          const row = rows[item.index];
          if (!row) {
            return null;
          }
          let content: ReactNode = lead;
          if (row.kind === "header") {
            content = <GroupHeader group={row.group} />;
          } else if (row.kind === "issue") {
            content = (
              <IssueCard
                ignored={ignored.has(row.issue.id)}
                issue={row.issue}
                onToggleIgnored={onToggleIgnored}
              />
            );
          }
          return (
            <li
              className={`absolute inset-x-0 top-0 px-4 pb-2 md:px-6 ${row.kind === "lead" ? "pt-3" : ""}`}
              key={row.key}
              data-glide={row.key}
              ref={(element) => virtualizer.measure(item.index, element)}
              style={{ transform: `translateY(${item.start}px)` }}
            >
              {content}
            </li>
          );
        })}
      </ul>
    </div>
  );
};
