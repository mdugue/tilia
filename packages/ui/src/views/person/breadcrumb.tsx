import { Crumb } from "../../components/record-page";
import { useTranslation } from "../../i18n";
import { registerRoute, formatRoute } from "../../state/router";

/** "Persons ›" before the page title: where this page sits. */
export const PersonsCrumb = () => {
  const { t } = useTranslation("persons");
  return (
    <Crumb
      href={formatRoute(registerRoute("persons"))}
      label={t("detail.persons")}
    />
  );
};
