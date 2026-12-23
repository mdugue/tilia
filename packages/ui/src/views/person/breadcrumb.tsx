import { Crumb } from "../../components/record-page";
import { useTranslation } from "../../i18n";
import { formatRoute } from "../../state/router";

/** "Persons ›" before the page title: where this page sits. */
export const PersonsCrumb = () => {
  const { t } = useTranslation("persons");
  return (
    <Crumb
      href={formatRoute({ view: "persons" })}
      label={t("detail.persons")}
    />
  );
};
