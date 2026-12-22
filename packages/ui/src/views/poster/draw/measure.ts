import { lettersOf, setFont } from "./paint";
import type { Context } from "./paint";
import type { MeasureText } from "./scene";

/** Text is measured large and brought down: small sizes round. */
const MEASURED_AT = 100;

/** How wide texts are on a canvas; `forget` once a face has come that it did not have. */
export const rulerOn = (
  context: Context | null
): { measure: MeasureText; forget: () => void } => {
  let ruled = "";
  /** Widths at `MEASURED_AT`: a family's names and years come again and again. */
  const widths = new Map<string, number>();
  return {
    forget: () => {
      ruled = "";
      widths.clear();
    },
    measure: (face, text) => {
      if (!context) {
        return text.length * face.size * 0.5;
      }
      const key = `${face.font.replace(`${face.size}px`, `${MEASURED_AT}px`)}|${face.caps}`;
      if (key !== ruled) {
        setFont(context, face, MEASURED_AT);
        ruled = key;
      }
      const known = `${key}|${text}`;
      let width = widths.get(known);
      if (width === undefined) {
        ({ width } = context.measureText(lettersOf(context, face, text)));
        widths.set(known, width);
      }
      return (width * face.size) / MEASURED_AT + face.spacing * text.length;
    },
  };
};
