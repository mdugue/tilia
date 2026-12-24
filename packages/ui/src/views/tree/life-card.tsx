import { bindDrag, createLocalStorage, dragThreshold } from "@ui-sdk/core";
import type { MediaItem } from "@urahn/core";
import {
  ChevronDownIcon,
  FileTextIcon,
  GripHorizontalIcon,
  ImageIcon,
} from "lucide-react";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import type {
  PointerEvent as ReactPointerEvent,
  ReactNode,
  RefObject,
} from "react";
import { create } from "zustand";

import { IconButton } from "../../components/icon-button";
import type { Journey } from "../../components/map/geo";
import type { MapPoint } from "../../components/map/map-canvas";
import { MapFrame } from "../../components/map/map-frame";
import {
  Morph,
  MorphLink,
  openPerson,
  TREE_PANEL_SLOT,
} from "../../components/morph";
import { personMedia } from "../../components/panels/media-gallery";
import { useTranslation } from "../../i18n";
import { motionTokens } from "../../lib/css-token";
import { useLabels } from "../../lib/labels";
import { useMediaQuery } from "../../lib/use-media-query";
import { useSnapshot } from "../../state/app";
import { STORAGE_KEYS } from "../../state/storage-keys";
import { kindOfItem } from "../media/logic";
import { useJourney, usePlaceVisits } from "../person/detail/life-path";
import {
  HomeRelationLine,
  PersonPanel,
  ProfileLink,
  TreeSheet,
  useHomeRelation,
} from "./life-card-parts";
import { treePlace, useTreeEditing, useTreeMode } from "./root";

/*
 * Beside a tree the person it is built around needs only a glance: where
 * they lived, a few pictures, how they are related, and the way to their
 * profile. Their relatives stand in the tree itself and are not repeated.
 * The glance floats over the tree in a corner instead of taking a column,
 * gives way while the tree is moved, and folds to a pill (docs/adr/015).
 */

/** Below this width the card would cover the tree: a pill opens a sheet. */
const NARROW_QUERY = "(max-width: 899px)";
/** Pictures the card shows; the rest is a count that leads to the profile. */
const MEDIA_SHOWN = 3;
/** After the tree stops moving, the card comes back after this long. */
const RETURN_MS = 500;
/** Where the card can stand; bottom left belongs to the zoom tools. */
const CORNERS = ["bottom-end", "top-end", "top-start"] as const;
export type Corner = (typeof CORNERS)[number];

interface CardPlace {
  corner: Corner;
  folded: boolean;
}

const isCorner = (value: unknown): value is Corner =>
  CORNERS.some((corner) => corner === value);

const stored = createLocalStorage(STORAGE_KEYS.lifeCard);

const readPlace = (): CardPlace => {
  try {
    const raw = stored.get();
    const value: unknown = raw ? JSON.parse(raw) : null;
    if (typeof value === "object" && value !== null) {
      const corner =
        "corner" in value && isCorner(value.corner)
          ? value.corner
          : "bottom-end";
      const folded = "folded" in value && value.folded === true;
      return { corner, folded };
    }
  } catch {
    // A broken entry: the card starts where it always starts.
  }
  return { corner: "bottom-end", folded: false };
};

/** Where the card stands and whether it is folded, the same for every tree. */
const useCardPlace = create<CardPlace>(readPlace);

const setPlace = (next: Partial<CardPlace>): void => {
  useCardPlace.setState(next);
  stored.set(JSON.stringify(useCardPlace.getState()));
};

const CORNER_CLASS: Record<Corner, string> = {
  "bottom-end": "end-3 bottom-[calc(0.75rem+env(safe-area-inset-bottom))]",
  "top-end": "end-3 top-3",
  "top-start": "start-3 top-3",
};

/**
 * On a narrow screen: bottom right, and on a phone above the zoom tools,
 * whose larger buttons take the foot of the tree there.
 */
const NARROW_PLACE = `max-w-[calc(100%-1.5rem)] max-md:bottom-[calc(4.75rem+env(safe-area-inset-bottom))] ${CORNER_CLASS["bottom-end"]}`;

