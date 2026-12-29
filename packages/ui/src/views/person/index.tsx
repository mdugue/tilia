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
import { setTreeRoot, useSnapshot } from "../../state/app";
import {
  registerRoute,
  formatRoute,
  navigate,
  useRoute,
} from "../../state/router";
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
            href={formatRoute(registerRoute("persons"))}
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

  // Whoever is read is the person in the centre of every lens (ADR 020).
  const known = personId !== null && snapshot.persons.has(personId);
  useEffect(() => {
    if (known) {
      setTreeRoot(personId);
    }
  }, [known, personId]);

  if (creating) {
    return <NewPersonView />;
  }
  if (!known) {
    return <NotFound />;
  }
  return <PersonRecord editing={editing} key={personId} personId={personId} />;
};
