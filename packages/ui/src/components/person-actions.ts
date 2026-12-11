import { toast } from "@ui-sdk/react/toast";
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
import { previewFeatureOn } from "../state/preview-features";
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
    i18n.t("common:unnamedPerson")
  );
};

const homePersonId = (): string | undefined =>
  useApp.getState().snapshot?.meta.get(META_KEYS.homePersonId);

const isHomePerson = (personId: string): boolean => homePersonId() === personId;

const editPerson = (personId: string): void => {
  navigate({ edit: true, id: personId, view: "person" });
};

/**
 * The home person is only where the views start from: nothing in the
 * genealogy changes with it, so it is set at once, without a question,
 * and the toast offers the way back.
 */
export const makeHomePerson = async (personId: string): Promise<void> => {
  if (!storesNow()) {
    return;
  }
  const previous = homePersonId();
  const back =
    previous &&
    previous !== personId &&
    useApp.getState().snapshot?.persons.has(previous) === true
      ? previous
      : null;
  const done = await run(async () => {
    await setHomePerson(personId);
    return true;
  });
  if (!done) {
    return;
  }
  toast.success(i18n.t("persons:header.homeSet", { name: nameOf(personId) }), {
    action: back
      ? {
          label: i18n.t("persons:header.homeBack", { name: nameOf(back) }),
          onAction: () => {
            void makeHomePerson(back);
          },
        }
      : undefined,
    description: i18n.t("persons:header.homeSetHint"),
  });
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
    ...(previewFeatureOn("gestalten")
      ? [
          {
            icon: FrameIcon,
            id: "poster",
            label: i18n.t("persons:detail.showAsPoster"),
            run: () => {
              navigate({ id: personId, view: "poster" });
            },
          },
        ]
      : []),
    {
      disabled: isHome,
      icon: HouseIcon,
      id: "home",
      label: i18n.t(
        isHome ? "persons:header.isHome" : "persons:header.setHome"
      ),
      run: () => {
        void makeHomePerson(personId);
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
