import { UserRoundXIcon } from "lucide-react";
import { useEffect } from "react";

import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "../../components/empty";
import { Page } from "../../components/page";
import { useTranslation } from "../../i18n";
import { useSnapshot } from "../../state/app";
import { formatRoute, navigate, useRoute } from "../../state/router";
import { PersonsCrumb } from "./breadcrumb";
import { NewPersonView } from "./edit";
import { PersonRecord } from "./record";

/** The id the route uses for a person that is still being created. */
const NEW_ID = "new";

const NotFound = () => {
  const { t } = useTranslation("persons");
  return (
    <Page breadcrumb={<PersonsCrumb />} title={t("detail.notFound")}>
      <Empty>
        <EmptyHeader>
          <EmptyMedia>
            <UserRoundXIcon />
          </EmptyMedia>
          <EmptyTitle>{t("detail.notFound")}</EmptyTitle>
          <EmptyDescription>{t("common:errors.notFound")}</EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <a
            className="text-primary text-sm font-medium"
            href={formatRoute({ view: "persons" })}
          >
            {t("detail.backToPersons")}
          </a>
        </EmptyContent>
      </Empty>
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
  const personId = route.view === "person" ? route.id : null;
  const editing = route.view === "person" && route.edit === true;
  const creating = personId === NEW_ID;

  useEffect(() => {
    if (creating && !editing) {
      navigate({ edit: true, id: NEW_ID, view: "person" }, { replace: true });
    }
  }, [creating, editing]);

  if (creating) {
    return <NewPersonView />;
  }
  if (!(personId && snapshot.persons.has(personId))) {
    return <NotFound />;
  }
  return <PersonRecord editing={editing} key={personId} personId={personId} />;
};
