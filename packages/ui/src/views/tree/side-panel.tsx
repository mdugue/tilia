import { Button } from "@ui-sdk/react/button";
import {
  Drawer,
  DrawerBackdrop,
  DrawerContent,
  DrawerTitle,
} from "@ui-sdk/react/drawer";
import {
  birthOf,
  deathOf,
  findRelation,
  META_KEYS,
  relationTerm,
} from "@urahn/core";
import type { LifeEvent } from "@urahn/core";
import { FileTextIcon, PencilIcon } from "lucide-react";
import { useMemo } from "react";
import type { ReactNode } from "react";

import { JourneyMap } from "../../components/map/journey-map";
import { Morph, openPerson, TREE_PANEL_SLOT } from "../../components/morph";
import type { MorphAt } from "../../components/morph";
import { Section } from "../../components/page";
import { MediaTiles, personMedia } from "../../components/panels/media-gallery";
import { PersonAvatar } from "../../components/person-avatar";
import { PersonDates } from "../../components/person-text";
import { useLocale, useTranslation } from "../../i18n";
import { KeyTip } from "../../keys/key-tip";
import { useLabels } from "../../lib/labels";
import { useDraftDiff, useSnapshot } from "../../state/app";
import { formatRoute, navigate } from "../../state/router";
import { usePlaceVisits } from "../person/detail/places-section";
import { treePlace, useTreeEditing, useTreeMode } from "./root";

/** Phone-sized touch targets; no effect from `md` upwards. */
export const TOUCH = "max-md:min-h-11";

export const EventFact = ({
  label,
  event,
}: {
  label: string;
  event: LifeEvent | undefined;
}) => {
  const labels = useLabels();
  const text = [labels.date(event?.dateValue), labels.place(event?.placeId, 2)]
    .filter(Boolean)
    .join(" · ");
  if (!text) {
    return null;
  }
  return (
    <>
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="m-0 min-w-0">{text}</dd>
    </>
  );
};

export const FACTS =
  "m-0 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm empty:hidden";

/** How the person is related to the project's home person, if they are. */
/** How the home person is related to a person; `null` when not, or unknown. */
export const useHomeRelation = (
  personId: string
): { homeId: string; term: string } | null => {
  const snapshot = useSnapshot();
  const locale = useLocale();
  const homeId = snapshot.meta.get(META_KEYS.homePersonId);
  const known =
    homeId !== undefined && homeId !== personId && snapshot.persons.has(homeId)
      ? homeId
      : null;
  return useMemo(() => {
    const relation = known ? findRelation(snapshot, known, personId) : null;
    return known && relation
      ? { homeId: known, term: relationTerm(relation.path, locale) }
      : null;
  }, [snapshot, known, personId, locale]);
};

/** "Sabine ist Urenkelin von Carl": a way to the kinship page. */
export const HomeRelationLine = ({
  personId,
  relation,
}: {
  personId: string;
  relation: { homeId: string; term: string } | null;
}) => {
  const { t } = useTranslation("kinship");
  const labels = useLabels();
  if (relation === null) {
    return null;
  }
  return (
    <a
      className="text-muted-foreground hover:text-foreground text-sm text-balance hover:underline"
      href={formatRoute({
        id: relation.homeId,
        other: personId,
        view: "kinship",
      })}
    >
      {t("headline", {
        a: labels.person(relation.homeId, "short"),
        b: labels.person(personId, "short"),
        term: relation.term,
      })}
    </a>
  );
};

export const HomeRelation = ({ personId }: { personId: string }) => (
  <HomeRelationLine personId={personId} relation={useHomeRelation(personId)} />
);

/** The first pictures and documents; all of them are on the profile. */
const MEDIA_SHOWN = 6;

const Media = ({ personId }: { personId: string }) => {
  const { t } = useTranslation("persons");
  const items = personMedia(useSnapshot(), personId).slice(0, MEDIA_SHOWN);
  if (items.length === 0) {
    return null;
  }
  return (
    <Section title={t("panels.tab.media")}>
      <MediaTiles items={items} />
    </Section>
  );
};

