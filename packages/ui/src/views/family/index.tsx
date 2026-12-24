import { Button } from "@ui-sdk/react/button";
import { FrameIcon, UserPlusIcon } from "lucide-react";
import { lazy } from "react";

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
import { PaneSwap } from "../../components/morph";
import { Page } from "../../components/page";
import { RootPersonButton } from "../../components/person-picker/root-button";
import { useTranslation } from "../../i18n";
import {
  isEditableLens,
  lensOf,
  navigate,
  pictureOf,
  useRoute,
} from "../../state/router";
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
import { showInTree, useTreeEditing, useTreeRootId } from "../tree/root";
import type { LensChrome } from "./chrome";
import { ClockProvider } from "./clock";
import { FamilyBar } from "./family-bar";
import { FamilyFilterProvider, useFamilyFilter } from "./filter";
import { LitPersons } from "./lit";
import { YearBar } from "./year-bar";

// ELK on one side, D3 on the other: each loads on demand.
const GraphPage = lazy(async () => {
  const module = await import("../graph");
  return { default: module.GraphPage };
});
const EveryonePage = lazy(async () => {
  const module = await import("../everyone");
  return { default: module.EveryonePage };
});
const ChartPage = lazy(async () => {
  const module = await import("../fan");
  return { default: module.ChartPage };
});
const CirclePage = lazy(async () => {
  const module = await import("../circle");
  return { default: module.CirclePage };
});
const MapPage = lazy(async () => {
  const module = await import("../tree-map");
  return { default: module.MapPage };
});
const TimePage = lazy(async () => {
  const module = await import("../time");
  return { default: module.TimePage };
});

/** Which page a picture is: the charts share one, so they can glide. */
const paneOf = (picture: string): string =>
  picture === "fan" || picture === "pedigree" ? "chart" : picture;

interface LensProps {
  chrome: LensChrome;
  picture: string;
  rootId: string;
}

const LensPane = ({ chrome, picture, rootId }: LensProps) => {
  const route = useRoute();
  switch (picture) {
    case "list": {
      return route.view === "family" && route.group === "families" ? (
        <FamiliesList chrome={chrome} />
      ) : (
        <PersonsList chrome={chrome} rootId={rootId} />
      );
    }
    case "all": {
      return <EveryonePage chrome={chrome} rootId={rootId} />;
    }
    case "circle": {
      return <CirclePage chrome={chrome} rootId={rootId} />;
    }
    case "map": {
      return <MapPage chrome={chrome} rootId={rootId} />;
    }
    case "time": {
      return <TimePage chrome={chrome} rootId={rootId} />;
    }
    case "fan":
    case "pedigree": {
      return <ChartPage chrome={chrome} mode={picture} rootId={rootId} />;
    }
    default: {
      return <GraphPage chrome={chrome} focusId={rootId} />;
    }
  }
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
  Record<string, { kind: PosterKind; part: PosterPart }>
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
  picture: string;
  rootId: string;
}) => {
  const { t } = useTranslation("persons");
  const poster = POSTER_OF[picture];
  return poster ? (
    <IconButton
      className="max-md:hidden"
      label={t("detail.showAsPoster")}
      onClick={() => {
        navigate({ ...poster, id: rootId, view: "poster" });
      }}
    >
      <FrameIcon aria-hidden="true" />
    </IconButton>
  ) : null;
};

/** One lens under the header they share. */
const Lens = ({ rootId }: { rootId: string }) => {
  const { t } = useTranslation("shell");
  const { t: tr } = useTranslation("registers");
  const route = useRoute();
  const editing = useTreeEditing();
  const session = useTreeEditSession();
  const { rows, visible } = useFamilyFilter();
  const picture = pictureOf(route) ?? "graph";
  const lens = lensOf(route) ?? "graph";
  const title = editing ? t("tree.editTitle") : t("nav.family");
  const count =
    visible.length < rows.length
      ? tr("persons.count", { shown: visible.length, total: rows.length })
      : t("common:count.persons", { count: rows.length });
  const chrome: LensChrome = {
    actions: (
      <>
        {editing ? <ActionBar actions={session.actions} label={title} /> : null}
        {editing ? null : <PosterLink picture={picture} rootId={rootId} />}
        {editing || !isEditableLens(lens) || picture === "all" ? null : (
          <TreeEditButton />
        )}
      </>
    ),
    // The list is built around nobody.
    lead:
      lens === "list" ? null : (
        <RootPersonButton
          label={t("tree.changeRoot")}
          onChange={showInTree}
          personId={rootId}
        />
      ),
    ownSearch: true,
    // Save joins the header while editing: the person then keeps a line.
    stack: true,
    subtitle: editing ? session.status : count,
    title,
    toolbar: <FamilyBar />,
  };
  // The lenses are different pages under one header: the header stays
  // (every `Page` header does), what is below it changes. A chart stays
  // mounted when its person changes, so it can move to the new one.
  return (
    <div className="flex h-full flex-col">
      <LitPersons />
      <PaneSwap key={paneOf(picture)}>
        <div className="relative min-h-0 flex-1">
          <LensPane chrome={chrome} picture={picture} rootId={rootId} />
        </div>
      </PaneSwap>
      <YearBar />
      <TreeLinkDialog />
      <TreeKeys rootId={rootId} />
    </div>
  );
};

/**
 * "Familie": everybody in the project, seen through one of the lenses (list,
 * tree, fan, pedigree, circle, map, time). They share the person in the
 * centre, the filter and the year, so changing the lens changes the view and
 * nothing else (ADR 020).
 */
export const FamilyView = () => {
  const rootId = useTreeRootId();
  if (!rootId) {
    return <NobodyYet />;
  }
  return (
    <FamilyFilterProvider rootId={rootId}>
      <ClockProvider>
        <Lens rootId={rootId} />
      </ClockProvider>
    </FamilyFilterProvider>
  );
};
