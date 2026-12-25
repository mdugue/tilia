import { ViewTransition } from "react";
import type { ComponentProps, MouseEvent, ReactNode } from "react";

import {
  forgetMorphSource,
  morphKey,
  setDrill,
  setMorphSource,
  useDrill,
  useMorphSources,
} from "../state/morph-sources";
import {
  currentRoute,
  formatRoute,
  isEditRoute,
  isRecordPage,
  navigate,
  parseRoute,
  recordRoute,
  recordSectionOf,
  useRoute,
} from "../state/router";
import type { ListSection, Route } from "../state/router";
import { hashLinkOf } from "./edit-guards";

/*
 * A record opens out of the place it was pressed in (docs/adr/009). Small,
 * it is a row, a chip or a box; large, it is its page. Three parts keep
 * their identity on the way: the `surface` (the row or chip grows into the
 * page and covers what was there), the `figure` (a portrait) and the
 * `title` (the name). Everything else on the page fades in on the surface
 * once it is nearly there, and the way back runs the other way round.
 *
 * A view transition name may exist once per page. The record's own page (the
 * `hero`) always carries it; of all the other places a record shows up, only
 * the one that was last pressed does, identified by its `slot`. A slot must
 * be unique per record on a page, so a list that can show a record twice puts
 * the row into the slot ("family:<id>").
 */

/** Which record a part belongs to, and where this instance of it stands. */
export interface MorphAt {
  section: ListSection;
  id: string;
  /** Where this instance sits; omit together with `hero` for no morph. */
  slot?: string;
  /** The record's own page: always the target of the morph. */
  hero?: boolean;
}

/**
 * `near-title`: a name that is already set large where it stands small;
 * `same-title`: one that is set as a page's title there, too.
 */
export type MorphPart =
  | "surface"
  | "figure"
  | "title"
  | "near-title"
  | "same-title";

/** Call when a record is opened from `slot`, before navigating. */
export const markMorph = (
  section: ListSection,
  id: string,
  slot: string
): void => {
  const here = currentRoute();
  if (isRecordPage(here) && !isEditRoute(here)) {
    // Two records that show each other: only the last step is a way back.
    forgetMorphSource(
      morphKey(recordSectionOf(here), here.id),
      formatRoute(recordRoute(section, id))
    );
  }
  setMorphSource(morphKey(section, id), { from: formatRoute(here), slot });
};

/**
 * Call when a record's page is left for the page at `route`, which shows
 * the record small in `slot`: the page closes into that place, and opens
 * out of it again on the way back.
 */
export const markMorphOn = (
  section: ListSection,
  id: string,
  slot: string,
  route: Route
): void => {
  setMorphSource(morphKey(section, id), {
    // As the router will read it from the address.
    from: formatRoute(parseRoute(formatRoute(route))),
    slot,
  });
};

/**
 * `onClick` of a link to a record: the link leads there by itself, this
 * marks where from. A click that opens a tab or window of its own leaves
 * this page as it is and marks nothing.
 */
export const markFollowed = (
  event: MouseEvent,
  { section, id, slot }: Required<Omit<MorphAt, "hero">>
): void => {
  if (hashLinkOf(event.nativeEvent)) {
    markMorph(section, id, slot);
  }
};

/** Opens a person's page out of the place in `slot`. */
export const openPerson = (personId: string, slot: string): void => {
  markMorph("persons", personId, slot);
  navigate({ id: personId, view: "person" });
};

/** The slot of the person a tree is built around, in the panel beside it. */
export const TREE_PANEL_SLOT = "tree-panel";

/** The slot of the person a tree is built around, as their box in it. */
export const TREE_ROOT_SLOT = "tree-root";

/** The slot of a row in a section's register. */
export const REGISTER_SLOT = "register";

/** A register's row, tile or tree line as the place its record opens from. */
export const registerMorph = (section: ListSection, id: string) =>
  ({ id, section, slot: REGISTER_SLOT }) satisfies MorphAt;

/** Call when a record is opened from its place in the register. */
export const markRegister = (section: ListSection, id: string): void => {
  markMorph(section, id, REGISTER_SLOT);
};

/*
 * Surface and title only travel when the route change is known to open or
 * close a record (`morphKind`): they need the page under them to hold
 * still. A portrait also glides between two pages that merely both show it.
 */
