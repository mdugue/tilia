import { UserRoundXIcon } from "lucide-react";

import { EmptyState, Page } from "../../components/page";
import { useTranslation } from "../../i18n";
import { useIsMobile } from "../../lib/use-media-query";
import { useSnapshot } from "../../state/app";
import { useRoute } from "../../state/router";
import { DesktopWorksheet } from "./desktop-worksheet";
import { MobileProfile } from "./mobile-profile";

/** The person worksheet, route `{ view: "person", id }`. */
export const PersonView = () => {
  const { t } = useTranslation("persons");
  const route = useRoute();
  const snapshot = useSnapshot();
  const isMobile = useIsMobile();
  const personId = route.view === "person" ? route.id : null;

  if (!(personId && snapshot.persons.has(personId))) {
    return (
      <Page title={t("worksheet.title")}>
        <EmptyState
          action={
            <a className="text-primary text-sm font-medium" href="#/persons">
              {t("worksheet.backToPersons")}
            </a>
          }
          description={t("common:errors.notFound")}
          icon={<UserRoundXIcon />}
          title={t("worksheet.notFound")}
        />
      </Page>
    );
  }
  const Layout = isMobile ? MobileProfile : DesktopWorksheet;
  return <Layout key={personId} personId={personId} />;
};
