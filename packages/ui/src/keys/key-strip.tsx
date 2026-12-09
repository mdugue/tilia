import { useTranslation } from "../i18n";
import { Keys } from "./keys";

/** The commands the strip has short words for (`shell:keys.strip`). */
export type StripCommand =
  | "tree.move"
  | "tree.root"
  | "tree.preview"
  | "app.shortcuts";

/**
 * A quiet line of keys at the foot of the tree, shown only while the
 * keyboard is inside it (as Excalidraw and Figma hint at the canvas): what
 * the arrows, Enter and Space do right there. Hidden from assistive technology, which hears the
 * same through `aria-keyshortcuts` and the area's description.
 */
export const KeyStrip = ({
  commands,
}: {
  commands: readonly StripCommand[];
}) => {
  const { t } = useTranslation("shell");
  return (
    <div aria-hidden="true" data-slot="key-strip">
      {commands.map((id) => (
        <span className="inline-flex items-center gap-1.5" key={id}>
          <Keys command={id} />
          {t(`keys.strip.${id}`)}
        </span>
      ))}
    </div>
  );
};
