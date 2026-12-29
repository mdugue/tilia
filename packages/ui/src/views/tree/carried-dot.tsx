/**
 * The place of one person in a drawing that shows its persons in a few
 * strokes: nothing to see, but their face knows where to fly
 * (`CARRIES` in `carry.ts`).
 */
export const CarriedDot = ({
  personId,
  x,
  y,
}: {
  personId: string;
  x: number;
  y: number;
}) => <circle cx={x} cy={y} data-carries={personId} fill="none" r={1} />;
