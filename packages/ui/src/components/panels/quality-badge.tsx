import { useTranslation } from "../../i18n";

const TONE: Record<string, string> = {
  "0": "bg-danger-soft text-destructive",
  "1": "bg-warning-soft text-warning",
  "2": "bg-info-soft text-info",
  "3": "bg-accent-soft text-primary",
  none: "bg-muted text-muted-foreground",
};

/** Evidence quality (GEDCOM QUAY 0–3) as a compact pill. */
export const QualityBadge = ({ quality }: { quality: number | null }) => {
  const { t } = useTranslation("domain");
  const key = quality === null ? "none" : String(quality);
  return (
    <span
      className={`shrink-0 rounded-full px-1.5 py-px text-[0.6875rem] font-medium whitespace-nowrap ${TONE[key] ?? TONE.none}`}
    >
      {t(`quality.${key}`)}
    </span>
  );
};
