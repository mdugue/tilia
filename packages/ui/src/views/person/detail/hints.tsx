import { checkPerson, formatSanityIssue } from "@tilia/core";
import type { SanityIssue, SanitySeverity } from "@tilia/core";
import { InfoIcon, TriangleAlertIcon } from "lucide-react";
import { useMemo } from "react";

import { useLocale, useTranslation } from "../../../i18n";
import { useSnapshot } from "../../../state/app";

const TONE: Record<SanitySeverity, string> = {
  error: "[&_svg]:text-destructive",
  info: "[&_svg]:text-info",
  warning: "[&_svg]:text-warning",
};

/** Missing sources are not a fault of the data; evidence shows as counts. */
const isCoverage = (issue: SanityIssue): boolean =>
  issue.code === "no_sources" || issue.code === "event_no_source";

/** Genuine plausibility problems of this person, as quiet lines. */
export const PlausibilityHints = ({ personId }: { personId: string }) => {
  const { t } = useTranslation("persons");
  const snapshot = useSnapshot();
  const locale = useLocale();
  const hints = useMemo(
    () =>
      checkPerson(snapshot, personId)
        .filter((issue) => !isCoverage(issue))
        .map((issue) => ({
          id: issue.id,
          message: formatSanityIssue(issue, snapshot, locale),
          severity: issue.severity,
        })),
    [snapshot, personId, locale]
  );
  if (hints.length === 0) {
    return null;
  }
  return (
    <ul aria-label={t("sanity.label")} className="flex flex-col gap-1.5">
      {hints.map((hint) => {
        const Icon = hint.severity === "info" ? InfoIcon : TriangleAlertIcon;
        return (
          <li
            className={`flex items-start gap-2 text-sm ${TONE[hint.severity]}`}
            key={hint.id}
          >
            <Icon aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
            <span>
              <span className="font-medium">{hint.message.title}</span>
              {hint.message.detail ? (
                <span className="text-muted-foreground">
                  {" "}
                  — {hint.message.detail}
                </span>
              ) : null}
            </span>
          </li>
        );
      })}
    </ul>
  );
};