/** What the person's card has to show; each part only when it is there. */
const useGlance = (personId: string) => {
  const snapshot = useSnapshot();
  const visits = usePlaceVisits(personId);
  const journey = useJourney(visits);
  const media = useMemo(
    () => personMedia(snapshot, personId),
    [snapshot, personId]
  );
  const placeIds = useMemo(
    () => [
      ...new Set(visits.flatMap(({ placeId }) => (placeId ? [placeId] : []))),
    ],
    [visits]
  );
  const relation = useHomeRelation(personId);
  return { journey, media, placeIds, relation };
};

type Glance = ReturnType<typeof useGlance>;

/** Whether there is more than the way to the profile to show. */
const hasGlance = ({ media, placeIds, relation }: Glance): boolean =>
  media.length > 0 || placeIds.length > 0 || relation !== null;

/** "2 Orte · 4 Bilder": what the folded card holds. */
const useSummary = ({ media, placeIds }: Glance): string => {
  const { t } = useTranslation("graph");
  const pictures = media.filter((item) => kindOfItem(item) === "image").length;
  const files = media.length - pictures;
  const parts = [
    placeIds.length > 0 ? t("lifeCard.places", { count: placeIds.length }) : "",
    pictures > 0 ? t("lifeCard.pictures", { count: pictures }) : "",
    files > 0 ? t("lifeCard.files", { count: files }) : "",
  ].filter(Boolean);
  return parts.length > 0 ? parts.join(" · ") : t("persons:detail.showProfile");
};

const LifeMap = ({
  personId,
  journey,
}: {
  personId: string;
  journey: Journey;
}) => {
  const { t } = useTranslation("persons");
  const labels = useLabels();
  const points = useMemo(
    () =>
      journey.stops.map((stop): MapPoint => ({
        approximate: stop.approximate,
        badge: String(stop.number),
        key: stop.placeId,
        lat: stop.lat,
        lng: stop.lng,
        title: `${stop.number}. ${labels.place(stop.placeId, 2)}`,
        tone: "main",
      })),
    [journey, labels]
  );
  return (
    <MapFrame
      className="h-32"
      label={t("places.mapLabel", { name: labels.person(personId) })}
      onSelect={() => {
        // The card is a glance; the stops are listed on the profile.
      }}
      path={journey.path}
      points={points}
      selectedKey={null}
    />
  );
};

const LIFE_CARD_SLOT = "life-card";

/** Places without coordinates: their names, each a way to the place. */
const PlaceNames = ({ placeIds }: { placeIds: readonly string[] }) => {
  const labels = useLabels();
  return (
    <p className="text-muted-foreground m-0 text-sm leading-snug">
      {placeIds.map((placeId, index) => (
        <span key={placeId}>
          {index > 0 ? " · " : null}
          <MorphLink
            className="hover:text-foreground inline-block hover:underline"
            id={placeId}
            section="places"
            slot={LIFE_CARD_SLOT}
          >
            {labels.place(placeId, 1)}
          </MorphLink>
        </span>
      ))}
    </p>
  );
};

const MediaGlance = ({
  personId,
  media,
}: {
  personId: string;
  media: readonly MediaItem[];
}) => {
  const { t } = useTranslation("persons");
  const mode = useTreeMode();
  const shown = media.slice(0, MEDIA_SHOWN);
  const more = media.length - shown.length;
  return (
    <ul className="m-0 flex list-none items-center gap-1.5 p-0">
      {shown.map((item) => {
        const title =
          item.title ?? item.originalName ?? t("panels.media.untitled");
        return (
          <li key={item.id}>
            <MorphLink
              aria-label={t("panels.media.open", { title })}
              className="bg-muted flex size-10 items-center justify-center overflow-hidden rounded-lg"
              id={item.id}
              section="media"
              slot={LIFE_CARD_SLOT}
              title={title}
            >
              {item.thumbnailDataUrl ? (
                <Morph
                  at={{ id: item.id, section: "media", slot: LIFE_CARD_SLOT }}
                  part="figure"
                >
                  <img
                    alt=""
                    className="size-full object-cover"
                    src={item.thumbnailDataUrl}
                  />
                </Morph>
              ) : (
                <FileTextIcon
                  aria-hidden="true"
                  className="text-muted-foreground size-5"
                />
              )}
            </MorphLink>
          </li>
        );
      })}
      {more > 0 ? (
        <li>
          <button
            className="text-muted-foreground hover:text-foreground px-1 text-sm"
            onClick={() => {
              openPerson(personId, treePlace(mode));
            }}
            type="button"
          >
            {t("graph:lifeCard.more", { count: more })}
          </button>
        </li>
      ) : null}
    </ul>
  );
};

