import { useTranslation } from "../i18n";

/**
 * The quiet mark beside a choice that belongs to Urahn Plus
 * (`state/plus.ts`). It is hidden from screen readers, so it does not
 * change the choice's name; the note that says what Plus means stands in
 * the text near it.
 */
export const PlusMark = () => {
  const { t } = useTranslation("common");
  return (
    <span
      aria-hidden="true"
      className="rounded-full border border-current px-1.5 text-[0.6875rem] leading-4 font-medium whitespace-nowrap opacity-60"
      title={t("plus.title")}
    >
      {t("plus.mark")}
    </span>
  );
};
