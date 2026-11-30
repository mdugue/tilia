import { deletePerson, META_KEYS } from "@tilia/core";
import type { LifeEvent, TreeSnapshot } from "@tilia/core";
import { confirm } from "@ui-sdk/react/alert-dialog";
import { Avatar, AvatarFallback, AvatarImage } from "@ui-sdk/react/avatar";
import { Button } from "@ui-sdk/react/button";
import {
  Menu,
  MenuContent,
  MenuItem,
  MenuSeparator,
  MenuTrigger,
} from "@ui-sdk/react/menu";
import {
  EllipsisIcon,
  HouseIcon,
  NetworkIcon,
  SlidersHorizontalIcon,
  Trash2Icon,
  UserRoundIcon,
} from "lucide-react";
import { useMemo, useState } from "react";

import { SexDot } from "../../components/person-chip";
import { useTranslation } from "../../i18n";
import { useLabels } from "../../lib/labels";
import { run } from "../../lib/run";
import {
  mutate,
  setFocusPerson,
  setHomePerson,
  useApp,
  useSnapshot,
} from "../../state/app";
import { navigate } from "../../state/router";
import { BasicsDialog } from "./basics-dialog";
import { summarize } from "./summary";
import { ageStyleOf } from "./timeline";
import type { TimelineAge } from "./timeline";

const AVATAR_SIZE = { lg: "size-20 text-2xl", sm: "size-12 text-base" };

interface PersonPortraitProps {
  personId: string;
  size?: keyof typeof AVATAR_SIZE;
}

/** Portrait from the primary media item, else the initials. */
export const PersonPortrait = ({
  personId,
  size = "lg",
}: PersonPortraitProps) => {
  const snapshot = useSnapshot();
  const person = snapshot.persons.get(personId);
  const thumbnail = person?.primaryMediaId
    ? snapshot.media.get(person.primaryMediaId)?.thumbnailDataUrl
    : null;
  const { initials } = summarize(snapshot, personId);
  return (
    <Avatar
      className={`bg-accent-soft text-primary flex shrink-0 items-center justify-center overflow-hidden rounded-full font-semibold ${AVATAR_SIZE[size]}`}
    >
      {thumbnail ? (
        <AvatarImage
          alt=""
          className="size-full object-cover"
          src={thumbnail}
        />
      ) : null}
      <AvatarFallback>
        {initials || <UserRoundIcon aria-hidden="true" className="size-1/2" />}
      </AvatarFallback>
    </Avatar>
  );
};

const AGE_KEY = {
  approximate: "timeline.ageApprox",
  exact: "timeline.age",
  range: "timeline.ageRange",
} as const;

export const useAgeLabel = (): ((age: TimelineAge) => string) => {
  const { t } = useTranslation("persons");
  return (age) =>
    t(AGE_KEY[ageStyleOf(age)], {
      max: age.maxYears,
      min: age.minYears,
      years: age.years,
    });
};

interface VitalRowProps {
  event: LifeEvent;
}

const VitalRow = ({ event }: VitalRowProps) => {
  const labels = useLabels();
  const place = labels.place(event.placeId, 2);
  return (
    <div className="flex gap-2">
      <dt className="text-muted-foreground w-20 shrink-0">
        {labels.event(event)}
      </dt>
      <dd className="min-w-0">
        {[labels.date(event.dateValue), place].filter(Boolean).join(" · ") ||
          "–"}
      </dd>
    </div>
  );
};

/** Sex, living / private markers as one quiet line. */
export const PersonBadges = ({ personId }: { personId: string }) => {
  const { t } = useTranslation("persons");
  const person = useSnapshot().persons.get(personId);
  if (!person) {
    return null;
  }
  return (
    <span className="text-muted-foreground flex flex-wrap items-center gap-x-2 text-xs">
      <span className="flex items-center gap-1.5">
        <SexDot sex={person.sex} />
        {t(`domain:sex.${person.sex}`)}
      </span>
      {person.isLiving ? <span>· {t("basics.living.living")}</span> : null}
      {person.isPrivate ? <span>· {t("basics.privateBadge")}</span> : null}
    </span>
  );
};

