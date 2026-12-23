import { Button } from "@ui-sdk/react/button";
import { Tabs, TabsList, TabsPanel, TabsTab } from "@ui-sdk/react/tabs";
import { keptDetails } from "@urahn/core";
import type { SanityIssue } from "@urahn/core";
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
import { navigate, useRoute } from "../../state/router";
import { isDuplicateIssue } from "./duplicates/logic";
import { useDuplicateList } from "./duplicates/use-duplicate-list";
import type { PagePart } from "./duplicates/use-duplicate-list";
import { SANITY_REGISTER, sanityFilterFields, sanityPresets } from "./filters";
import { IssueList } from "./issue-list";
import { KeptDetails } from "./kept-details";
import {
  searchIssues,
  flattenGroups,
  groupIssues,
  keptLeftAt,
  toSanityOptions,
  withoutIgnored,
} from "./logic";
import { setKeptLeft, toggleIssueIgnored, useSanityStore } from "./store";
import { SanityToolbar } from "./toolbar";
import { useSanityIssues } from "./use-issues";

const NO_IGNORED: string[] = [];

interface HintsOptions {
  issues: SanityIssue[];
  pending: boolean;
  ignoredIds: readonly string[];
  ignored: ReadonlySet<string>;
  onToggleIgnored: (issueId: string) => void;
}

/** The hints of the checks, with filters, grouping and what is hidden. */
const useHints = ({
  issues,
  pending,
  ignoredIds,
  ignored,
  onToggleIgnored,
}: HintsOptions): PagePart => {
  const { t } = useTranslation("sanity");
  const snapshot = useSnapshot();
  const labels = useLabels();
  const projectId = useOpenProject().ref.id;
  const groupMode = useSanityStore((state) => state.groupMode);
  const locale = useLocale();
  const state = useRegisterFilter(SANITY_REGISTER);
  const query = useDeferredValue(state.query);
  const [showIgnored, setShowIgnored] = useState(false);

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
    () => flattenGroups(groupIssues(visible, groupMode, nameOf, locale)),
    [visible, groupMode, nameOf, locale]
  );
  const kept = useMemo(() => summarizeKept(keptDetails(snapshot)), [snapshot]);
  const keptIgnored = kept.total > 0 && kept.total <= keptLeftAt(ignoredIds);
  const ignoredCount =
    issues.filter((issue) => ignored.has(issue.id)).length +
    Number(keptIgnored);
  const lead =
    kept.total > 0 && (showIgnored || !keptIgnored) ? (
      <KeptDetails
        ignored={keptIgnored}
        kept={kept}
        onToggleIgnored={() => {
          setKeptLeft(projectId, keptIgnored ? null : kept.total);
        }}
      />
    ) : null;

  const list = (
    <IssueList
      glideKey={[glideKey, groupMode]}
      ignored={ignored}
      lead={lead}
      onToggleIgnored={onToggleIgnored}
      rows={rows}
    />
  );
  let body = list;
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
          {ignoredCount > 0 ? (
            <EmptyDescription>
              {t("allClear.ignoredHint", { count: ignoredCount })}
            </EmptyDescription>
          ) : null}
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

  if (lead && body !== list) {
    body = (
      <div className="urahn-scroll absolute inset-0">
        <div className="mx-auto max-w-3xl px-4 pt-3 md:px-6">{lead}</div>
        {body}
      </div>
    );
  }

  return {
    body,
    count: pending ? null : listed.length,
    subtitle: pending
      ? t("running")
      : t("subtitle", {
          count: listed.length,
          persons: t("subtitlePersons", { count: snapshot.persons.size }),
        }),
    toolbar: (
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
    ),
  };
};

const PARTS = ["hints", "duplicates"] as const;
type PartName = (typeof PARTS)[number];

/** "Prüfung": what looks wrong, and what is there twice. */
export const SanityView = () => {
  const route = useRoute();
  const part: PartName =
    route.view === "sanity" && route.part ? route.part : "hints";
  const { t } = useTranslation("sanity");
  const locale = useLocale();
  const snapshot = useSnapshot();
  const projectId = useOpenProject().ref.id;
  const thresholds = useSanityStore((state) => state.thresholds);
  const includeMissingSources = useSanityStore(
    (state) => state.includeMissingSources
  );
  const ignoredIds = useSanityStore(
    (state) => state.ignored[projectId] ?? NO_IGNORED
  );
  const options = useMemo(
    () => toSanityOptions({ includeMissingSources, thresholds }),
    [includeMissingSources, thresholds]
  );
  const { issues, pending } = useSanityIssues(snapshot, options);
  const ignored = useMemo(() => new Set(ignoredIds), [ignoredIds]);
  const [hintIssues, twice] = useMemo(
    () => [
      issues.filter((issue) => !isDuplicateIssue(issue)),
      issues.filter(isDuplicateIssue),
    ],
    [issues]
  );
  const onToggleIgnored = (issueId: string) => {
    toggleIssueIgnored(projectId, issueId);
  };
  const hints = useHints({
    ignored,
    ignoredIds,
    issues: hintIssues,
    onToggleIgnored,
    pending,
  });
  const duplicates = useDuplicateList({
    ignored,
    issues: twice,
    onToggleIgnored,
    pending,
  });
  const parts: Record<PartName, PagePart> = { duplicates, hints };
  const { body, subtitle, toolbar } = parts[part];
  return (
    <Tabs
      className="h-full"
      onValueChange={(next: string | null) => {
        navigate(
          next === "duplicates"
            ? { part: next, view: "sanity" }
            : { view: "sanity" },
          { replace: true }
        );
      }}
      value={part}
    >
      <Page
        subtitle={subtitle}
        title={t("title")}
        toolbar={
          <>
            <TabsList
              aria-label={t("duplicates:tabs.label")}
              className="w-full"
              data-ring="inset"
            >
              {PARTS.map((name) => (
                <TabsTab key={name} value={name}>
                  {t(`duplicates:tabs.${name}`)}{" "}
                  <span className="text-muted-foreground tabular-nums">
                    {parts[name].count?.toLocaleString(locale)}
                  </span>
                </TabsTab>
              ))}
            </TabsList>
            {toolbar}
          </>
        }
        variant="flush"
      >
        <TabsPanel className="absolute inset-0" key={part} value={part}>
          {body}
        </TabsPanel>
      </Page>
    </Tabs>
  );
};
