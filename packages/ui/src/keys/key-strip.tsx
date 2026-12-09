import { useTranslation } from "../i18n";
import type { CommandId } from "./catalog";
import { Keys } from "./keys";

/**
 * The few keys that make sense of the arrows on a tree, then where all
 * others are; each has a short word in `shell:keys.strip`.
 */
const TREE_KEYS = [
  "tree.move",
  "tree.root",
  "tree.preview",
  "app.shortcuts",
] as const satisfies readonly CommandId[];

/**
 * A quiet line of keys at the foot of the tree, shown only while the
 * keyboard is inside it (as Excalidraw and Figma hint at the canvas).
 * Hidden from assistive technology, which hears the same through
 * `aria-keyshortcuts` and the canvas's description.
 */
export const KeyStrip = () => {
  const { t } = useTranslation("shell");
  return (
    <div aria-hidden="true" data-slot="key-strip">
      {TREE_KEYS.map((id) => (
        <span className="inline-flex items-center gap-1.5" key={id}>
          <Keys command={id} />
          {t(`keys.strip.${id}`)}
        </span>
      ))}
    </div>
  );
};
