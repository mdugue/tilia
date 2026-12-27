import { Button } from "@ui-sdk/react/button";
import { FrameIcon, UserPlusIcon } from "lucide-react";
import { lazy, useState } from "react";
import type { ReactNode } from "react";

import { ActionBar } from "../../components/action-bar";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "../../components/empty";
import { EmptyPicture } from "../../components/empty-picture";
import { IconButton } from "../../components/icon-button";
import { Page } from "../../components/page";
import { RootPersonButton } from "../../components/person-picker/root-button";
import { useTranslation } from "../../i18n";
import { useSnapshot } from "../../state/app";
import {
  isEditableLens,
  isTreeForm,
  lensOf,
  navigate,
  needsPerson,
  pictureOf,
  useRoute,
} from "../../state/router";
import type { Picture } from "../../state/router";
import { openNewPerson } from "../../state/ui";
import { FamiliesList } from "../families/list";
import { PersonsList } from "../persons";
import type { PosterKind, PosterPart } from "../poster/kinds";
import {
  TreeEditButton,
  TreeLinkDialog,
  useTreeEditSession,
} from "../tree/edit";
import { TreeKeys } from "../tree/keys";
import {
  showEverybody,
  showInTree,
  useFamilyAddress,
  useTreeEditing,
  useTreeRootId,
} from "../tree/root";
import { loadMap, loadTime, loadTree, useLensesAhead } from "./ahead";
import { BarPlace, BarSlots, InBar } from "./bar-slot";
import { ChoosePerson } from "./choose-person";
import { ClockProvider } from "./clock";
import { FamilyBar } from "./family-bar";
import { FamilyFilterProvider, useFamilyFilter } from "./filter";
import { LitPersons } from "./lit";
import { YearBar } from "./year-bar";

// The pictures load on demand.
const TreePage = lazy(async () => {
  const module = await loadTree();
  return { default: module.TreePage };
});
const MapPage = lazy(async () => {
  const module = await loadMap();
  return { default: module.MapPage };
});
const TimePage = lazy(async () => {
  const module = await loadTime();
  return { default: module.TimePage };
});

/** Which page a picture is: all of the trees share one, so they can glide. */
const paneOf = (picture: Picture, byFamilies: boolean): string => {
  if (picture === "list") {
    return byFamilies ? "families" : "list";
  }
  return isTreeForm(picture) ? "tree" : picture;
};

interface LensProps {
  /** The buttons every picture has. */
  actions: ReactNode;
  picture: Picture;
  /** The chosen person; everybody without one. */
  rootId: string | null;
}

const LensPane = ({ actions, picture, rootId }: LensProps) => {
  const route = useRoute();
  switch (picture) {
    case "list": {
      return route.view === "family" && route.group === "families" ? (
        <FamiliesList />
      ) : (
        <PersonsList rootId={rootId} />
      );
    }
    case "map": {
      return (
        <>
          <InBar slot="actions">{actions}</InBar>
          <MapPage rootId={rootId} />
        </>
      );
    }
    case "time": {
      return (
        <>
          <InBar slot="actions">{actions}</InBar>
          <TimePage rootId={rootId} />
        </>
      );
    }
    case "all":
    case "circle":
    case "fan":
    case "graph":
    case "pedigree": {
      break;
    }
    // no default
  }
  if (rootId !== null) {
    return <TreePage actions={actions} kind={picture} rootId={rootId} />;
  }
  // The forms that are drawn around a person ask for one; a person who is
  // gone leaves everybody.
  return picture === "all" || picture === "graph" ? (
    <TreePage actions={actions} kind="all" rootId={null} />
  ) : (
    <ChoosePerson form={picture} />
  );
};

const NobodyYet = () => {
  const { t } = useTranslation("shell");
  return (
    <Page title={t("nav.family")}>
      <Empty>
        <EmptyHeader>
          <EmptyPicture motif="tree" />
          <EmptyTitle>{t("tree.empty")}</EmptyTitle>
          <EmptyDescription>{t("tree.emptyHint")}</EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <Button
            data-variant="solid"
            onClick={() => {
              openNewPerson();
            }}
          >
            <UserPlusIcon aria-hidden="true" />
            {t("overview.quickAdd")}
          </Button>
        </EmptyContent>
      </Empty>
    </Page>
  );
};

/** The poster that shows what a picture shows; a map or an Umfeld has none. */
const POSTER_OF: Partial<
  Record<Picture, { kind: PosterKind; part: PosterPart }>
> = {
  all: { kind: "tree", part: "everyone" },
  fan: { kind: "fan", part: "ancestors" },
  graph: { kind: "tree", part: "both" },
  pedigree: { kind: "tree", part: "ancestors" },
  time: { kind: "timeline", part: "everyone" },
};