/** Birth, death and age at death. */
export const VitalFacts = ({ personId }: { personId: string }) => {
  const { t } = useTranslation("persons");
  const snapshot = useSnapshot();
  const ageLabel = useAgeLabel();
  const summary = useMemo(
    () => summarize(snapshot, personId),
    [snapshot, personId]
  );
  if (!(summary.birth || summary.death)) {
    return (
      <p className="text-muted-foreground text-sm">{t("header.noVitals")}</p>
    );
  }
  return (
    <dl className="flex flex-col gap-0.5 text-sm">
      {summary.birth ? <VitalRow event={summary.birth} /> : null}
      {summary.death ? <VitalRow event={summary.death} /> : null}
      {summary.ageAtDeath ? (
        <div className="flex gap-2">
          <dt className="text-muted-foreground w-20 shrink-0">
            {t("header.ageAtDeath")}
          </dt>
          <dd className="tabular-nums">{ageLabel(summary.ageAtDeath)}</dd>
        </div>
      ) : null}
    </dl>
  );
};

/** The person to fall back to once `personId` is gone. */
const nextFocus = (snapshot: TreeSnapshot, personId: string): string | null => {
  const home = snapshot.meta.get(META_KEYS.homePersonId);
  if (home && home !== personId && snapshot.persons.has(home)) {
    return home;
  }
  for (const id of snapshot.persons.keys()) {
    if (id !== personId) {
      return id;
    }
  }
  return null;
};

interface PersonActionsProps {
  personId: string;
  /** Icon-only buttons for the narrow mobile header. */
  compact?: boolean;
}

/** Focus in tree, edit basics, set as home person, delete. */
export const PersonActions = ({
  personId,
  compact = false,
}: PersonActionsProps) => {
  const { t } = useTranslation("persons");
  const snapshot = useSnapshot();
  const labels = useLabels();
  const focusId = useApp((state) => state.focusPersonId);
  const [basicsOpen, setBasicsOpen] = useState(false);
  const isHome = snapshot.meta.get(META_KEYS.homePersonId) === personId;

  const remove = async () => {
    const agreed = await confirm({
      confirmLabel: t("common:actions.delete"),
      description: t("header.deleteDescription"),
      title: t("header.deleteTitle", { name: labels.person(personId) }),
    });
    if (!agreed) {
      return;
    }
    const fallback = nextFocus(snapshot, personId);
    const done = await run(
      async () => {
        await mutate((tx) => {
          deletePerson(tx, personId);
        });
        return true;
      },
      { success: t("common:feedback.deleted") }
    );
    if (done) {
      if (focusId === personId && fallback) {
        setFocusPerson(fallback);
      }
      navigate({ view: "persons" }, { replace: true });
    }
  };

  return (
    <>
      <Button
        aria-label={compact ? t("header.focus") : undefined}
        data-variant={compact ? "ghost" : undefined}
        onClick={() => {
          setFocusPerson(personId);
          navigate({ id: personId, view: "graph" });
        }}
      >
        <NetworkIcon aria-hidden="true" />
        {compact ? null : t("header.focus")}
      </Button>
      <Menu>
        <MenuTrigger aria-label={t("header.more")} data-variant="ghost">
          <EllipsisIcon aria-hidden="true" />
        </MenuTrigger>
        <MenuContent>
          <MenuItem
            onSelect={() => {
              setBasicsOpen(true);
            }}
            value="basics"
          >
            <SlidersHorizontalIcon aria-hidden="true" />
            {t("header.editBasics")}
          </MenuItem>
          <MenuItem
            disabled={isHome}
            onSelect={() => {
              void run(
                async () => {
                  await setHomePerson(personId);
                },
                { success: t("header.homeSet") }
              );
            }}
            value="home"
          >
            <HouseIcon aria-hidden="true" />
            {t(isHome ? "header.isHome" : "header.setHome")}
          </MenuItem>
          <MenuSeparator />
          <MenuItem
            onSelect={() => {
              void remove();
            }}
            value="delete"
          >
            <Trash2Icon aria-hidden="true" className="text-destructive" />
            <span className="text-destructive">{t("header.delete")}</span>
          </MenuItem>
        </MenuContent>
      </Menu>
      <BasicsDialog
        onOpenChange={setBasicsOpen}
        open={basicsOpen}
        personId={personId}
      />
    </>
  );
};

/** Portrait, name and vital facts: the identity block of the worksheet. */
export const PersonHero = ({ personId }: { personId: string }) => {
  const labels = useLabels();
  return (
    <div className="flex items-start gap-4">
      <PersonPortrait personId={personId} />
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <div>
          <h2 className="text-xl leading-tight font-semibold tracking-tight">
            {labels.person(personId)}
          </h2>
          <PersonBadges personId={personId} />
        </div>
        <VitalFacts personId={personId} />
      </div>
    </div>
  );
};
