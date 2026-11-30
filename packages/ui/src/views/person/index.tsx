import { UserRoundXIcon } from "lucide-react";
import { useEffect } from "react";

import { EmptyState, Page } from "../../components/page";
import { useTranslation } from "../../i18n";
import { useIsMobile } from "../../lib/use-media-query";
import { useSnapshot } from "../../state/app";
import { navigate, useRoute } from "../../state/router";
import { PersonsCrumb } from "./breadcrumb";
import { DesktopDetail } from "./detail/desktop";
import { MobileDetail } from "./detail/mobile";
import { PersonEditView } from "./edit";

/** The id the route uses for a person that is still being created. */
const NEW_ID = "new";

const NotFound = () => {
  const { t } = useTranslation("persons");
  return (
    <Page breadcrumb={<PersonsCrumb />} title={t("detail.notFound")}>
      <EmptyState
        action={
          <a className="text-primary text-sm font-medium" href="#/persons">
            {t("detail.backToPersons")}
          </a>
        }
        description={t("common:errors.notFound")}
        icon={<UserRoundXIcon />}
        title={t("detail.notFound")}
      />
    </Page>
  );
};

/**
 * A person: `#/person/<id>` reads, `#/person/<id>/edit` edits and
 * `#/person/new/edit` creates one.
 */
export const PersonView = () => {
  const route = useRoute();
  const snapshot = useSnapshot();
  const isMobile = useIsMobile();
  const personId = route.view === "person" ? route.id : null;
  const editing = route.view === "person" && route.edit === true;
  const creating = personId === NEW_ID;

  useEffect(() => {
    if (creating && !editing) {
      navigate({ edit: true, id: NEW_ID, view: "person" }, { replace: true });
    }
  }, [creating, editing]);

  if (creating) {
    return <PersonEditView key={NEW_ID} personId={null} />;
  }
  if (!(personId && snapshot.persons.has(personId))) {
    return <NotFound />;
  }
  if (editing) {
    return <PersonEditView key={personId} personId={personId} />;
  }
  const Detail = isMobile ? MobileDetail : DesktopDetail;
  return <Detail key={personId} personId={personId} />;
};
