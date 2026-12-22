import { Button } from "@ui-sdk/react/button";
import { Collapsible, CollapsiblePanel } from "@ui-sdk/react/collapsible";
import { MapPinIcon } from "lucide-react";
import { useRef, useState } from "react";

import { geocode } from "../../components/map/geocode";
import type { GeocodeHit } from "../../components/map/geocode";
import {
  currentService,
  lookupService,
  NOMINATIM,
} from "../../components/map/lookup-service";
import { Outbound, OutboundMark } from "../../components/outbound";
import { useLocale, useTranslation } from "../../i18n";
import { useSnapshot } from "../../state/app";
import { compareHit, planParent } from "./lookup";
import type { Fillable, FillField, ParentPlan } from "./lookup";
import { foundPositionText } from "./position";

/** A hit with the fields that are to be taken from it. */
export interface Taken {
  hit: GeocodeHit;
  plan: ParentPlan | null;
  fields: readonly FillField[];
  /** Names to add, as far as the place lacks them. */
  names: GeocodeHit["names"];
}

interface PlaceLookupProps {
  name: string;
  /** The places around it, as their label reads; `""` for none. */
  around: string;
  /** What the place holds now: only empty fields are filled at once. */
  holds: Fillable;
  /** What it held before an earlier hit, which a new one replaces. */
  before?: Fillable;
  /** Places it cannot lie in: itself and what lies in it. */
  hidden?: readonly string[];
  onTake: (taken: Taken) => void | Promise<void>;
}

type LookupStatus =
  | "idle"
  | "busy"
  | "failed"
  | "off"
  | "moved"
  | "done"
  | "taken";

const hostOf = (service: string | null): string =>
  new URL(service ?? NOMINATIM).host;

/** The name goes out with the places around it (`around`). */
const PLACE_NAME = ["placeWithParents"] as const;

const OSM_COPYRIGHT = "https://www.openstreetmap.org/copyright";

/** "Stadt · Sächsische Schweiz-Osterzgebirge, Sachsen, Deutschland". */
const HitRow = ({ hit, onPick }: { hit: GeocodeHit; onPick: () => void }) => {
  const { t } = useTranslation("places");
  const around = hit.levels.map((level) => level.name).join(", ");
  return (
    <button
      className="hover:bg-muted flex w-full flex-col rounded-md px-2 py-1.5 text-start text-sm"
      onClick={onPick}
      title={hit.label}
      type="button"
    >
      <span className="font-medium">{hit.name}</span>
      <span className="text-muted-foreground text-xs">
        {[hit.type === "other" ? "" : t(`domain:placeType.${hit.type}`), around]
          .filter(Boolean)
          .join(" · ")}
      </span>
    </button>
  );
};

const FIELDS: readonly FillField[] = ["type", "parentId", "position"];

/** What the hit says otherwise than the place, each to be taken by hand. */
const Differing = ({
  hit,
  plan,
  differs,
  onTake,
}: {
  hit: GeocodeHit;
  plan: ParentPlan | null;
  differs: readonly FillField[];
  onTake: (field: FillField) => void;
}) => {
  const { t } = useTranslation("places");
  const said: Record<FillField, string> = {
    parentId: plan?.label ?? "",
    position: foundPositionText(hit),
    type: t(`domain:placeType.${hit.type}`),
  };
  const labels: Record<FillField, string> = {
    parentId: t("fields.parent"),
    position: t("fields.position"),
    type: t("fields.type"),
  };
  return (
    <div className="pt-2 pb-3 text-sm">
      <p className="text-muted-foreground m-0">{t("geocode.differs")}</p>
      <ul className="m-0 list-none p-0">
        {FIELDS.map((field) => (
          <Collapsible
            key={field}
            open={differs.includes(field)}
            render={<li />}
          >
            <CollapsiblePanel>
              <div className="flex flex-wrap items-center gap-x-3 pt-1">
                <span>
                  {labels[field]}: {said[field]}
                </span>
                <Button
                  aria-label={t("geocode.takeNamed", { field: labels[field] })}
                  onClick={() => {
                    onTake(field);
                  }}
                >
                  {t("geocode.take")}
                </Button>
              </div>
            </CollapsiblePanel>
          </Collapsible>
        ))}
      </ul>
    </div>
  );
};

