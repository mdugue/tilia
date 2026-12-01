import { deletePerson, displayName, META_KEYS } from "@tilia/core";
import {
  HouseIcon,
  NetworkIcon,
  PencilIcon,
  Trash2Icon,
  UserRoundIcon,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

import { i18n } from "../i18n";
import { confirm } from "../lib/confirm";
import { run } from "../lib/run";
import { mutate, setHomePerson, useApp } from "../state/app";
import { navigate } from "../state/router";
import { showInTree } from "../views/tree/root";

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

export const isHomePerson = (personId: string): boolean =>
  homePersonId() === personId;

export const editPerson = (personId: string): void => {
  navigate({ edit: true, id: personId, view: "person" });
};

/**
 * Changing the home person changes where the whole project starts, so it
 * asks first and says what will change and from whom to whom.
 */
export const askSetHomePerson = async (personId: string): Promise<void> => {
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

/** Asks, deletes the person and returns to the register. */
export const askDeletePerson = async (personId: string): Promise<void> => {
  const agreed = await confirm({
    cancelLabel: i18n.t("common:actions.cancel"),
    confirmLabel: i18n.t("common:actions.delete"),
    description: i18n.t("persons:header.deleteDescription"),
    title: i18n.t("persons:header.deleteTitle", { name: nameOf(personId) }),
  });
  if (!agreed) {
    return;
  }
  const done = await run(
    async () => {
      await mutate((tx) => {
        deletePerson(tx, personId);
      });
      return true;
    },
    { success: i18n.t("common:feedback.deleted") }
  );
  if (done) {
    navigate({ view: "persons" }, { force: true, replace: true });
  }
};

/** Asks once and deletes several persons as one change. */
export const askDeletePersons = async (
  personIds: readonly string[]
): Promise<void> => {
  const [only] = personIds;
  if (personIds.length === 1 && only !== undefined) {
    await askDeletePerson(only);
    return;
  }
  const count = personIds.length;
  const agreed = await confirm({
    cancelLabel: i18n.t("common:actions.cancel"),
    confirmLabel: i18n.t("common:actions.delete"),
    description: i18n.t("persons:header.deleteManyDescription"),
    title: i18n.t("persons:header.deleteManyTitle", { count }),
  });
  if (!agreed) {
    return;
  }
  await run(
    async () => {
      await mutate((tx) => {
        for (const personId of personIds) {
          deletePerson(tx, personId);
        }
      });
    },
    { success: i18n.t("common:feedback.deleted") }
  );
};

export interface PersonAction {
  id: "open" | "edit" | "tree" | "home" | "delete" | "delete-many";
  label: string;
  icon?: LucideIcon;
  run: () => void;
  disabled?: boolean;
  destructive?: boolean;
}

/** With several persons selected, only what applies to all of them. */
const manyPersonsActions = (personIds: readonly string[]): PersonAction[] => [
  {
    destructive: true,
    icon: Trash2Icon,
    id: "delete-many",
    label: i18n.t("persons:header.deleteManyLabel", {
      count: personIds.length,
    }),
    run: () => {
      void askDeletePersons(personIds);
    },
  },
];

/** The actions of a context menu for one or several persons, in menu order. */
export const personMenuActions = (
  personIds: readonly string[]
): PersonAction[] => {
  const [personId] = personIds;
  if (personId === undefined) {
    return [];
  }
  if (personIds.length > 1) {
    return manyPersonsActions(personIds);
  }
  const isHome = isHomePerson(personId);
  return [
    {
      icon: UserRoundIcon,
      id: "open",
      label: i18n.t("common:actions.open"),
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
