import { useTranslation } from "../../../i18n";
import { useLabels } from "../../../lib/labels";
import { openSlot } from "../../tree/edit";
import { EmptyPlace } from "../../tree/picture/empty-place";
import type { GraphSlot } from "../model/types";

/** An empty place among the relatives: who would stand here, and of whom. */
export const SlotNode = ({ slot }: { slot: GraphSlot }) => {
  const { t } = useTranslation("graph");
  const labels = useLabels();
  return (
    <EmptyPlace
      label={
        slot.ofPersonId === null
          ? undefined
          : t(`slot.${slot.role}Of`, { name: labels.person(slot.ofPersonId) })
      }
      onFill={() => {
        openSlot(slot);
      }}
      value={slot.id}
      word={t(`slot.${slot.role}`)}
    />
  );
};

/**
 * Where the lines of the focus person and of a further partner would
 * meet: a union nobody has recorded, so nothing to press.
 */
export const PendingUnion = () => (
  <div
    aria-hidden="true"
    className="border-input bg-background size-full rounded-full border border-dashed"
  />
);
