import { useTranslation } from "../i18n";
import type { CommandId } from "./catalog";
import { Keys } from "./keys";

/**
 * A quiet line of keys in the corner of the tree, shown
 * while the keyboard is inside it: what the arrows, Enter and the other
 * keys do right there. Hidden from assistive technology, which hears the
 * same through `aria-keyshortcuts` and the area's description.
 */
export const KeyStrip = ({ commands }: { commands: readonly CommandId[] }) => {
  const { t } = useTranslation("shell");
  return (
    <div aria-hidden="true" data-slot="key-strip">
      {commands.map((id) => (
        <span className="inline-flex items-center gap-1.5" key={id}>
          <Keys command={id} />
          {t(`commands.${id}`)}
        </span>
      ))}
    </div>
  );
};
