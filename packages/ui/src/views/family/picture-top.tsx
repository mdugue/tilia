import {
  SegmentedControl,
  SegmentedControlIndicator,
  SegmentedControlItem,
} from "@ui-sdk/react/segmented-control";

import { useLocale, useTranslation } from "../../i18n";
import { useCommand } from "../../keys/commands";
import { KeyTip } from "../../keys/key-tip";
import { currentRoute, navigate, useRoute } from "../../state/router";
import { useTreeEditing, useTreeRootId } from "../tree/root";
import { useHits } from "./lit";

const showAll = (all: boolean, rootId: string | null): void => {
  const route = currentRoute();
  if (route.view === "family") {
    navigate({
      all: all || undefined,
      id: route.id ?? rootId ?? undefined,
      mode: "graph",
      view: "family",
      year: route.year,
    });
  }
};

/** The tree around the person in the centre, or everybody as a dot. */
const ReachSwitch = () => {
  const { t } = useTranslation("graph");
  const route = useRoute();
  const rootId = useTreeRootId();
  const all = route.view === "family" && route.all === true;
  useCommand("tree.all", () => {
    showAll(!all, rootId);
  });
  return (
    <SegmentedControl
      aria-label={t("all.reach")}
      className="pointer-events-auto bg-[color-mix(in_srgb,var(--ui-muted),var(--ui-background))]! shadow-sm"
      onValueChange={(value) => {
        showAll(value === "all", rootId);
      }}
      value={all ? "all" : "near"}
    >
      <SegmentedControlIndicator />
      <SegmentedControlItem value="near">{t("all.near")}</SegmentedControlItem>
      <KeyTip command="tree.all" label={t("all.everyone")} side="bottom">
        <SegmentedControlItem value="all">
          {t("all.everyone")}
        </SegmentedControlItem>
      </KeyTip>
    </SegmentedControl>
  );
};

/** How many of those who match are in the picture, and how many are not. */
const FoundNote = ({ shown }: { shown: ReadonlySet<string> }) => {
  const { t } = useTranslation("graph");
  const locale = useLocale();
  const rootId = useTreeRootId();
  const hits = useHits();
  if (!hits) {
    return null;
  }
  let inside = 0;
  for (const id of hits) {
    inside += shown.has(id) ? 1 : 0;
  }
  const outside = hits.size - inside;
  return (
    <output className="border-border bg-elevated text-muted-foreground pointer-events-auto rounded-full border px-3 py-1 text-center text-xs tabular-nums">
      {t("found.inside", {
        count: shown.size,
        found: inside.toLocaleString(locale),
      })}
      {outside > 0 ? (
        <>
          {" · "}
          <button
            className="text-foreground underline-offset-2 hover:underline"
            onClick={() => {
              showAll(true, rootId);
            }}
            type="button"
          >
            {t("found.outside", { count: outside })}
          </button>
        </>
      ) : null}
    </output>
  );
};

/**
 * Over a picture around a person: who of those searched for is in it, and in
 * the tree the way to everybody. Nothing while the tree is edited.
 */
export const PictureTop = ({
  shown,
  reach = false,
}: {
  /** The persons in the picture. */
  shown: ReadonlySet<string>;
  reach?: boolean;
}) => {
  if (useTreeEditing()) {
    return null;
  }

  return (
    <div className="pointer-events-none absolute start-1/2 top-3 z-10 flex -translate-x-1/2 flex-col items-center gap-2 max-md:start-3 max-md:translate-x-0 max-md:items-start">
      {reach ? <ReachSwitch /> : null}
      <FoundNote shown={shown} />
    </div>
  );
};
