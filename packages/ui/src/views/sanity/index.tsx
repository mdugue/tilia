import { Button } from "@ui-sdk/react/button";
import { keptDetails } from "@urahn/core";
import { CircleCheckIcon, FilterXIcon } from "lucide-react";
import { useDeferredValue, useMemo, useState } from "react";

import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "../../components/empty";
import {
  updateRegisterFilter,
  useFilteredRows,
  useRegisterFilter,
} from "../../components/filters/store";
import { Page } from "../../components/page";
import { useLocale, useTranslation } from "../../i18n";
import { summarizeKept } from "../../lib/kept-structures";
import { useLabels } from "../../lib/labels";
import { useOpenProject, useSnapshot } from "../../state/app";
import { SANITY_REGISTER, sanityFilterFields, sanityPresets } from "./filters";
import { IssueList } from "./issue-list";
import { KeptDetails } from "./kept-details";
import {
  searchIssues,
  flattenGroups,
  groupIssues,
  toSanityOptions,
  withoutIgnored,
} from "./logic";
import { MergeDialog } from "./merge-dialog";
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
  const locale = useLocale();
  const state = useRegisterFilter(SANITY_REGISTER);
  const query = useDeferredValue(state.query);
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
  const nameOf = useMemo(
    () => (personId: string) => labels.person(personId),
    [labels]
  );
  const searched = useMemo(
    () => searchIssues(listed, query, nameOf),
    [listed, query, nameOf]
  );
  const fields = useMemo(() => sanityFilterFields(t, locale), [t, locale]);
  const presets = useMemo(() => sanityPresets(t), [t]);
  const { canReset, context, glideKey, reset, visible } = useFilteredRows(
    SANITY_REGISTER,
    fields,
    searched
  );
  const rows = useMemo(
    () => flattenGroups(groupIssues(visible, groupMode, nameOf)),
    [visible, groupMode, nameOf]
  );
  const kept = useMemo(() => summarizeKept(keptDetails(snapshot)), [snapshot]);
  const keptTotal = kept.reduce((sum, group) => sum + group.count, 0);
  // Left as it is until more comes in with the next import.
  const keptId = `kept-details:${keptTotal}`;
  const keptIgnored = ignored.has(keptId);
  const ignoredCount =
    issues.filter((issue) => ignored.has(issue.id)).length +
    (keptTotal > 0 && keptIgnored ? 1 : 0);
  const toggleIgnored = (issueId: string) => {
    toggleIssueIgnored(projectId, issueId);
  };
  const lead =
    keptTotal > 0 && (showIgnored || !keptIgnored) ? (
      <KeptDetails
        groups={kept}
        ignored={keptIgnored}
        onToggleIgnored={() => {
          toggleIgnored(keptId);
        }}
        total={keptTotal}
      />
    ) : null;

  let body = (
    <IssueList
      glideKey={[glideKey, groupMode]}
      ignored={ignored}
      lead={lead}
      onToggleIgnored={toggleIgnored}
      rows={rows}
    />
  );
  const showsList = !(pending && issues.length === 0) && rows.length > 0;
  if (pending && issues.length === 0) {
    body = (
      <output className="text-muted-foreground block px-4 py-12 text-center">
        {t("running")}
      </output>
    );
  } else if (listed.length === 0) {
    body = (
      <Empty>
        <EmptyHeader>
          <EmptyMedia>
            <CircleCheckIcon />
          </EmptyMedia>
          <EmptyTitle>{t("allClear.title")}</EmptyTitle>
          <EmptyDescription>
            {ignoredCount > 0
              ? t("allClear.ignoredHint", { count: ignoredCount })
              : t("allClear.hint")}
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  } else if (rows.length === 0) {
    body = (
      <Empty>
        <EmptyHeader>
          <EmptyTitle>{t("noMatch.title")}</EmptyTitle>
          <EmptyDescription>{t("noMatch.hint")}</EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <Button onClick={reset}>
            <FilterXIcon aria-hidden="true" />
            {t("noMatch.reset")}
          </Button>
        </EmptyContent>
      </Empty>
    );
  }

  if (lead && !showsList) {
    body = (
      <div className="urahn-scroll absolute inset-0">
        <div className="mx-auto max-w-3xl px-4 pt-3 md:px-6">{lead}</div>
        {body}
      </div>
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
          canReset={canReset}
          context={context}
          ignoredCount={ignoredCount}
          onQueryChange={(next) => {
            updateRegisterFilter(SANITY_REGISTER, { query: next });
          }}
          onReset={reset}
          onShowIgnoredChange={setShowIgnored}
          presets={presets}
          query={state.query}
          showIgnored={showIgnored}
        />
      }
      variant="flush"
    >
      {body}
      <MergeDialog onDifferent={toggleIgnored} />
    </Page>
  );
};
