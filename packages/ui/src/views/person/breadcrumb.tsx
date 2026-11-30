import { ArrowLeftIcon, ChevronRightIcon } from "lucide-react";

import { useTranslation } from "../../i18n";

/** "Persons ›" before the page title: where this page sits. */
export const PersonsCrumb = () => {
  const { t } = useTranslation("persons");
  return (
    <nav
      aria-label={t("detail.breadcrumb")}
      className="text-muted-foreground flex shrink-0 items-center gap-1.5 text-base"
    >
      <a
        className="hover:text-foreground hover:bg-muted -mx-1 flex items-center rounded px-1 tracking-tight max-md:-ms-2 max-md:size-10 max-md:justify-center"
        href="#/persons"
      >
        <ArrowLeftIcon aria-hidden="true" className="size-5 md:hidden" />
        <span className="max-md:sr-only">{t("detail.persons")}</span>
      </a>
      <ChevronRightIcon
        aria-hidden="true"
        className="size-4 opacity-60 max-md:hidden"
      />
    </nav>
  );
};