/** What the card says about the person; each part only when it is there. */
const PersonGlance = ({
  personId,
  glance: { journey, media, placeIds, relation },
  mapless,
}: {
  mapless: boolean;
  personId: string;
  glance: Glance;
}) => {
  const mapped = journey.stops.length > 0 && !mapless;
  return (
    <>
      {mapped ? <LifeMap journey={journey} personId={personId} /> : null}
      <div className="flex flex-col gap-2.5 px-1 pb-1 empty:hidden">
        {!mapped && placeIds.length > 0 ? (
          <PlaceNames placeIds={placeIds} />
        ) : null}
        <HomeRelationLine personId={personId} relation={relation} />
        <div className="flex items-end justify-between gap-3">
          {media.length > 0 ? (
            <MediaGlance media={media} personId={personId} />
          ) : (
            <span />
          )}
          <ProfileLink personId={personId} />
        </div>
      </div>
    </>
  );
};

/**
 * Gives way while the tree under it is dragged or zoomed: it fades and
 * lets the pointer through (`data-away`), and comes back once the tree
 * rests. An attribute, so the card is not drawn anew at every pan.
 */
const useGivesWay = (card: RefObject<HTMLElement | null>): void => {
  useEffect(() => {
    const element = card.current;
    const surface = element?.parentElement;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const setAway = (away: boolean) => {
      element?.toggleAttribute("data-away", away);
    };
    const back = (delay: number) => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        setAway(false);
      }, delay);
    };
    const onTree = (event: Event): boolean =>
      event.target instanceof Node && !element?.contains(event.target);
    const down = (event: PointerEvent) => {
      if (onTree(event)) {
        clearTimeout(timer);
        setAway(true);
      }
    };
    const up = () => {
      back(RETURN_MS);
    };
    const wheel = (event: WheelEvent) => {
      if (onTree(event)) {
        setAway(true);
        back(RETURN_MS);
      }
    };
    surface?.addEventListener("pointerdown", down);
    surface?.addEventListener("wheel", wheel, { passive: true });
    globalThis.addEventListener("pointerup", up);
    globalThis.addEventListener("pointercancel", up);
    return () => {
      clearTimeout(timer);
      surface?.removeEventListener("pointerdown", down);
      surface?.removeEventListener("wheel", wheel);
      globalThis.removeEventListener("pointerup", up);
      globalThis.removeEventListener("pointercancel", up);
    };
  }, [card]);
};

/** The corner of `corners` nearest to where the card was let go. */
const nearestCorner = (
  card: DOMRect,
  surface: DOMRect,
  corners: readonly Corner[]
): Corner => {
  const x = card.left + card.width / 2;
  const y = card.top + card.height / 2;
  const rtl = getComputedStyle(document.documentElement).direction === "rtl";
  const distance = (corner: Corner): number => {
    const end = corner.endsWith("end") !== rtl;
    const top = corner.startsWith("top");
    return Math.hypot(
      (end ? surface.right : surface.left) - x,
      (top ? surface.top : surface.bottom) - y
    );
  };
  return (
    corners.toSorted((left, right) => distance(left) - distance(right))[0] ??
    "bottom-end"
  );
};

/** From where the card was let go into its place. */
const settleFrom = (element: HTMLElement, from: DOMRect): void => {
  element.style.removeProperty("translate");
  const to = element.getBoundingClientRect();
  const { easeMove, glide } = motionTokens();
  element.animate(
    [
      { translate: `${from.left - to.left}px ${from.top - to.top}px` },
      { translate: "0 0" },
    ],
    {
      duration: glide,
      easing: easeMove,
    }
  );
};

/**
 * Pressing the handle and pulling moves the card; let go, it finds a
 * corner. A press without pulling (or Enter) takes it to the next corner.
 */
