import { createRovingFocus, definePrimitive, spatialMove } from "@ui-sdk/core";
import { createParts } from "@ui-sdk/react/primitive";

interface ItemProps {
  value: string;
  /** Where Tab enters the map, and Home returns to. */
  lead?: boolean;
}

/**
 * What stands on a map and can be pressed. Like the trees, the map is one
 * stop for Tab; from there the arrow keys lead to the nearest one that way.
 */
const mapStage = definePrimitive({
  api: (context) => {
    const nearest = spatialMove();
    return {
      roving: createRovingFocus<{ focused: string | null }, ItemProps>(
        context,
        {
          key: "focused",
          move: (event, move) =>
            event.key === "Home" || event.key === "End"
              ? move.items.find((item) => item.props.lead)?.key
              : nearest(event, move),
          preferred: (item) => item.props.lead === true,
          slot: "item",
        }
      ),
    };
  },
  name: "map-stage",
  options: {},
  slots: (slot) => ({
    item: slot<ItemProps>({
      attrs: (state, part) => ({
        tabindex: part.api.roving.tabIndex(state, part),
      }),
      bind: (el, part) => part.api.roving.bind(el, part),
      on: {
        keydown: (event, { el, api }) => {
          if (el && !event.defaultPrevented) {
            api.roving.keydown(event, el);
          }
        },
      },
      props: { lead: "boolean", value: "string" },
    }),
    root: slot({ attrs: () => ({ role: "group" }) }),
  }),
  state: (): { focused: string | null } => ({ focused: null }),
});

const parts = createParts(mapStage, { item: "button", root: "div" });

export const MapStageRoot = parts.Root;
/** A person, a place: something on the map that takes the focus. */
export const MapItem = parts.Item;
