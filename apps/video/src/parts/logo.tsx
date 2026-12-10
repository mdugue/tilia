import { COLOR } from "./brand";

/** On a dark ground the rings turn round: the light one in the middle. */
const TONES = {
  dark: ["#a5a4a3", "#61605f", COLOR.text],
  light: ["#61605f", "#a5a4a3", "#f3f1ec"],
} as const;

/** The three rings of the Urahn mark (apps/site/public/favicon.svg). */
export const Logo = ({
  size,
  tone = "dark",
}: {
  size: number;
  tone?: keyof typeof TONES;
}) => {
  const [outer, middle, inner] = TONES[tone];
  return (
    <svg
      aria-label="Urahn"
      height={size}
      role="img"
      viewBox="0 0 16 16"
      width={size}
    >
      <circle
        cx="8"
        cy="8"
        fill="none"
        r="7.5"
        stroke={outer}
        strokeWidth="1"
      />
      <circle
        cx="8"
        cy="10"
        fill="none"
        r="4"
        stroke={middle}
        strokeWidth="2"
      />
      <circle cx="8" cy="12" fill={inner} r="2" />
    </svg>
  );
};
