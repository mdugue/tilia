import { deletePerson, displayName, META_KEYS } from "@urahn/core";
import {
  FrameIcon,
  HouseIcon,
  NetworkIcon,
  PencilIcon,
  Trash2Icon,
  UserRoundIcon,
} from "lucide-react";

import { i18n } from "../i18n";
import { confirm } from "../lib/confirm";
import { run, storesNow } from "../lib/run";
import { setHomePerson, useApp } from "../state/app";
import { currentRoute, navigate } from "../state/router";
import { showInTree } from "../views/tree/root";
import type { MenuAction } from "./context-menu";
import { removed } from "./record-actions";

/*
 * What can be done with a person, as plain functions and data: the person
 * page, the context menu and a native menu all offer the same actions.
 */

const nameOf = (personId: string | null | undefined): string => {
  const { snapshot } = useApp.getState();
  return (
    (personId && snapshot && displayName(snapshot, personId)) ||
    i18n.t("common:unnamed")
  );
};

const homePersonId = (): string | undefined =>
  useApp.getState().snapshot?.meta.get(META_KEYS.homePersonId);

const isHomePerson = (personId: string): boolean => homePersonId() === personId;

const editPerson = (personId: string): void => {
  navigate({ edit: true, id: personId, view: "person" });
};

/**
 * Changing the home person changes where the whole project starts, so it
 * asks first and says what will change and from whom to whom.
 */
export const askSetHomePerson = async (personId: string): Promise<void> => {
  if (!storesNow()) {
    return;
  }
  const currentId = homePersonId();
  const hasCurrent =
    currentId !== undefined &&
    useApp.getState().snapshot?.persons.has(currentId) === true;
  const agreed = await confirm({
    confirmLabel: i18n.t("persons:detail.home.confirm"),
    description: i18n.t(
      hasCurrent
        ? "persons:detail.home.description"
        : "persons:detail.home.descriptionFirst",
      { current: nameOf(currentId), name: nameOf(personId) }
    ),
    title: i18n.t("persons:detail.home.title", { name: nameOf(personId) }),
  });
  if (agreed) {
    await run(
      async () => {
        await setHomePerson(personId);
      },
      { success: i18n.t("persons:header.homeSet") }
    );
  }
};

/** Asks and deletes the person; the person's own page returns to the register. */
export const askDeletePerson = async (personId: string): Promise<void> => {
  if (!storesNow()) {
    return;
  }
  const agreed = await confirm({
    description: i18n.t("persons:header.deleteDescription"),
    destructive: true,
    title: i18n.t("persons:header.deleteTitle", { name: nameOf(personId) }),
  });
  if (!agreed) {
    return;
  }
  const done = await removed((tx) => {
    deletePerson(tx, personId);
  });
  // Only a page that showed this person has to go somewhere else; a menu
  // on any other page leaves that page, and an unsaved edit on it, alone.
  const route = currentRoute();
  if (done && route.view === "person" && route.id === personId) {
    navigate({ view: "persons" }, { force: true, replace: true });
  }
};

/** The actions of a person's context menu, in menu order. */
export const personMenuActions = (personId: string): MenuAction[] => {
  const isHome = isHomePerson(personId);
  return [
    {
      icon: UserRoundIcon,
      id: "open",
      label: i18n.t("persons:detail.showProfile"),
      run: () => {
        navigate({ id: personId, view: "person" });
      },
    },
    {
      icon: PencilIcon,
      id: "edit",
      label: i18n.t("persons:detail.edit"),
      run: () => {
        editPerson(personId);
      },
    },
    {
      icon: NetworkIcon,
      id: "tree",
      label: i18n.t("persons:detail.showInTree"),
      run: () => {
        showInTree(personId, "graph");
      },
    },
    {
      icon: FrameIcon,
      id: "poster",
      label: i18n.t("persons:detail.showAsPoster"),
      run: () => {
        navigate({ id: personId, view: "poster" });
      },
    },
    {
      disabled: isHome,
      icon: HouseIcon,
      id: "home",
      label: i18n.t(
        isHome ? "persons:header.isHome" : "persons:header.setHome"
      ),
      run: () => {
        void askSetHomePerson(personId);
      },
    },
    {
      destructive: true,
      icon: Trash2Icon,
      id: "delete",
      label: i18n.t("persons:detail.delete"),
      run: () => {
        void askDeletePerson(personId);
      },
    },
  ];
};
