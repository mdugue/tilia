import { Button } from "@ui-sdk/react/button";
import { CircleCheckIcon, FilterXIcon } from "lucide-react";
import { useMemo, useState } from "react";

import { EmptyState, Page } from "../../components/page";
import { useTranslation } from "../../i18n";
import { useLabels } from "../../lib/labels";
import { useOpenProject, useSnapshot } from "../../state/app";
import { IssueList } from "./issue-list";
import {
  countByCode,
  countBySeverity,
  EMPTY_FILTER,
  filterIssues,
  flattenGroups,
  groupIssues,
  toSanityOptions,
  withoutIgnored,
} from "./logic";
import type { IssueFilter } from "./logic";
import { toggleIssueIgnored, useSanityStore } from "./store";
import { SanityToolbar } from "./toolbar";
import { useSanityIssues } from "./use-issues";

const NO_IGNORED: string[] = [];

/** Plausibility checks with filters, grouping and per-project ignores. */
export const SanityView = () => {
  const { t } = useTranslation("sanity");
  const snapshot = useSnapshot();
  const labels = useLabels();
  const projectId = useOpenProject().ref.id;
  const thresholds = useSanityStore((state) => state.thresholds);
  const includeMissingSources = useSanityStore(
    (state) => state.includeMissingSources
  );
  const includeDuplicates = useSanityStore((state) => state.includeDuplicates);
  const groupMode = useSanityStore((state) => state.groupMode);
  const ignoredIds = useSanityStore(
    (state) => state.ignored[projectId] ?? NO_IGNORED
  );
  const [filter, setFilter] = useState<IssueFilter>(EMPTY_FILTER);
  const [showIgnored, setShowIgnored] = useState(false);

  const options = useMemo(
    () =>
      toSanityOptions({ includeDuplicates, includeMissingSources, thresholds }),
    [includeDuplicates, includeMissingSources, thresholds]
  );
  const { issues, pending } = useSanityIssues(snapshot, options);
  const ignored = useMemo(() => new Set(ignoredIds), [ignoredIds]);
  const listed = useMemo(
    () => withoutIgnored(issues, ignored, showIgnored),
    [issues, ignored, showIgnored]
  );
  const rows = useMemo(() => {
    const nameOf = (personId: string) => labels.person(personId);
    return flattenGroups(
      groupIssues(filterIssues(listed, filter, nameOf), groupMode, nameOf)
    );
  }, [listed, filter, groupMode, labels]);
  const ignoredCount = issues.filter((issue) => ignored.has(issue.id)).length;

  let body = (
    <IssueList
      ignored={ignored}
      onToggleIgnored={(issueId) => {
        toggleIssueIgnored(projectId, issueId);
      }}
      rows={rows}
    />
  );
  if (pending && issues.length === 0) {
    body = (
      <output className="text-muted-foreground block px-4 py-12 text-center">
        {t("running")}
      </output>
    );
  } else if (listed.length === 0) {
    body = (
      <EmptyState
        description={
          ignoredCount > 0
            ? t("allClear.ignoredHint", { count: ignoredCount })
            : t("allClear.hint")
        }
        icon={<CircleCheckIcon />}
        title={t("allClear.title")}
      />
    );
  } else if (rows.length === 0) {
    body = (
      <EmptyState
        action={
          <Button
            onClick={() => {
              setFilter(EMPTY_FILTER);
            }}
          >
            <FilterXIcon aria-hidden="true" />
            {t("noMatch.reset")}
          </Button>
        }
        description={t("noMatch.hint")}
        title={t("noMatch.title")}
      />
    );
  }

  return (
    <Page
      subtitle={
        pending
          ? t("running")
          : t("subtitle", {
              count: listed.length,
              persons: t("subtitlePersons", { count: snapshot.persons.size }),
            })
      }
      title={t("title")}
      toolbar={
        <SanityToolbar
          codes={countByCode(listed)}
          counts={countBySeverity(listed)}
          filter={filter}
          ignoredCount={ignoredCount}
          onFilterChange={setFilter}
          onShowIgnoredChange={setShowIgnored}
          showIgnored={showIgnored}
        />
      }
      variant="flush"
    >
      {body}
    </Page>
  );
};
