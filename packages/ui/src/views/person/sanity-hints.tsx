import { checkPerson, formatSanityIssue } from "@tilia/core";
import type { SanitySeverity } from "@tilia/core";
import { InfoIcon, TriangleAlertIcon } from "lucide-react";
import { useMemo } from "react";

import { useLocale, useTranslation } from "../../i18n";
import { useSnapshot } from "../../state/app";

const TONE: Record<SanitySeverity, string> = {
  error: "bg-danger-soft [&_svg]:text-destructive",
  info: "bg-info-soft [&_svg]:text-info",
  warning: "bg-warning-soft [&_svg]:text-warning",
};

/** Plausibility findings that involve this person, as quiet rows. */
export const SanityHints = ({ personId }: { personId: string }) => {
  const { t } = useTranslation("persons");
  const snapshot = useSnapshot();
  const locale = useLocale();
  const hints = useMemo(
    () =>
      checkPerson(snapshot, personId).map((issue) => ({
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
    <ul aria-label={t("sanity.label")} className="flex flex-col gap-1">
      {hints.map((hint) => {
        const Icon = hint.severity === "info" ? InfoIcon : TriangleAlertIcon;
        return (
          <li
            className={`flex items-start gap-2 rounded-lg px-3 py-1.5 text-xs ${TONE[hint.severity]}`}
            key={hint.id}
          >
            <Icon aria-hidden="true" className="mt-0.5 size-3.5 shrink-0" />
            <span>
              <span className="font-medium">{hint.message.title}</span>
              {hint.message.detail ? ` — ${hint.message.detail}` : null}
            </span>
          </li>
        );
      })}
    </ul>
  );
};