const useMove = (
  card: RefObject<HTMLElement | null>,
  corner: Corner,
  corners: readonly Corner[]
) => {
  /** Where the card was let go, on its way to `to`. */
  const before = useRef<{ box: DOMRect; to: Corner } | null>(null);

  // From where it was let go into its corner, once it stands there.
  useLayoutEffect(() => {
    const element = card.current;
    const from = before.current;
    if (!(element && from && from.to === corner)) {
      return;
    }
    before.current = null;
    settleFrom(element, from.box);
  }, [card, corner]);

  // A drag still under way when the card goes (the window narrows).
  const stop = useRef<(() => void) | null>(null);
  useEffect(
    () => () => {
      stop.current?.();
    },
    []
  );

  const moveTo = (element: HTMLElement, box: DOMRect, next: Corner) => {
    if (next === corner) {
      settleFrom(element, box);
      return;
    }
    before.current = { box, to: next };
    setPlace({ corner: next });
  };

  const step = () => {
    const element = card.current;
    if (element) {
      const next = corners[(corners.indexOf(corner) + 1) % corners.length];
      moveTo(element, element.getBoundingClientRect(), next ?? corner);
    }
  };

  const drag = (event: ReactPointerEvent<HTMLElement>) => {
    const element = card.current;
    const surface = element?.parentElement;
    if (!(element && surface) || event.button !== 0) {
      return;
    }
    const start = { x: event.clientX, y: event.clientY };
    let moved = false;
    stop.current?.();
    stop.current = bindDrag(element, event.nativeEvent, {
      cancelOnEscape: true,
      onEnd: (_end, canceled) => {
        stop.current = null;
        if (!moved) {
          return;
        }
        const box = element.getBoundingClientRect();
        moveTo(
          element,
          box,
          canceled
            ? corner
            : nearestCorner(box, surface.getBoundingClientRect(), corners)
        );
      },
      onMove: ({ x, y }) => {
        moved = true;
        element.style.setProperty(
          "translate",
          `${x - start.x}px ${y - start.y}px`
        );
      },
      threshold: dragThreshold,
    });
  };

  return { drag, step };
};

/** "2 Orte · 4 Bilder" with a picture sign: the card folded to a pill. */
const SummaryPill = ({
  summary,
  className,
  ...props
}: {
  summary: string;
  className: string;
  onClick: () => void;
  "aria-expanded"?: "false";
  "aria-haspopup"?: "dialog";
  "aria-label"?: string;
}) => (
  <button
    {...props}
    className={`flex items-center gap-2 ps-3 pe-4 text-sm font-medium ${className}`}
    data-slot="life-card-pill"
    type="button"
  >
    <ImageIcon aria-hidden="true" className="text-muted-foreground size-4" />
    {summary}
  </button>
);

const FloatingCard = ({
  personId,
  children,
  corners,
  mapless,
}: {
  personId: string;
  children?: ReactNode;
  corners: readonly Corner[];
  mapless: boolean;
}) => {
  const { t } = useTranslation("graph");
  const labels = useLabels();
  const ref = useRef<HTMLElement>(null);
  const place = useCardPlace();
  const { folded } = place;
  // A corner this tree keeps for itself: the first it allows instead.
  const corner = corners.includes(place.corner)
    ? place.corner
    : (corners[0] ?? "bottom-end");
  useGivesWay(ref);
  const { drag, step } = useMove(ref, corner, corners);
  const at = {
    id: personId,
    section: "persons",
    slot: TREE_PANEL_SLOT,
  } as const;
  const glance = useGlance(personId);
  const summary = useSummary(glance);
  // Nothing but the way to the profile: that alone, as a pill.
  const bare = !(children || hasGlance(glance));
  const pill = folded && !children;
  const whole = !(bare || pill);

  let body: ReactNode;
  if (bare) {
    body = <ProfileLink personId={personId} />;
  } else if (pill) {
    body = (
      <SummaryPill
        aria-expanded="false"
        className="h-9"
        onClick={() => {
          setPlace({ folded: false });
        }}
        summary={summary}
      />
    );
  } else {
    body = (
      <>
        <div className="flex h-6 items-center gap-1 ps-1">
          <button
            aria-label={t("lifeCard.move")}
            className="text-muted-foreground hover:text-foreground flex h-6 min-w-0 flex-1 cursor-grab items-center gap-1.5 text-xs active:cursor-grabbing"
            onClick={step}
            onPointerDown={drag}
            title={t("lifeCard.move")}
            type="button"
          >
            <GripHorizontalIcon
              aria-hidden="true"
              className="size-3.5 shrink-0"
            />
            <Morph at={at} part="title">
              <span className="truncate">
                {labels.person(personId, "short")}
              </span>
            </Morph>
          </button>
          {children ? null : (
            <IconButton
              aria-expanded="true"
              label={t("lifeCard.fold")}
              className="size-6"
              onClick={() => {
                setPlace({ folded: true });
              }}
            >
              <ChevronDownIcon aria-hidden="true" />
            </IconButton>
          )}
        </div>
        {children ?? (
          <PersonGlance glance={glance} mapless={mapless} personId={personId} />
        )}
      </>
    );
  }

  return (
    <Morph at={at} part="surface">
      <aside
        aria-label={t("lifeCard.label")}
        className={`absolute z-10 ${CORNER_CLASS[corner]} transition-opacity duration-(--urahn-fade) data-away:pointer-events-none data-away:opacity-15 ${whole ? "flex w-[20.5rem] flex-col gap-2 p-1.5" : ""}`}
        data-region=""
        data-slot={whole ? "life-card" : undefined}
        ref={ref}
      >
        {body}
      </aside>
    </Morph>
  );
};

