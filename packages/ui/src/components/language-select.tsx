import { LOCALE_NAMES, LOCALES, setLocale, useLocale } from "../i18n";
import { OptionSelect } from "./editors/form-parts";

const OPTIONS = LOCALES.map((locale) => ({
  label: LOCALE_NAMES[locale],
  value: locale,
}));

/**
 * The one control for the UI language: a select, so the list can keep
 * growing. Every language is listed under its own name.
 */
export const LanguageSelect = ({
  label,
  compact = false,
  className,
}: {
  label: string;
  compact?: boolean;
  className?: string;
}) => {
  const locale = useLocale();
  return (
    <OptionSelect
      className={className}
      compact={compact}
      label={label}
      onChange={(next) => {
        void setLocale(next);
      }}
      options={OPTIONS}
      value={locale}
    />
  );
};
