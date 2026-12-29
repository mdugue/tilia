import { useTranslation } from "../../../i18n";

/** A tree that takes its time says so. */
export const ComputingNote = () => {
  const { t } = useTranslation("graph");
  return (
    <output className="urahn-late border-border bg-elevated text-muted-foreground absolute bottom-3 left-1/2 z-10 -translate-x-1/2 rounded-full border px-3 py-1 text-xs shadow-sm">
      {t("status.computing")}
    </output>
  );
};