/**
 * Looks the place up by its name; the user picks the right match, and what
 * the place does not say yet is filled from it: its kind, what it lies in,
 * its coordinates and its other names.
 */
export const PlaceLookup = ({
  name,
  around,
  holds,
  before = holds,
  hidden,
  onTake,
}: PlaceLookupProps) => {
  const { t } = useTranslation("places");
  const locale = useLocale();
  const snapshot = useSnapshot();
  const [status, setStatus] = useState<LookupStatus>("idle");
  // Both stay while their panel closes.
  const [hits, setHits] = useState<readonly GeocodeHit[]>([]);
  const [taken, setTaken] = useState<GeocodeHit | null>(null);
  const [service, setService] = useState(lookupService);
  const trigger = useRef<HTMLButtonElement>(null);
  const query = [name, around].filter(Boolean).join(", ");

  const search = async () => {
    setStatus("busy");
    const now = await currentService();
    setService(now);
    if (now === null) {
      setStatus("off");
      return;
    }
    if (hostOf(now) !== hostOf(service)) {
      // The button named another website: nothing goes to a new one unasked.
      setStatus("moved");
      return;
    }
    try {
      const found = await geocode(
        { building: holds.type === "building", name, query },
        locale,
        now
      );
      setHits(found);
      setStatus("done");
    } catch {
      setStatus("failed");
    }
  };

  const take = (what: Taken) => {
    // The pressed row goes, and the keyboard with it.
    trigger.current?.focus();
    void onTake(what);
  };

  const planOf = (hit: GeocodeHit) =>
    planParent(snapshot, hit, new Set(hidden));

  const pick = (hit: GeocodeHit) => {
    const plan = planOf(hit);
    setTaken(hit);
    setStatus("taken");
    take({
      fields: compareHit(snapshot, hit, plan, before).empty,
      hit,
      names: hit.names,
      plan,
    });
  };

  // Planned anew: what the hit made is among the places by now.
  const plan = taken ? planOf(taken) : null;
  const differs =
    taken && status === "taken"
      ? compareHit(snapshot, taken, plan, holds).differs
      : [];
  const isFound = status === "done" && hits.length > 0;
  const notes: Partial<Record<LookupStatus, string>> = {
    done: isFound ? undefined : t("geocode.none"),
    failed: t("geocode.failed"),
    moved: t("geocode.moved", { host: hostOf(service) }),
    off: t("geocode.off"),
  };
  const note = notes[status];

  return (
    <div>
      <Outbound host={hostOf(service)} how="sends" sends={PLACE_NAME}>
        <Button
          className="-ms-2"
          data-variant="ghost"
          disabled={name === "" || status === "busy"}
          onClick={() => {
            void search();
          }}
          ref={trigger}
        >
          <MapPinIcon aria-hidden="true" />
          {t("geocode.search")}
          <OutboundMark />
        </Button>
      </Outbound>
      <output className="text-muted-foreground block text-sm">{note}</output>
      <Collapsible open={isFound}>
        <CollapsiblePanel>
          <div className="pt-2 pb-3">
            <div className="border-border rounded-lg border p-1">
              <ul
                aria-label={t("geocode.results")}
                className="m-0 flex list-none flex-col p-0"
              >
                {hits.map((hit) => (
                  <li key={`${hit.lat}:${hit.lng}:${hit.label}`}>
                    <HitRow
                      hit={hit}
                      onPick={() => {
                        pick(hit);
                      }}
                    />
                  </li>
                ))}
              </ul>
              <p className="text-muted-foreground m-0 px-2 py-1 text-xs">
                <a
                  className="hover:text-foreground"
                  href={OSM_COPYRIGHT}
                  rel="noopener noreferrer"
                  target="_blank"
                >
                  {t("geocode.credit")}
                </a>
              </p>
            </div>
          </div>
        </CollapsiblePanel>
      </Collapsible>
      <Collapsible open={differs.length > 0}>
        <CollapsiblePanel>
          {taken ? (
            <Differing
              differs={differs}
              hit={taken}
              onTake={(field) => {
                take({ fields: [field], hit: taken, names: [], plan });
              }}
              plan={plan}
            />
          ) : null}
        </CollapsiblePanel>
      </Collapsible>
    </div>
  );
};