/** On a phone or in a narrow window: a pill that opens the sheet. */
const CardPill = ({
  personId,
  onOpen,
}: {
  personId: string;
  onOpen: () => void;
}) => {
  const { t } = useTranslation("graph");
  const summary = useSummary(useGlance(personId));
  return (
    <SummaryPill
      aria-haspopup="dialog"
      aria-label={`${t("panel.title")}: ${summary}`}
      className={`absolute z-10 h-11 ${NARROW_PLACE}`}
      onClick={onOpen}
      summary={summary}
    />
  );
};

interface LifeCardProps {
  /** The person the tree is built around. */
  personId: string;
  /** Shown instead of the person, such as a union that was pressed. */
  children?: ReactNode;
  /**
   * Narrow: whether the sheet is up, for a tree that opens it itself (the
   * graph, when a union is pressed). Without it the card keeps it, and
   * another person's tree starts without it.
   */
  open?: boolean;
  onOpen?: () => void;
  onClose?: () => void;
  /** Where the card may stand; a tree with chrome in a corner leaves it out. */
  corners?: readonly Corner[];
  /** A tree that is a map itself: the places are named, not drawn again. */
  mapless?: boolean;
}

/**
 * The glance at the person a tree is built around. It stands over the
 * tree, inside the element that holds the canvas: in a corner on a wide
 * screen, as a pill that opens a sheet on a narrow one. While the tree is
 * edited only the way to the person's fields is left of it, and a union
 * that was pressed, as the way to its family.
 */
export const LifeCard = ({
  personId,
  children,
  open,
  onOpen,
  onClose,
  corners = CORNERS,
  mapless = false,
}: LifeCardProps) => {
  const narrow = useMediaQuery(NARROW_QUERY);
  const editing = useTreeEditing();
  const [openFor, setOpenFor] = useState<string | null>(null);
  if (openFor !== null && openFor !== personId) {
    // Put away for good: it does not come back with that person's tree.
    setOpenFor(null);
  }
  if (editing && !children) {
    // While the tree is edited the tree is what is worked on: of the
    // person only the way to their fields stays.
    return (
      <div
        className={`absolute z-10 ${narrow ? NARROW_PLACE : `max-w-80 ${CORNER_CLASS[corners[0] ?? "bottom-end"]}`}`}
      >
        <ProfileLink personId={personId} />
      </div>
    );
  }
  const openOwn = () => {
    setOpenFor(personId);
  };
  const closeOwn = () => {
    setOpenFor(null);
  };
  if (narrow) {
    return (
      <>
        <CardPill onOpen={onOpen ?? openOwn} personId={personId} />
        <TreeSheet
          onClose={onClose ?? closeOwn}
          open={open ?? openFor === personId}
        >
          {children ?? <PersonPanel personId={personId} />}
        </TreeSheet>
      </>
    );
  }
  return (
    <FloatingCard corners={corners} mapless={mapless} personId={personId}>
      {children}
    </FloatingCard>
  );
};
