import { HoverCardTrigger } from "@ui-sdk/react/hover-card";
import { relationTerm } from "@urahn/core";
import type { DiagramPerson } from "@urahn/core";

import { markMorph, Morph } from "../../components/morph";
import { PersonAvatar } from "../../components/person-avatar";
import {
  endPreview,
  notePreview,
  personCard,
} from "../../components/person-card";
import { openPersonMenu } from "../../components/person-menu";
import { DatesLine } from "../../components/person-text";
import { useLocale, useTranslation } from "../../i18n";
import { useLabels } from "../../lib/labels";
import { useSnapshot } from "../../state/app";
import { formatRoute } from "../../state/router";

const MORPH_SLOT = "kinship-path";

const MARKERS = { alter: "B", apex: null, ego: "A", link: null } as const;

/** A person on the path: a link to the profile with the shared preview. */
export const Tile = ({ person }: { person: DiagramPerson }) => {
  const { t } = useTranslation("kinship");
  const locale = useLocale();
  const labels = useLabels();
  const sex = useSnapshot().persons.get(person.personId)?.sex;
  const { personId } = person;
  const marker = MARKERS[person.role];
  const caption =
    person.role === "ego" ? t("personA") : relationTerm(person.path, locale);
  const at = { id: personId, section: "persons", slot: MORPH_SLOT } as const;
  const notePlace = () => {
    notePreview(personId, MORPH_SLOT);
  };
  const tone = marker
    ? "border-accent/45 bg-accent-soft"
    : "border-border bg-elevated hover:border-input";
  return (
    <Morph at={at} part="surface">
      <HoverCardTrigger
        className={`flex size-full min-w-0 items-center gap-2.5 rounded-xl border px-2.5 text-start transition-[border-color,scale] active:scale-[0.98] ${tone}`}
        controller={personCard}
        href={formatRoute({ id: personId, view: "person" })}
        onClick={(event) => {
          endPreview(event);
          markMorph("persons", personId, MORPH_SLOT);
        }}
        onContextMenu={(event) => {
          openPersonMenu(personId, event);
        }}
        onFocus={notePlace}
        onPointerEnter={notePlace}
        payload={personId}
      >
        <PersonAvatar
          morph={{ slot: MORPH_SLOT }}
          personId={personId}
          size="sm"
        />
        <span className="flex min-w-0 flex-1 flex-col">
          <Morph at={at} part="title">
            <span className="truncate text-sm leading-tight font-medium">
              {labels.person(personId, "short")}
            </span>
          </Morph>
          <DatesLine
            className="mt-0.5 text-[0.6875rem]"
            sex={sex}
            text={labels.lifespan(personId)}
          />
          <span
            className={`mt-1 flex min-w-0 items-start gap-1 text-xs leading-tight ${marker ? "text-accent font-medium" : "text-muted-foreground"}`}
          >
            {marker ? (
              <span
                aria-hidden="true"
                className="bg-accent text-background mt-px inline-flex size-3.5 shrink-0 items-center justify-center rounded-full text-[0.5625rem] font-semibold"
              >
                {marker}
              </span>
            ) : null}
            <span className="line-clamp-2 [overflow-wrap:anywhere] hyphens-auto">
              {caption}
            </span>
          </span>
        </span>
      </HoverCardTrigger>
    </Morph>
  );
};
