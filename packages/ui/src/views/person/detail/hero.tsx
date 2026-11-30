import type { LifeEvent } from "@tilia/core";
import { useMemo } from "react";

import { Morph } from "../../../components/morph";
import { PersonAvatar } from "../../../components/person-avatar";
import { SexDot } from "../../../components/person-chip";
import { useTranslation } from "../../../i18n";
import { useLabels } from "../../../lib/labels";
import { useSnapshot } from "../../../state/app";
import { summarize } from "../summary";
import { useAgeLabel } from "./age-label";

interface VitalLineProps {
  glyph: string;
  event: LifeEvent;
  /** Trailing fact, e.g. the age at death. */
  extra?: string;
}

const VitalLine = ({ glyph, event, extra }: VitalLineProps) => {
  const labels = useLabels();
  const facts = [
    labels.date(event.dateValue),
    labels.place(event.placeId, 2),
    extra,
  ].filter(Boolean);
  return (
    <div className="flex gap-2">
      <dt className="text-muted-foreground w-3 shrink-0 text-center">
        <span aria-hidden="true">{glyph}</span>
        <span className="sr-only">{labels.event(event)}</span>
      </dt>
      <dd className="min-w-0">{facts.join(" · ") || "–"}</dd>
    </div>
  );
};

/** Sex and the living / private markers as one quiet line. */
const Badges = ({ personId }: { personId: string }) => {
  const { t } = useTranslation("persons");
  const person = useSnapshot().persons.get(personId);
  if (!person) {
    return null;
  }
  const facts = [
    t(`domain:sex.${person.sex}`),
    person.isLiving ? t("basics.living.living") : "",
    person.isPrivate ? t("basics.privateBadge") : "",
  ].filter(Boolean);
  return (
    <p className="text-muted-foreground flex items-center gap-1.5 text-xs">
      <SexDot sex={person.sex} />
      {facts.join(" · ")}
    </p>
  );
};

/** Portrait, name and the vital facts: who this page is about. */
export const PersonHero = ({ personId }: { personId: string }) => {
  const { t } = useTranslation("persons");
  const snapshot = useSnapshot();
  const labels = useLabels();
  const ageLabel = useAgeLabel();
  const summary = useMemo(
    () => summarize(snapshot, personId),
    [snapshot, personId]
  );
  const { birth, death } = summary;
  return (
    <div className="flex items-center gap-6 max-md:items-start max-md:gap-4">
      <PersonAvatar
        className="max-md:size-16 max-md:text-xl"
        morph={{ hero: true }}
        personId={personId}
        size="xl"
      />
      <div className="flex min-w-0 flex-1 flex-col gap-3">
        <div className="flex flex-col gap-1">
          <Morph hero id={personId} kind="person" part="name">
            <h2 className="font-display w-fit max-w-full text-[2.5rem] leading-[1.05] max-md:text-3xl">
              {labels.person(personId)}
            </h2>
          </Morph>
          <Badges personId={personId} />
        </div>
        {birth || death ? (
          <dl className="flex flex-col gap-0.5 text-sm leading-relaxed">
            {birth ? (
              <VitalLine
                event={birth}
                glyph={birth.type === "birth" ? "*" : "~"}
              />
            ) : null}
            {death ? (
              <VitalLine
                event={death}
                extra={
                  summary.ageAtDeath ? ageLabel(summary.ageAtDeath) : undefined
                }
                glyph={death.type === "death" ? "†" : "□"}
              />
            ) : null}
          </dl>
        ) : (
          <p className="text-muted-foreground text-sm">
            {t("header.noVitals")}
          </p>
        )}
      </div>
    </div>
  );
};