const Places = ({ personId }: { personId: string }) => {
  const { t } = useTranslation("persons");
  const labels = useLabels();
  const visits = usePlaceVisits(personId);
  if (visits.length === 0) {
    return null;
  }
  return (
    <Section title={t("places.title")}>
      <JourneyMap
        className="h-44"
        empty={t("places.noCoordinates")}
        label={t("places.mapLabel", { name: labels.person(personId) })}
        narrow
        visits={visits}
      />
    </Section>
  );
};

/**
 * The way from the panel to the person's page: the profile while the tree
 * is read, its edit page while the tree is edited. Somebody who was just
 * added there has no page yet, only a place in the tree's draft.
 */
export const ProfileLink = ({ personId }: { personId: string }) => {
  const { t } = useTranslation("persons");
  const editing = useTreeEditing();
  const mode = useTreeMode();
  const unsaved = useDraftDiff().added.has(personId);
  if (unsaved) {
    return (
      <p className="text-muted-foreground m-0 text-sm">
        {t("graph:panel.editAfterSave")}
      </p>
    );
  }
  if (editing) {
    return (
      <Button
        className={TOUCH}
        onClick={() => {
          navigate({ edit: true, id: personId, view: "person" });
        }}
      >
        <PencilIcon aria-hidden="true" />
        {t("graph:panel.editProfile")}
      </Button>
    );
  }
  return (
    <KeyTip command="tree.profile" label={t("detail.showProfile")}>
      <Button
        className={TOUCH}
        data-variant="solid"
        onClick={() => {
          openPerson(personId, treePlace(mode));
        }}
      >
        <FileTextIcon aria-hidden="true" />
        {t("detail.showProfile")}
      </Button>
    </KeyTip>
  );
};

/**
 * The person a tree is built around, in the sheet a phone shows: who they
 * are, pictures and places, and the way to the profile. Their relatives
 * are not repeated here; the tree under the sheet shows them.
 */
export const PersonPanel = ({ personId }: { personId: string }) => {
  const { t } = useTranslation("persons");
  const editing = useTreeEditing();
  const snapshot = useSnapshot();
  const labels = useLabels();
  const at: MorphAt = {
    id: personId,
    section: "persons",
    slot: TREE_PANEL_SLOT,
  };
  return (
    <>
      <div className="flex flex-col gap-3">
        <Morph at={at} part="surface">
          <div className="flex items-center gap-3">
            <PersonAvatar
              morph={{ slot: TREE_PANEL_SLOT }}
              personId={personId}
              size="lg"
            />
            <div className="flex min-w-0 flex-col">
              <Morph at={at} part="title">
                <h2 className="text-base leading-snug font-semibold text-balance">
                  {labels.person(personId)}
                </h2>
              </Morph>
              <PersonDates personId={personId} />
            </div>
          </div>
        </Morph>
        <HomeRelation personId={personId} />
        <dl className={FACTS}>
          <EventFact
            event={birthOf(snapshot, personId)}
            label={t("graph:card.born")}
          />
          <EventFact
            event={deathOf(snapshot, personId)}
            label={t("graph:card.died")}
          />
        </dl>
        <div>
          <ProfileLink personId={personId} />
        </div>
      </div>
      {editing ? null : (
        <>
          <Media personId={personId} />
          <Places personId={personId} />
        </>
      )}
    </>
  );
};

interface TreeSheetProps {
  open: boolean;
  onClose: () => void;
  children: ReactNode;
}

/**
 * On a phone and in a narrow window, what the life card holds comes up as
 * a sheet when its pill is pressed (`life-card.tsx`).
 */
export const TreeSheet = ({ open, onClose, children }: TreeSheetProps) => {
  const { t } = useTranslation("graph");
  return (
    <Drawer
      onOpenChange={(next: boolean) => {
        if (!next) {
          onClose();
        }
      }}
      open={open}
    >
      <DrawerBackdrop />
      <DrawerContent initialFocus="content">
        <div aria-hidden="true" data-slot="grip" />
        <DrawerTitle className="sr-only">{t("panel.title")}</DrawerTitle>
        <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto pb-2">
          {children}
        </div>
      </DrawerContent>
    </Drawer>
  );
};
