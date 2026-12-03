import { COLOR } from "./brand";

/** The three rings of the Urahn mark (apps/site/public/favicon.svg). */
export const Logo = ({ size }: { size: number }) => (
  <svg
    aria-label="Urahn"
    height={size}
    role="img"
    viewBox="0 0 16 16"
    width={size}
  >
    <circle cx="8" cy="8" fill="none" r="7" stroke="#a5a4a3" strokeWidth="2" />
    <circle cx="8" cy="10" fill="none" r="4" stroke="#61605f" strokeWidth="2" />
    <circle cx="8" cy="12" fill={COLOR.text} r="2" />
  </svg>
);
