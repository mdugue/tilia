import { ahnentafel } from "@urahn/core";
import { useMemo, useState } from "react";

import { Morph, openPerson } from "../../components/morph";
import type { MorphAt } from "../../components/morph";
import { PersonAvatar } from "../../components/person-avatar";
import { useTranslation } from "../../i18n";
import { useLabels } from "../../lib/labels";
import { useSnapshot } from "../../state/app";
import { formatRoute, navigate } from "../../state/router";

export const HOME_SLOT = "overview-home";

/** Rings drawn at least and at most, beyond the home person. */
const MIN_RINGS = 4;
const MAX_RINGS = 9;
/** The fan opens over this share of a full circle, centred upwards. */
const SWEEP = Math.PI * 1.3;
/** Drawing units: radius 100 around the origin. */
const RADIUS = 100;
const GAP_ANGLE = 0.004;
const GAP_RING = 0.6;
/** Space the box leaves below the centre for the lower ends of the fan. */
const BOX = "-100 -100 200 156";

interface Slot {
  key: string;
  path: string;
  personId: string | null;
}

const polar = (radius: number, angle: number): string =>
  `${radius * Math.cos(angle - Math.PI / 2)} ${radius * Math.sin(angle - Math.PI / 2)}`;

const ringPath = (inner: number, outer: number, from: number, to: number) => {
  const large = to - from > Math.PI ? 1 : 0;
  return [
    `M${polar(outer, from)}`,
    `A${outer} ${outer} 0 ${large} 1 ${polar(outer, to)}`,
    `L${polar(inner, to)}`,
    `A${inner} ${inner} 0 ${large} 0 ${polar(inner, from)}Z`,
  ].join("");
};

/** Every place of the table as a piece of ring; generation 1 is innermost. */
const slotsOf = (table: readonly (string | null)[], rings: number): Slot[] => {
  const width = RADIUS / (rings + 1);
  const slots: Slot[] = [];
  for (let generation = 1; generation <= rings; generation += 1) {
    const count = 2 ** generation;
    for (let index = 0; index < count; index += 1) {
      const from = -SWEEP / 2 + (SWEEP * index) / count;
      const to = from + SWEEP / count;
      slots.push({
        key: `${generation}-${index}`,
        path: ringPath(
          width * generation,
          width * (generation + 1) - GAP_RING,
          from + GAP_ANGLE,
          to - GAP_ANGLE
        ),
        personId: table[count + index] ?? null,
      });
    }
  }
  return slots;
};

const ringsOf = (table: readonly (string | null)[]): number => {
  let deepest = 0;
  for (let index = 2; index < table.length; index += 1) {
    if (table[index]) {
      deepest = Math.floor(Math.log2(index));
    }
  }
  return Math.max(MIN_RINGS, Math.min(deepest, MAX_RINGS));
};

/** The ancestor whose place an event happened on, if any. */
const personAt = (event: { target: EventTarget }): string | null =>
  event.target instanceof SVGElement
    ? (event.target.dataset.personId ?? null)
    : null;

interface AncestorFanProps {
  homeId: string;
  /** Persons a figure points at; they light up in the fan. */
  highlight: readonly string[];
}

/**
 * The home person's ancestors as a small fan: who is known fills their
 * place, the person under the pointer is named below, and a click opens
 * the large fan chart of that person. The whole fan is one link for the
 * keyboard (the home person's fan chart); the name below opens the profile.
 */
export const AncestorFan = ({ homeId, highlight }: AncestorFanProps) => {
  const { t } = useTranslation("shell");
  const labels = useLabels();
  const snapshot = useSnapshot();
  const [pointed, setPointed] = useState<string | null>(null);
  const { slots, table } = useMemo(() => {
    const full = ahnentafel(snapshot, homeId, MAX_RINGS);
    return { slots: slotsOf(full, ringsOf(full)), table: full };
  }, [snapshot, homeId]);
  const lit = new Set(highlight);
  const [first] = highlight;
  const times = first ? table.filter((id) => id === first).length : 0;
  // A figure about one ancestor who stands here more than once names them;
  // one about a whole generation leaves the caption to the home person.
  const repeated = times > 1 ? first : undefined;
  const shown = pointed ?? repeated ?? homeId;
  let detail = t("overview.homePerson");
  if (pointed) {
    detail = labels.lifespan(pointed);
  } else if (repeated) {
    detail = t("overview.fan.twice", { count: times });
  }
  const at: MorphAt = { id: homeId, section: "persons", slot: HOME_SLOT };
  return (
    <Morph at={at} part="surface">
      <figure className="flex flex-col items-center" data-slot="overview-fan">
        <a
          aria-label={t("overview.fan.open", { name: labels.person(homeId) })}
          className="relative block rounded-xl"
          href={formatRoute({ id: homeId, mode: "fan", view: "tree" })}
          onClick={(event) => {
            const personId = personAt(event);
            if (personId && personId !== homeId) {
              event.preventDefault();
              navigate({ id: personId, mode: "fan", view: "tree" });
            }
          }}
          onPointerLeave={() => {
            setPointed(null);
          }}
          onPointerOver={(event) => {
            setPointed(personAt(event));
          }}
        >
          <svg
            aria-hidden="true"
            className="block w-[min(22rem,100%)]"
            viewBox={BOX}
          >
            {slots.map((slot) => (
              <path
                d={slot.path}
                data-lit={slot.personId && lit.has(slot.personId) ? "" : null}
                data-person-id={slot.personId}
                key={slot.key}
              />
            ))}
          </svg>
          <span className="absolute top-[64%] left-1/2 -translate-1/2">
            <PersonAvatar
              morph={{ slot: HOME_SLOT }}
              personId={homeId}
              size="lg"
            />
          </span>
        </a>
        <figcaption className="-mt-2">
          <button
            className="flex flex-col items-center rounded-lg px-2 py-1 text-center"
            onClick={() => {
              openPerson(homeId, HOME_SLOT);
            }}
            type="button"
          >
            <Morph at={at} part="near-title">
              <span className="font-display text-lg leading-tight">
                {labels.person(shown)}
              </span>
            </Morph>
            <span className="text-muted-foreground text-xs">{detail}</span>
          </button>
        </figcaption>
      </figure>
    </Morph>
  );
};
