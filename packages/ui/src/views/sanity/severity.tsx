import type { SanitySeverity } from "@urahn/core";
import { CircleXIcon, InfoIcon, TriangleAlertIcon } from "lucide-react";

const ICONS = {
  error: CircleXIcon,
  info: InfoIcon,
  warning: TriangleAlertIcon,
} as const;

const COLORS: Record<SanitySeverity, string> = {
  error: "text-destructive",
  info: "text-info",
  warning: "text-warning",
};

export const SeverityIcon = ({ severity }: { severity: SanitySeverity }) => {
  const Icon = ICONS[severity];
  return (
    <Icon
      aria-hidden="true"
      className={`size-4 shrink-0 ${COLORS[severity]}`}
    />
  );
};
