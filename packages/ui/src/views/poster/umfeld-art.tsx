import type { ArtWords } from "./art-words";
import { inked } from "./colours";
import { personMark } from "./pick";
import type { PaperColours } from "./ring-art";
import { UMFELD_NAME, UMFELD_ROLE } from "./umfeld";
import type { UmfeldRing } from "./umfeld";

const SPOKE_DASH = "0.1 1.4";
const DOT = 0.9;

/**
 * The circle of the fan's person: a fine ring on the paper, a dotted spoke
 * from the person in the middle to each one who stood by them, and their
 * name with what they were to the person. No colour: they are not kin.
 */
export const UmfeldArt = ({
  ring,
  colours,
  line,
  middle,
  words,
}: {
  ring: UmfeldRing;
  colours: PaperColours;
  /** The colour of lines on this paper. */
  line: string;
  middle: string;
  words: ArtWords;
}) => {
  const { cx, cy, radius, from } = ring;
  return (
    <g data-slot="poster-umfeld">
      <circle
        cx={cx}
        cy={cy}
        fill="none"
        r={radius}
        stroke={line}
        strokeOpacity={0.55}
        strokeWidth={inked(0.2, colours)}
      />
      {ring.entries.map((entry) => {
        const dx = (entry.x - cx) / radius;
        const dy = (entry.y - cy) / radius;
        const role = words.role(entry, middle);
        return (
          <g
            key={entry.key}
            {...(entry.personId ? personMark(entry.personId) : {})}
          >
            <line
              stroke={line}
              strokeDasharray={SPOKE_DASH}
              strokeLinecap="round"
              strokeOpacity={0.7}
              strokeWidth={inked(0.35, colours)}
              x1={cx + from * dx}
              x2={entry.x}
              y1={cy + from * dy}
              y2={entry.y}
            />
            <circle
              cx={entry.x}
              cy={entry.y}
              fill={colours.background}
              r={DOT}
              stroke={line}
              strokeWidth={inked(0.3, colours)}
            />
            <text
              fill={colours.ink}
              fontSize={UMFELD_NAME}
              textAnchor={entry.anchor}
              x={entry.labelX}
              y={entry.labelY}
            >
              {entry.name}
            </text>
            {role ? (
              <text
                fill={colours.muted}
                fontSize={UMFELD_ROLE}
                fontStyle="italic"
                textAnchor={entry.anchor}
                x={entry.labelX}
                y={entry.labelY + UMFELD_ROLE + 1}
              >
                {role}
              </text>
            ) : null}
          </g>
        );
      })}
    </g>
  );
};
