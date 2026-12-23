import { Button } from "@ui-sdk/react/button";
import { researchBriefOf } from "@urahn/core";
import type {
  ResearchAdapter,
  ResearchRefusal,
  ResearchStep,
} from "@urahn/core";
import { useMemo } from "react";

import { OutboundMark } from "../../../components/outbound";
import { RecordSection } from "../../../components/record-page";
import { useLocale, useTranslation } from "../../../i18n";
import { useSnapshot, useTreeStore } from "../../../state/app";
import { useFind } from "./finds";
import { FoundEntry } from "./found-entry";
import { FoundNotice } from "./found-notice";
import { useResearchKey } from "./key";
import { KeyForm } from "./key-form";

const stepText = (
  t: (key: string, values: Record<string, string>) => string,
  step: ResearchStep
): string =>
  step.kind === "review"
    ? t("find.steps.review", {})
    : t(`find.steps.${step.kind}`, { site: step.site, what: step.what });

const FAILURES: Record<ResearchRefusal | "other", string> = {
  credit: "find.key.noCredit",
  key: "find.key.refused",
  other: "find.failed",
};

interface FindRelativesProps {
  adapter: ResearchAdapter;
  personId: string;
}

/**
 * Searches public sources for the person and compares the family there with
 * the tree (ADR 019). Only where the platform brings a search: that is
 * Urahn Atelier. Nothing goes out without the click on the button, and the search
 * runs on the user's own key.
 */
const FindRelatives = ({ adapter, personId }: FindRelativesProps) => {
  const { t } = useTranslation("persons");
  const snapshot = useSnapshot();
  const locale = useLocale();
  const { find, state } = useFind(useTreeStore(), adapter, personId);
  const { key, removeKey, saveKey } = useResearchKey();
  const brief = useMemo(
    () => researchBriefOf(snapshot, personId, locale),
    [snapshot, personId, locale]
  );
  if (!brief) {
    return null;
  }
  const { refusal, result, steps } = state.context;
  const { matches, notices, unreachable } = result;
  const isSearching = state.matches("searching");
  const isFound = state.matches("found");
  const isIdle = state.matches("idle");
  return (
    <RecordSection title={t("find.title")}>
      {isIdle ? (
        <p className="text-muted-foreground m-0 text-sm">{t("find.intro")}</p>
      ) : null}
      {isSearching ? (
        <ol className="text-muted-foreground m-0 flex list-none flex-col gap-1 p-0 text-sm">
          {steps.map((step, index) => (
            // oxlint-disable-next-line react/no-array-index-key -- steps are only ever added at the end
            <li key={index}>{stepText(t, step)}</li>
          ))}
        </ol>
      ) : null}
      <output className="text-sm empty:hidden">
        {isSearching ? t("find.searching") : null}
        {state.matches("failed") ? t(FAILURES[refusal ?? "other"]) : null}
        {isFound && matches.length + notices.length === 0
          ? t("find.nothing")
          : null}
      </output>
      {isFound
        ? unreachable.map((site) => (
            <p className="text-muted-foreground m-0 text-sm" key={site}>
              {t("find.unreachable", { site })}
            </p>
          ))
        : null}
      {isFound
        ? matches.map((match) => (
            <FoundEntry
              key={match.record.person.id}
              match={match}
              notices={notices}
              personId={personId}
            />
          ))
        : null}
      {isFound
        ? notices.map((notice) => (
            <FoundNotice
              key={notice.passage.id}
              notice={notice}
              personId={personId}
            />
          ))
        : null}
      {key ? null : <KeyForm onSave={saveKey} />}
      {isSearching ? (
        <div>
          <Button
            data-variant="ghost"
            onClick={() => {
              find.send({ type: "stop" });
            }}
          >
            {t("common:actions.cancel")}
          </Button>
        </div>
      ) : null}
      {key && !isSearching ? (
        <div className="flex flex-wrap gap-2">
          <Button
            data-variant={isIdle ? undefined : "ghost"}
            onClick={() => {
              find.send({ ask: { brief, key }, type: "start" });
            }}
          >
            {t(isIdle ? "find.start" : "find.again")}
            <OutboundMark />
          </Button>
          <Button data-variant="ghost" onClick={removeKey}>
            {t("find.key.remove")}
          </Button>
        </div>
      ) : null}
    </RecordSection>
  );
};

export default FindRelatives;
