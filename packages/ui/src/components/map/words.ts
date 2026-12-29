import type { ExpressionSpecification, Map as MapLibreMap } from "maplibre-gl";

/** The layers of the map picture that name places and waters. */
const NAMED = new Set(["place", "water_name"]);

const textOf = (
  locale: string,
  names: readonly string[]
): ExpressionSpecification => {
  const name: ExpressionSpecification = [
    "coalesce",
    ["get", `name:${locale}`],
    ["get", "name:latin"],
    ["get", "name"],
  ];
  return [
    "case",
    ["in", ["get", "name"], ["literal", [...names]]],
    "",
    ["in", name, ["literal", [...names]]],
    "",
    name,
  ];
};

/**
 * Has the map picture speak the language of the app, and leaves out the
 * places a pin names already. The tiles carry the names in every language,
 * so nothing more is asked for, and `names` stay on the device.
 */
export const nameInWords = (
  map: MapLibreMap,
  locale: string,
  names: readonly string[] = []
): void => {
  for (const layer of map.getStyle().layers) {
    if (
      layer.type === "symbol" &&
      NAMED.has(layer["source-layer"] ?? "") &&
      layer.layout?.["text-field"] !== undefined
    ) {
      map.setLayoutProperty(layer.id, "text-field", textOf(locale, names));
    }
  }
};