/** From a picture to the poster of it; a phone finds it in a person's menu. */
const PosterLink = ({
  picture,
  rootId,
}: {
  picture: Picture;
  rootId: string | null;
}) => {
  const { t } = useTranslation("persons");
  const poster = POSTER_OF[picture];
  return poster ? (
    <IconButton
      className="max-md:hidden"
      label={t("detail.showAsPoster")}
      onClick={() => {
        navigate({ ...poster, id: rootId ?? undefined, view: "poster" });
      }}
    >
      <FrameIcon aria-hidden="true" />
    </IconButton>
  ) : null;
};

/** Whoever was chosen, in every lens, and the way back to everybody. */
const Chosen = ({
  editing,
  personId,
}: {
  editing: boolean;
  personId: string;
}) => {
  const { t } = useTranslation("shell");
  return (
    <RootPersonButton
      className="urahn-appear"
      clear={
        editing
          ? undefined
          : { label: t("tree.everybody"), handleClear: showEverybody }
      }
      label={t("tree.changeRoot")}
      onChange={showInTree}
      personId={personId}
    />
  );
};

/** The first pane comes with the page, the others under a header that stays. */
const useIsLater = (pane: string): boolean => {
  const [seen, setSeen] = useState({ isLater: false, pane });
  if (seen.pane !== pane) {
    setSeen({ isLater: true, pane });
  }
  return seen.isLater;
};

/** One lens under the header they share. */
const Lens = ({ rootId }: { rootId: string | null }) => {
  useLensesAhead(rootId);
  const { t } = useTranslation("shell");
  const { t: tr } = useTranslation("registers");
  const route = useRoute();
  const editing = useTreeEditing();
  const session = useTreeEditSession();
  const { rows, visible } = useFamilyFilter();
  const picture = pictureOf(route) ?? "graph";
  const lens = lensOf(route) ?? "graph";
  const asks = rootId === null && needsPerson(lens);
  const title = editing ? t("tree.editTitle") : t("nav.family");
  const count =
    visible.length < rows.length
      ? tr("persons.count", { shown: visible.length, total: rows.length })
      : t("common:count.persons", { count: rows.length });
  const actions = (
    <>
      {editing ? <ActionBar actions={session.actions} label={title} /> : null}
      {editing || asks ? null : (
        <PosterLink picture={picture} rootId={rootId} />
      )}
      {editing || asks || !isEditableLens(lens) || picture === "all" ? null : (
        <TreeEditButton />
      )}
    </>
  );
  const byFamilies = route.view === "family" && route.group === "families";
  // A chart stays mounted when its person changes, so it can move to the new
  // one; the list by persons and by families are two.
  const pane = asks ? "choose" : paneOf(picture, byFamilies);
  const isLater = useIsLater(pane);
  // The header and the toolbar belong to all lenses: they stay as they are
  // while what is below them changes (`BarSlots`).
  return (
    <div className="flex h-full flex-col">
      <LitPersons />
      <div className="relative min-h-0 flex-1">
        <Page
          actions={<BarPlace slot="actions" />}
          lead={rootId ? <Chosen editing={editing} personId={rootId} /> : null}
          ownSearch
          // Save joins the header while editing: the person then keeps a line.
          stack
          subtitle={
            editing ? (
              session.status
            ) : (
              // A phone has room for the count or for the chosen person.
              <span className={rootId ? "max-md:sr-only" : undefined}>
                {byFamilies ? <BarPlace slot="count" /> : count}
              </span>
            )
          }
          title={title}
          toolbar={<FamilyBar />}
          variant="flush"
        >
          <div
            className={`absolute inset-0 ${isLater ? "urahn-lens-in" : ""}`}
            data-lens={pane}
            key={pane}
          >
            <LensPane actions={actions} picture={picture} rootId={rootId} />
          </div>
        </Page>
      </div>
      <YearBar />
      <TreeLinkDialog />
      <TreeKeys rootId={rootId} />
    </div>
  );
};

/**
 * "Familie": everybody in the project, seen as a list, a tree, a map or
 * through time. They share the chosen person, the filter and the year, so
 * changing the lens changes the view and nothing else (ADR 020). Nobody is
 * chosen at the start; the forms of the tree that need a person ask.
 */
export const FamilyView = () => {
  useFamilyAddress();
  const rootId = useTreeRootId();
  const { persons } = useSnapshot();
  if (persons.size === 0) {
    return <NobodyYet />;
  }
  return (
    <FamilyFilterProvider rootId={rootId}>
      <ClockProvider>
        <BarSlots>
          <Lens rootId={rootId} />
        </BarSlots>
      </ClockProvider>
    </FamilyFilterProvider>
  );
};
