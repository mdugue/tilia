import {
  birthOf,
  deathOf,
  findRelation,
  META_KEYS,
  relationTerm,
} from "@tilia/core";
import type { LifeEvent } from "@tilia/core";
import { Button } from "@ui-sdk/react/button";
import {
  Drawer,
  DrawerBackdrop,
  DrawerContent,
  DrawerTitle,
} from "@ui-sdk/react/drawer";
import {
  Menu,
  MenuContent,
  MenuItem,
  MenuSeparator,
  MenuTrigger,
} from "@ui-sdk/react/menu";
import {
  BabyIcon,
  ChevronDownIcon,
  FileTextIcon,
  HeartIcon,
  PencilIcon,
  UsersIcon,
} from "lucide-react";
import { useMemo } from "react";
import type { ReactNode } from "react";

import { JourneyMap } from "../../components/map/journey-map";
import { openPerson } from "../../components/morph";
import { Section } from "../../components/page";
import { linkedMedia, MediaTiles } from "../../components/panels/media-gallery";
import { PersonAvatar } from "../../components/person-avatar";
import { PersonChip } from "../../components/person-chip";
import { PersonDates } from "../../components/person-text";
import { useLocale, useTranslation } from "../../i18n";
import { useLabels } from "../../lib/labels";
import { useIsMobile } from "../../lib/use-media-query";
import { useSnapshot } from "../../state/app";
import { formatRoute, navigate } from "../../state/router";
import { openNewPerson } from "../../state/ui";
import { usePlaceVisits } from "../person/detail/places-section";
import {
  parentFamiliesOf,
  siblingGroupsOf,
  unionsOf,
} from "../person/relatives";
import type { Union } from "../person/relatives";
import { useTreeHref } from "./root";

/** Phone-sized touch targets; no effect from `md` upwards. */
export const TOUCH = "max-md:min-h-11";
const PANEL_SLOT = "tree-panel";
/** Rows that reach the panel's edge with their hover surface. */
const LIST = "-mx-2 flex flex-col";

interface RelativeProps {
  personId: string;
  detail?: string;
}

/** A relative as a link: a press builds the tree around them. */
export const Relative = ({ personId, detail }: RelativeProps) => {
  const href = useTreeHref();
  return (
    <li>
      <PersonChip
        className={`w-full ${TOUCH}`}
        detail={detail}
        href={href(personId)}
        personId={personId}
      />
    </li>
  );
};

export const RelativeList = ({ children }: { children: ReactNode }) => (
  <ul className={LIST}>{children}</ul>
);