const SHARE = {
  figure: "morph",
  "near-title": {
    default: "none",
    "record-close": "title-close title-near",
    "record-open": "title-open title-near",
  },
  "same-title": {
    default: "none",
    "record-close": "title-close title-same",
    "record-open": "title-open title-same",
  },
  surface: {
    default: "none",
    "record-close": "surface-close",
    "record-open": "surface-open",
  },
  title: {
    default: "none",
    "record-close": "title-close",
    "record-open": "title-open",
  },
} as const;

const NAME = {
  figure: "figure",
  "near-title": "title",
  "same-title": "title",
  surface: "surface",
  title: "title",
} as const;

interface MorphProps {
  /** Left out, the child stands as it is and nothing travels. */
  at: MorphAt | undefined;
  part: MorphPart;
  /** One element; it must not be an inline box. */
  children: ReactNode;
}

export const Morph = ({ at, part, children }: MorphProps) => {
  const key = at ? morphKey(at.section, at.id) : "";
  const isSource = useMorphSources(
    (sources) => at?.slot !== undefined && sources[key]?.slot === at.slot
  );
  return (
    <ViewTransition
      default="none"
      name={at?.hero || isSource ? `${NAME[part]}-${key}` : undefined}
      share={SHARE[part]}
    >
      {children}
    </ViewTransition>
  );
};

interface MorphLinkProps extends Omit<ComponentProps<"a">, "href"> {
  section: ListSection;
  id: string;
  /** Unique place of this link for its record on the page. */
  slot: string;
}

/**
 * A plain link to a record's page that is the place the page opens from.
 * It must be a box of its own (`block`, `flex`, `inline-block`). Put a
 * `Morph` with the same `at` around a portrait or the name inside it.
 */
export const MorphLink = ({
  section,
  id,
  slot,
  onClick,
  children,
  ...rest
}: MorphLinkProps) => (
  <Morph at={{ id, section, slot }} part="surface">
    <a
      {...rest}
      href={formatRoute(recordRoute(section, id))}
      onClick={(event) => {
        markFollowed(event, { id, section, slot });
        onClick?.(event);
      }}
    >
      {children}
    </a>
  </Morph>
);

/**
 * A pane whose content is replaced. Give it the record as `key`: the old
 * pane fades and the new one settles in. The child is the pane's own
 * element; React only animates a boundary that has no DOM node around it
 * in the part of the page that changed.
 */
export const PaneSwap = ({ children }: { children: ReactNode }) => (
  <ViewTransition default="none" enter="page-lateral" exit="page-lateral">
    {children}
  </ViewTransition>
);

/*
 * A figure that counts records leads into their register, narrowed to
 * exactly them (docs/adr/009). The figure's row is the place: it becomes
 * the chip of the filter it set and shrinks back into its row on the way
 * back, while the pages change as going deeper and back up.
 */
const DRILL_SHARE = {
  default: "none",
  "drill-close": "drill",
  "drill-open": "drill",
} as const;

/**
 * Call before a figure in `slot` leads to the register at `to`, narrowed
 * by the filter `field` (none when it shows all).
 */
export const markDrill = (
  slot: string,
  to: string,
  field: string | null
): void => {
  setDrill({ field, from: formatRoute(currentRoute()), slot, to });
};

const DrillPlace = ({
  named,
  children,
}: {
  named: boolean;
  children: ReactNode;
}) => (
  <ViewTransition
    default="none"
    name={named ? "drill" : undefined}
    share={DRILL_SHARE}
  >
    {children}
  </ViewTransition>
);

/** A figure's row as the place its register opens from. One element. */
export const DrillSource = ({
  slot,
  children,
}: {
  slot: string;
  children: ReactNode;
}) => {
  const here = formatRoute(useRoute());
  const named = useDrill(
    ({ mark }) => mark?.slot === slot && mark.from === here
  );
  return <DrillPlace named={named}>{children}</DrillPlace>;
};

/** The chip of a register's filter `field`, where a figure arrives. */
export const DrillTarget = ({
  field,
  children,
}: {
  field: string;
  children: ReactNode;
}) => {
  const here = formatRoute(useRoute());
  const named = useDrill(
    ({ mark }) => mark?.to === here && mark.field === field
  );
  return <DrillPlace named={named}>{children}</DrillPlace>;
};
