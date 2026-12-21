import { SparklesIcon } from "lucide-react";

import { useTranslation } from "../i18n";

/**
 * The mark beside a choice that will probably belong to Urahn Plus
 * (`state/plus.ts`). It is filled and in colour, so it reads as a label and
 * not as a choice that is switched off: during the beta everything it marks
 * can be chosen. It is hidden from screen readers, so it does not change
 * the choice's name; the note that says what it means stands near it.
 */
export const PlusMark = () => {
  const { t } = useTranslation("common");
  return (
    <span
      aria-hidden="true"
      className="bg-accent-soft text-accent inline-flex items-center gap-0.5 rounded-full px-1.5 text-[0.6875rem] leading-4 font-medium whitespace-nowrap"
      title={t("plus.title")}
    >
      <SparklesIcon className="size-2.5" />
      {t("plus.mark")}
    </span>
  );
};
