import { useLocale, useTranslation } from "../../i18n";
import { useTreeEditing, useTreeRootId } from "../tree/root";
import { useHits } from "./lit";
import { showTreeForm } from "./reach";

/**
 * Over a picture around a person: how many of those searched for are in it,
 * and the way to all of them. Nothing while nobody is searched for, or
 * while the tree is edited.
 */
export const PictureTop = ({
  shown,
}: {
  /** The persons in the picture. */
  shown: ReadonlySet<string>;
}) => {
  const { t } = useTranslation("graph");
  const locale = useLocale();
  const rootId = useTreeRootId();
  const editing = useTreeEditing();
  const hits = useHits();
  if (editing || !hits) {
    return null;
  }
  let inside = 0;
  for (const id of hits) {
    inside += shown.has(id) ? 1 : 0;
  }
  return (
    <output className="border-border bg-elevated text-muted-foreground urahn-appear absolute start-3 top-3 z-10 flex h-8 items-center gap-2 rounded-full border px-3 text-xs tabular-nums shadow-sm">
      {t("found.inside", {
        count: hits.size,
        found: inside.toLocaleString(locale),
      })}
      {inside < hits.size ? (
        <button
          className="text-foreground font-medium underline-offset-2 hover:underline"
          onClick={() => {
            showTreeForm("all", rootId);
          }}
          type="button"
        >
          {t("found.showAll")}
        </button>
      ) : null}
    </output>
  );
};
