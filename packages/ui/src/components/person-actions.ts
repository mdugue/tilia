import {
  birthOf,
  deathOf,
  deletePerson,
  displayName,
  mergePersons,
  META_KEYS,
  personWeight,
} from "@tilia/core";
import type { TreeSnapshot } from "@tilia/core";
import {
  BookOpenIcon,
  CopyIcon,
  HouseIcon,
  MergeIcon,
  NetworkIcon,
  PencilIcon,
  Trash2Icon,
  UserRoundIcon,
  WaypointsIcon,
} from "lucide-react";

import { i18n } from "../i18n";
import type { Locale } from "../i18n";
import { confirm } from "../lib/confirm";
import { formatDateValue } from "../lib/labels";
import { run } from "../lib/run";
import { mutate, setHomePerson, useApp } from "../state/app";
import { navigate } from "../state/router";
import { showInTree } from "../views/tree/root";
import type { MenuAction } from "./context-menu";
import { openCitationFor } from "./editors/shared-citation";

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

export type PersonAction = MenuAction;

/** "Anna Meier (* 1743, † 1801)", one line per person, for pasting elsewhere. */
export const personLines = (
  snapshot: TreeSnapshot,
  personIds: readonly string[],
  locale: Locale
): string =>
  personIds
    .map((personId) => {
      const name = displayName(snapshot, personId) || i18n.t("common:unnamed");
      const born = formatDateValue(
        birthOf(snapshot, personId)?.dateValue,
        locale,
        "short"
      );
      const died = formatDateValue(
        deathOf(snapshot, personId)?.dateValue,
        locale,
        "short"
      );
      const dates = [born && `* ${born}`, died && `† ${died}`]
        .filter(Boolean)
        .join(", ");
      return dates ? `${name} (${dates})` : name;
    })
    .join("\n");

const copyPersons = async (personIds: readonly string[]): Promise<void> => {
  const { snapshot } = useApp.getState();
  if (!snapshot) {
    return;
  }
  await run(
    async () => {
      await navigator.clipboard.writeText(
        personLines(snapshot, personIds, i18n.language === "en" ? "en" : "de")
      );
    },
    { success: i18n.t("persons:selection.copied", { count: personIds.length }) }
  );
};

/**
 * Two records of the same person become one. The fuller record stays; the
 * question says which, and that nothing recorded is lost.
 */
export const askMergePersons = async (
  first: string,
  second: string
): Promise<void> => {
  const { snapshot } = useApp.getState();
  if (!snapshot) {
    return;
  }
  const [keepId, otherId] =
    personWeight(snapshot, second) > personWeight(snapshot, first)
      ? [second, first]
      : [first, second];
  const agreed = await confirm({
    cancelLabel: i18n.t("common:actions.cancel"),
    confirmLabel: i18n.t("persons:selection.mergeConfirm"),
    description: i18n.t("persons:selection.mergeDescription", {
      keep: nameOf(keepId),
      other: nameOf(otherId),
    }),
    title: i18n.t("persons:selection.mergeTitle"),
  });
  if (!agreed) {
    return;
  }
  await run(
    async () => {
      await mutate((tx) => {
        mergePersons(tx, snapshot, keepId, otherId);
      });
    },
    { success: i18n.t("persons:selection.merged") }
  );
};

/** What only makes sense for exactly two persons. */
const pairActions = (first: string, second: string): MenuAction[] => [
  {
    icon: WaypointsIcon,
    id: "kinship",
    label: i18n.t("persons:selection.kinship"),
    run: () => {
      navigate({ id: first, other: second, view: "kinship" });
    },
  },
  {
    icon: MergeIcon,
    id: "merge",
    label: i18n.t("persons:selection.merge"),
    run: () => {
      void askMergePersons(first, second);
    },
  },
];

/** With several persons selected, only what applies to all of them. */
const manyPersonsActions = (personIds: readonly string[]): PersonAction[] => {
  const [first, second] = personIds;
  const pair =
    personIds.length === 2 && first !== undefined && second !== undefined
      ? pairActions(first, second)
      : [];
  return [
    ...pair,
    {
      icon: BookOpenIcon,
      id: "cite",
      label: i18n.t("persons:selection.cite"),
      run: () => {
        openCitationFor(personIds);
      },
    },
    {
      icon: CopyIcon,
      id: "copy",
      label: i18n.t("persons:selection.copy"),
      run: () => {
        void copyPersons(personIds);
      },
    },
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
};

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