const Fact = ({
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
const HomeRelation = ({ personId }: { personId: string }) => {
  const { t } = useTranslation("kinship");
  const snapshot = useSnapshot();
  const labels = useLabels();
  const locale = useLocale();
  const homeId = snapshot.meta.get(META_KEYS.homePersonId);
  const known =
    homeId !== undefined && homeId !== personId && snapshot.persons.has(homeId)
      ? homeId
      : null;
  const term = useMemo(() => {
    const relation = known ? findRelation(snapshot, known, personId) : null;
    return relation ? relationTerm(relation.path, locale) : null;
  }, [snapshot, known, personId, locale]);
  if (known === null || term === null) {
    return null;
  }
  return (
    <a
      className="text-muted-foreground hover:text-foreground text-sm text-balance hover:underline"
      href={formatRoute({ id: known, other: personId, view: "kinship" })}
    >
      {t("headline", {
        a: labels.person(known, "short"),
        b: labels.person(personId, "short"),
        term,
      })}
    </a>
  );
};

const Parents = ({ personId }: { personId: string }) => {
  const { t } = useTranslation("persons");
  const snapshot = useSnapshot();
  const families = useMemo(
    () => parentFamiliesOf(snapshot, personId),
    [snapshot, personId]
  );
  const parents = families.flatMap((family) => family.parents);
  if (parents.length === 0) {
    return null;
  }
  return (
    <Section title={t("family.parents")}>
      <RelativeList>
        {parents.map((parent) => (
          <Relative
            detail={
              parent.relation === "biological"
                ? undefined
                : t(`domain:parentRelation.${parent.relation}`)
            }
            key={parent.partnerRowId}
            personId={parent.personId}
          />
        ))}
      </RelativeList>
    </Section>
  );
};

const Siblings = ({ personId }: { personId: string }) => {
  const { t } = useTranslation("persons");
  const snapshot = useSnapshot();
  const labels = useLabels();
  const groups = useMemo(
    () => siblingGroupsOf(snapshot, personId),
    [snapshot, personId]
  );
  if (groups.full.length === 0 && groups.half.length === 0) {
    return null;
  }
  return (
    <Section title={t("family.siblings")}>
      <RelativeList>
        {groups.full.map((siblingId) => (
          <Relative key={siblingId} personId={siblingId} />
        ))}
        {groups.half.map((sibling) => (
          <Relative
            detail={t("family.halfVia", {
              name: sibling.sharedParentIds
                .map((parentId) => labels.person(parentId, "short"))
                .join(", "),
            })}
            key={sibling.personId}
            personId={sibling.personId}
          />
        ))}
      </RelativeList>
    </Section>
  );
};

const UnionBlock = ({ union }: { union: Union }) => {
  const { t } = useTranslation("persons");
  const labels = useLabels();
  const { marriage } = union;
  const facts = [
    t(`domain:familyType.${union.type}`),
    marriage ? `∞ ${labels.date(marriage.dateValue, "short")}`.trim() : "",
  ].filter(Boolean);
  return (
    <div className="flex flex-col">
      {union.partnerId ? (
        <RelativeList>
          <Relative personId={union.partnerId} />
        </RelativeList>
      ) : (
        <p className="text-muted-foreground py-1 text-sm">
          {t("family.unknownPartner")}
        </p>
      )}
      <p className="text-muted-foreground pb-1 text-xs">{facts.join(" · ")}</p>
      {union.children.length > 0 ? (
        <ul className="border-border ms-3 flex flex-col border-s ps-1">
          {union.children.map((child) => (
            <Relative key={child.id} personId={child.childId} />
          ))}
        </ul>
      ) : null}
    </div>
  );
};

const Unions = ({ personId }: { personId: string }) => {
  const { t } = useTranslation("persons");
  const snapshot = useSnapshot();
  const unions = useMemo(
    () => unionsOf(snapshot, personId),
    [snapshot, personId]
  );
  if (unions.length === 0) {
    return null;
  }
  return (
    <Section title={t("family.unions")}>
      <div className="flex flex-col gap-2">
        {unions.map((union) => (
          <UnionBlock key={union.familyId} union={union} />
        ))}
      </div>
    </Section>
  );
};

/** The first pictures and documents; all of them are on the profile. */
const MEDIA_SHOWN = 6;

const Media = ({ personId }: { personId: string }) => {
  const { t } = useTranslation("persons");
  const snapshot = useSnapshot();
  const items = useMemo(() => {
    const portraitId = snapshot.persons.get(personId)?.primaryMediaId;
    const found = linkedMedia(snapshot, { id: personId, kind: "person" });
    return [
      ...found.filter((item) => item.id === portraitId),
      ...found.filter((item) => item.id !== portraitId),
    ].slice(0, MEDIA_SHOWN);
  }, [snapshot, personId]);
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
 * Everything that changes the tree, behind one more press: the panel is
 * for reading, and nobody adds a relative by brushing past a button. A
 * menu closes itself again, so the next person starts out safe as well.
 */
const EditMenu = ({ personId }: { personId: string }) => {
  const { t } = useTranslation("persons");
  return (
    <Menu>
      <MenuTrigger className={TOUCH}>
        <PencilIcon aria-hidden="true" />
        {t("common:actions.edit")}
        <ChevronDownIcon aria-hidden="true" className="text-muted-foreground" />
      </MenuTrigger>
      <MenuContent align="start">
        <MenuItem
          onSelect={() => {
            navigate({ edit: true, id: personId, view: "person" });
          }}
          value="profile"
        >
          <PencilIcon aria-hidden="true" />
          {t("graph:panel.editProfile")}
        </MenuItem>
        <MenuSeparator />
        <MenuItem
          onSelect={() => {
            openNewPerson({ childId: personId, kind: "parent-of" });
          }}
          value="parent"
        >
          <UsersIcon aria-hidden="true" />
          {t("family.addParent")}
        </MenuItem>
        <MenuItem
          onSelect={() => {
            openNewPerson({ kind: "partner-of", personId });
          }}
          value="partner"
        >
          <HeartIcon aria-hidden="true" />
          {t("family.addPartner")}
        </MenuItem>
        <MenuItem
          onSelect={() => {
            openNewPerson({ kind: "child-of-person", parentId: personId });
          }}
          value="child"
        >
          <BabyIcon aria-hidden="true" />
          {t("family.addChild")}
        </MenuItem>
      </MenuContent>
    </Menu>
  );
};

/**
 * The person a tree is built around, as on their profile but short: who
 * they are, their closest relatives, pictures and places. Relatives are
 * links to their own tree.
 */
export const PersonPanel = ({ personId }: { personId: string }) => {
  const { t } = useTranslation("persons");
  const snapshot = useSnapshot();
  const labels = useLabels();
  return (
    <>
      <div className="flex flex-col gap-3">
        <div className="flex items-center gap-3">
          <PersonAvatar
            morph={{ slot: PANEL_SLOT }}
            personId={personId}
            size="lg"
          />
          <div className="flex min-w-0 flex-col">
            <h2 className="text-base leading-snug font-semibold text-balance">
              {labels.person(personId)}
            </h2>
            <PersonDates personId={personId} />
          </div>
        </div>
        <HomeRelation personId={personId} />
        <dl className={FACTS}>
          <Fact
            event={birthOf(snapshot, personId)}
            label={t("graph:card.born")}
          />
          <Fact
            event={deathOf(snapshot, personId)}
            label={t("graph:card.died")}
          />
        </dl>
        <div className="flex flex-wrap gap-2">
          <Button
            className={TOUCH}
            data-variant="solid"
            onClick={() => {
              openPerson(personId, PANEL_SLOT);
            }}
          >
            <FileTextIcon aria-hidden="true" />
            {t("detail.showProfile")}
          </Button>
          <EditMenu personId={personId} />
        </div>
      </div>
      <Parents personId={personId} />
      <Siblings personId={personId} />
      <Unions personId={personId} />
      <Media personId={personId} />
      <Places personId={personId} />
    </>
  );
};

interface TreeDetailsProps {
  /** Phone: whether the sheet is up. */
  open: boolean;
  onClose: () => void;
  children: ReactNode;
}

/**
 * Beside every tree variant: a column for what the tree is about. On a
 * phone the same comes up as a sheet when it is asked for.
 */
export const TreeDetails = ({ open, onClose, children }: TreeDetailsProps) => {
  const { t } = useTranslation("graph");
  const mobile = useIsMobile();
  if (mobile) {
    return (
      <Drawer
        onOpenChange={(next: boolean) => {
          if (!next) {
            onClose();
          }
        }}
        open={open}
      >
        <DrawerBackdrop className="bg-black/30" />
        <DrawerContent initialFocus="content">
          <div aria-hidden="true" data-slot="grip" />
          <DrawerTitle className="sr-only">{t("panel.title")}</DrawerTitle>
          <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto pb-2">
            {children}
          </div>
        </DrawerContent>
      </Drawer>
    );
  }
  return (
    <aside
      aria-label={t("panel.title")}
      className="border-border tilia-scroll flex w-80 shrink-0 flex-col gap-5 border-s p-4"
    >
      {children}
    </aside>
  );
};
